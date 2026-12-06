"""Nghiệp vụ xác thực: đăng ký, đăng nhập, làm mới token, logout, đổi mật khẩu, chống brute-force (AU-1…8)."""

import logging
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime

from redis.asyncio import Redis
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import security
from app.core.config import get_settings
from app.core.errors import AppError
from app.core.rbac import RoleName
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password_async,
    hash_token,
    refresh_token_expires_at,
    verify_password_or_dummy_async,
)
from app.models import User
from app.repositories import refresh_token_repository as tokens
from app.repositories import user_repository as users
from app.schemas.auth import UserOut

log = logging.getLogger("app.auth")

LOGIN_FAIL_LIMIT = 5
LOGIN_FAIL_TTL = 15 * 60  # 15 phút (900 giây)


@dataclass(frozen=True)
class AuthTokens:
    access_token: str
    refresh_token: str  # chuỗi gốc, chỉ gửi cho client qua cookie; DB chỉ lưu bản băm
    expires_in: int


@dataclass(frozen=True)
class LoginResult:
    user: UserOut
    tokens: AuthTokens


def _invalid_credentials() -> AppError:
    # Cùng một thông điệp cho "email không tồn tại" và "sai mật khẩu" (AU-8: không lộ email có tồn tại)
    return AppError("Email hoặc mật khẩu không đúng", code="INVALID_CREDENTIALS", status_code=401)


async def _issue_tokens(
    session: AsyncSession, user: User, *, family_id: uuid.UUID
) -> tuple[AuthTokens, list[str]]:
    """Tạo access token + refresh token mới và lưu bản băm của refresh token. Gọi TRONG một transaction."""
    roles = await users.get_roles(session, user.id)
    permissions = await users.get_permissions(session, user.id)
    access = create_access_token(
        user_id=user.id, roles=roles, permissions=permissions, token_version=user.token_version
    )
    raw_refresh = generate_refresh_token()
    await tokens.create(
        session,
        user_id=user.id,
        family_id=family_id,
        token_hash=hash_token(raw_refresh),
        expires_at=refresh_token_expires_at(),
    )
    expires_in = get_settings().access_token_minutes * 60
    return AuthTokens(access, raw_refresh, expires_in), roles


# ----------------------------------------------------------------------------- đăng ký (AU-1)


async def register(
    session: AsyncSession, *, email: str, password: str, display_name: str | None
) -> UserOut:
    email = email.strip().lower()
    display_name = display_name or email.split("@")[0]
    password_hash = await hash_password_async(password)  # băm TRƯỚC khi mở transaction

    try:
        async with session.begin():
            role_id = await users.role_id_by_name(session, RoleName.PLAYER.value)
            if role_id is None:
                raise AppError(
                    "Hệ thống chưa nạp dữ liệu vai trò (chạy `python -m app.cli seed`)",
                    code="ROLES_NOT_SEEDED",
                    status_code=500,
                )
            user = await users.create(
                session, email=email, password_hash=password_hash, display_name=display_name
            )
            await users.add_role(session, user.id, role_id)
            host_role_id = await users.role_id_by_name(session, RoleName.HOST.value)
            if host_role_id is not None:
                await users.add_role(session, user.id, host_role_id)
    except IntegrityError as exc:
        if "uq_users_email" in str(exc.orig):
            # Bắt lỗi ở DB (không SELECT trước rồi INSERT) để hai request đăng ký cùng lúc vẫn chỉ một thành công
            raise AppError(
                "Email đã được đăng ký", code="EMAIL_ALREADY_EXISTS", status_code=409
            ) from exc
        raise

    assigned_roles = [RoleName.PLAYER.value]
    if host_role_id is not None:
        assigned_roles.append(RoleName.HOST.value)
    return UserOut(
        id=user.id, email=user.email, display_name=user.display_name, roles=assigned_roles
    )


# ----------------------------------------------------------------------------- đăng nhập (AU-2, AU-3, AU-8)


async def login(
    session: AsyncSession, redis: Redis, *, email: str, password: str, client_ip: str
) -> LoginResult:
    normalized_email = email.strip().lower()
    fail_key = f"login_fail:{normalized_email}:{client_ip}"

    # AU-8: Kiểm tra giới hạn thử sai (brute-force)
    fails = await redis.get(fail_key)
    if fails is not None and int(fails) >= LOGIN_FAIL_LIMIT:
        raise AppError(
            "Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.",
            code="RATE_LIMITED",
            status_code=429,
        )

    async with session.begin():
        user = await users.get_by_email(session, normalized_email)

    # Băm/kiểm tra mật khẩu NGOÀI transaction để không giữ kết nối DB trong lúc tính toán nặng.
    ok = await verify_password_or_dummy_async(password, user.password_hash if user else None)
    if user is None or not ok:
        pipe = redis.pipeline()
        pipe.incr(fail_key)
        pipe.expire(fail_key, LOGIN_FAIL_TTL)
        await pipe.execute()
        raise _invalid_credentials()

    # Đăng nhập thành công -> xóa bộ đếm thất bại
    await redis.delete(fail_key)

    if not user.is_active:
        # Chỉ nói "tài khoản bị khóa" khi đã đúng mật khẩu, nên không lộ thông tin cho người lạ
        raise AppError("Tài khoản đã bị khóa", code="ACCOUNT_DISABLED", status_code=403)

    async with session.begin():
        issued, roles = await _issue_tokens(session, user, family_id=uuid.uuid4())

    return LoginResult(
        user=UserOut(id=user.id, email=user.email, display_name=user.display_name, roles=roles),
        tokens=issued,
    )


# ----------------------------------------------------------------------------- làm mới (AU-4, AU-5)


async def refresh(session: AsyncSession, *, raw_token: str) -> AuthTokens:
    token_hash = hash_token(raw_token)
    failure: AppError | None = None

    async with session.begin():
        rotated = await tokens.revoke_if_active(session, token_hash)

        if rotated is not None:
            user = await users.get_by_id(session, rotated.user_id)
            if user is not None and user.is_active:
                issued, _ = await _issue_tokens(session, user, family_id=rotated.family_id)
                return issued  # thoát khỏi `with` bình thường → transaction được commit
            await tokens.revoke_family(session, rotated.family_id)
            failure = AppError("Tài khoản đã bị khóa", code="ACCOUNT_DISABLED", status_code=403)
        else:
            existing = await tokens.find_by_hash(session, token_hash)
            if existing is not None and existing.revoked_at is not None:
                # AU-5: token ĐÃ bị xoay vòng/thu hồi mà vẫn được gửi lại → nghi bị đánh cắp
                revoked = await tokens.revoke_family(session, existing.family_id)
                log.warning(
                    "refresh token reuse detected",
                    extra={
                        "user_id": str(existing.user_id),
                        "family_id": str(existing.family_id),
                        "revoked_count": revoked,
                    },
                )
                failure = AppError(
                    "Phiên đăng nhập không an toàn, hãy đăng nhập lại",
                    code="REFRESH_TOKEN_REUSED",
                    status_code=401,
                )
            else:
                # không tồn tại, hoặc còn nguyên nhưng đã hết hạn
                failure = AppError(
                    "Refresh token không hợp lệ hoặc đã hết hạn",
                    code="REFRESH_TOKEN_INVALID",
                    status_code=401,
                )

    # Chỉ ném lỗi SAU khi transaction đã commit: nếu ném bên trong `with`, việc thu hồi family sẽ bị rollback.
    assert failure is not None
    raise failure


# ----------------------------------------------------------------------------- đăng xuất & đổi mật khẩu (AU-6, AU-7)


async def logout(
    session: AsyncSession,
    redis: Redis,
    *,
    access_token: str | None,
    refresh_token: str | None,
) -> None:
    """Đăng xuất phiên hiện tại: thu hồi refresh token + đưa jti vào denylist Redis (AU-6)."""
    if refresh_token:
        token_hash = hash_token(refresh_token)
        async with session.begin():
            await tokens.revoke_if_active(session, token_hash)

    if access_token:
        try:
            claims = security.decode_token(access_token, expected_type="access")
            jti = claims.get("jti")
            exp = claims.get("exp")
            if jti and exp:
                ttl = int(exp - datetime.now(UTC).timestamp())
                if ttl > 0:
                    await redis.set(f"deny:jti:{jti}", "1", ex=ttl)
        except security.TokenError:
            pass  # Nếu token đã hết hạn hoặc không hợp lệ thì không cần đưa vào denylist


async def logout_all(session: AsyncSession, *, user_id: uuid.UUID) -> None:
    """Đăng xuất mọi thiết bị: thu hồi toàn bộ refresh token + tăng token_version (AU-7)."""
    async with session.begin():
        await tokens.revoke_all_for_user(session, user_id)
        await users.increment_token_version(session, user_id)


async def change_password(
    session: AsyncSession,
    *,
    user: User,
    old_password: str,
    new_password: str,
) -> None:
    """Đổi mật khẩu: kiểm tra mật khẩu cũ, băm mật khẩu mới, tăng token_version và thu hồi refresh tokens (AU-7)."""
    ok = await verify_password_or_dummy_async(old_password, user.password_hash)
    if not ok:
        raise AppError("Mật khẩu hiện tại không đúng", code="INVALID_PASSWORD", status_code=400)

    is_same = await verify_password_or_dummy_async(new_password, user.password_hash)
    if is_same:
        raise AppError(
            "Mật khẩu mới không được trùng mật khẩu cũ", code="SAME_PASSWORD", status_code=400
        )

    new_hash = await hash_password_async(new_password)
    async with session.begin():
        await users.update_password(session, user.id, new_hash)
        await tokens.revoke_all_for_user(session, user.id)


# ----------------------------------------------------------------------------- Email OTP & Google OAuth


def _mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    if len(local) <= 2:
        masked_local = local[0] + "*" * max(1, len(local) - 1)
    else:
        masked_local = local[:2] + "*" * (len(local) - 2)
    return f"{masked_local}@{domain}"


async def create_email_otp_challenge(
    redis: Redis, *, user_id: uuid.UUID, email: str
) -> tuple[str, str, int]:
    """Tạo mã OTP 6 số, lưu Redis và gửi về email người dùng."""
    import json
    import secrets

    from app.services.email_service import send_otp_email

    settings = get_settings()
    code = f"{secrets.randbelow(1_000_000):06d}"
    challenge_id = secrets.token_urlsafe(24)
    ttl = settings.email_otp_ttl_seconds

    payload = json.dumps({"user_id": str(user_id), "code_hash": hash_token(code), "attempts": 0})
    await redis.set(f"auth:otp:{challenge_id}", payload, ex=ttl)
    await send_otp_email(email, code)
    return challenge_id, _mask_email(email), ttl


async def verify_email_otp_and_login(
    session: AsyncSession,
    redis: Redis,
    *,
    challenge_id: str,
    code: str,
) -> LoginResult:
    """Xác thực mã OTP 6 số và cấp JWT + refresh token."""
    import json

    key = f"auth:otp:{challenge_id}"
    raw = await redis.get(key)
    if raw is None:
        raise AppError(
            "Mã xác nhận đã hết hạn hoặc không tồn tại. Vui lòng đăng nhập lại.",
            code="OTP_EXPIRED",
            status_code=400,
        )

    data = json.loads(raw)
    attempts = int(data.get("attempts", 0))
    if attempts >= 5:
        await redis.delete(key)
        raise AppError(
            "Bạn đã nhập sai mã quá 5 lần. Vui lòng đăng nhập lại.",
            code="OTP_MAX_ATTEMPTS",
            status_code=429,
        )

    if hash_token(code) != data.get("code_hash"):
        data["attempts"] = attempts + 1
        ttl = await redis.ttl(key)
        await redis.set(key, json.dumps(data), ex=max(1, ttl if ttl > 0 else 60))
        raise AppError("Mã xác nhận không đúng", code="OTP_INVALID", status_code=400)

    await redis.delete(key)
    user_id = uuid.UUID(data["user_id"])
    async with session.begin():
        user = await users.get_by_id(session, user_id)
        if user is None or not user.is_active:
            raise AppError(
                "Tài khoản không tồn tại hoặc đã bị khóa", code="ACCOUNT_DISABLED", status_code=403
            )
        issued, roles = await _issue_tokens(session, user, family_id=uuid.uuid4())

    return LoginResult(
        user=UserOut(id=user.id, email=user.email, display_name=user.display_name, roles=roles),
        tokens=issued,
    )


async def login_with_google(session: AsyncSession, *, id_token: str) -> LoginResult:
    """Xác thực Google ID Token, tự tạo tài khoản nếu chưa có và cấp JWT."""
    import secrets

    import httpx

    settings = get_settings()
    if not settings.google_client_id:
        raise AppError(
            "Đăng nhập Google chưa được cấu hình trên máy chủ",
            code="GOOGLE_NOT_CONFIGURED",
            status_code=503,
        )

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": id_token},
        )

    if resp.status_code != 200:
        raise AppError(
            "Google token không hợp lệ hoặc đã hết hạn",
            code="GOOGLE_TOKEN_INVALID",
            status_code=401,
        )

    info = resp.json()
    if info.get("aud") != settings.google_client_id:
        raise AppError(
            "Google token không thuộc ứng dụng này", code="GOOGLE_AUD_MISMATCH", status_code=401
        )

    if str(info.get("email_verified", "")).lower() != "true" or not info.get("email"):
        raise AppError(
            "Email Google chưa được xác minh", code="GOOGLE_EMAIL_UNVERIFIED", status_code=401
        )

    email = info["email"].strip().lower()
    display_name = (info.get("name") or email.split("@")[0]).strip()[:100]

    async with session.begin():
        user = await users.get_by_email(session, email)
        if user is None:
            random_pw_hash = await hash_password_async(secrets.token_urlsafe(32))
            user = await users.create(
                session,
                email=email,
                password_hash=random_pw_hash,
                display_name=display_name,
            )
            role_id = await users.role_id_by_name(session, RoleName.PLAYER.value)
            if role_id is None:
                raise AppError(
                    "Hệ thống chưa nạp dữ liệu vai trò", code="RBAC_NOT_SEEDED", status_code=500
                )
            await users.add_role(session, user.id, role_id)
            host_role_id = await users.role_id_by_name(session, RoleName.HOST.value)
            if host_role_id is not None:
                await users.add_role(session, user.id, host_role_id)

        if not user.is_active:
            raise AppError("Tài khoản đã bị khóa", code="ACCOUNT_DISABLED", status_code=403)

        issued, roles = await _issue_tokens(session, user, family_id=uuid.uuid4())

    return LoginResult(
        user=UserOut(id=user.id, email=user.email, display_name=user.display_name, roles=roles),
        tokens=issued,
    )
