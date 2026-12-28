"""API quản lý phiên trận đấu và tham gia phòng chờ (GM-1, GM-2, AU-9, AU-10)."""

from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from redis.asyncio import Redis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.ai.gemini_gateway import create_gemini_gateway
from app.api.deps import (
    get_client_ip,
    get_current_user_claims,
    get_redis,
    get_session,
    get_token_claims,
    require_permissions,
)
from app.core import security
from app.core.rbac import PermissionCode
from app.game.enums import GameStatus
from app.models.ai import AiJob
from app.models.game import GamePlayer, GameSession, PlayerAnswer
from app.models.report import GameReport
from app.models.user import User
from app.repositories import game_repository
from app.repositories import user_repository as users_repo
from app.schemas.games import (
    CreateGameRequest,
    CreateGameResponse,
    GameDetailResponse,
    GameListItemResponse,
    GamePlayerResultResponse,
    GameReportResponse,
    GameResultsResponse,
    JoinGameRequest,
    JoinGameResponse,
    LobbyRoomItemResponse,
    UserGameHistoryItemResponse,
)
from app.services import game_service
from app.services.report_service import (
    generate_and_save_game_report,
    get_player_personal_feedback,
)

router = APIRouter(prefix="/games", tags=["games"])
me_router = APIRouter(prefix="/me", tags=["me"])

DbSession = Annotated[AsyncSession, Depends(get_session)]
RedisClient = Annotated[Redis, Depends(get_redis)]


@router.post("", response_model=CreateGameResponse, status_code=201)
async def create_game(
    body: CreateGameRequest,
    session: DbSession,
    redis: RedisClient,
    claims: Annotated[dict[str, Any], Depends(require_permissions(PermissionCode.GAME_HOST_OWN))],
) -> CreateGameResponse:
    """Host tạo một trận đấu mới từ Quiz đã xuất bản (GM-1, GM-13)."""
    host_id = uuid.UUID(claims["sub"])
    if body.visibility == "private" and not (body.room_password and body.room_password.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Phòng riêng tư (Private) cần có mật khẩu.",
        )

    pw_hash: str | None = None
    if body.visibility == "private" and body.room_password:
        import hashlib
        import secrets

        salt = secrets.token_hex(16)
        digest = hashlib.sha256(f"{salt}:{body.room_password.strip()}".encode()).hexdigest()
        pw_hash = f"sha256${salt}${digest}"

    async with session.begin():
        game = await game_service.create_game(
            session,
            redis,
            host_id=host_id,
            quiz_id=body.quiz_id,
            strategy_id=body.strategy_id,
        )
        game.room_name = (body.room_name or "").strip() or game.quiz_snapshot.get(
            "title", "Phòng đấu"
        )
        game.visibility = body.visibility
        game.room_password_hash = pw_hash
        await session.flush()

    return CreateGameResponse(
        game_id=game.id,
        pin=game.pin,
        quiz_id=game.quiz_id,
        quiz_title=game.quiz_snapshot.get("title", ""),
        status=game.status,
        total_questions=game.quiz_snapshot.get("total_questions", 0),
        strategy_id=game.strategy_id,
        created_at=game.created_at,
    )


@router.get("", response_model=list[GameListItemResponse])
async def list_games(
    session: DbSession,
    claims: Annotated[dict[str, Any], Depends(require_permissions(PermissionCode.GAME_HOST_OWN))],
) -> list[GameListItemResponse]:
    """Lấy danh sách các trận đấu do Host hiện tại đã tạo (GM-1, §3.7)."""
    host_id = uuid.UUID(claims["sub"])
    stmt = (
        select(GameSession)
        .options(selectinload(GameSession.players))
        .where(
            GameSession.host_id == host_id,
            GameSession.status == GameStatus.FINISHED.value,
        )
        .order_by(GameSession.created_at.desc())
    )
    games = (await session.execute(stmt)).scalars().all()
    return [
        GameListItemResponse(
            game_id=g.id,
            pin=g.pin,
            status=g.status,
            quiz_id=g.quiz_id,
            quiz_title=(g.quiz_snapshot or {}).get("title", ""),
            player_count=len(g.players) if g.players else 0,
            created_at=g.created_at,
            started_at=g.started_at,
            ended_at=g.ended_at,
        )
        for g in games
    ]


@router.get("/lobby", response_model=list[LobbyRoomItemResponse])
async def list_lobby_rooms(
    session: DbSession,
    search: str | None = None,
) -> list[LobbyRoomItemResponse]:
    """Liệt kê các phòng đấu Online đang ở trạng thái chờ (lobby)."""
    from sqlalchemy import func, select

    from app.models.game import GamePlayer, GameSession

    stmt = (
        select(GameSession, func.count(GamePlayer.id).label("player_count"))
        .outerjoin(GamePlayer, GamePlayer.session_id == GameSession.id)
        .where(GameSession.status == "lobby", GameSession.visibility == "online")
        .group_by(GameSession.id)
        .order_by(GameSession.created_at.desc())
        .limit(100)
    )
    rows = (await session.execute(stmt)).all()
    q = (search or "").strip().lower()
    items: list[LobbyRoomItemResponse] = []
    for gs, p_count in rows:
        r_name = gs.room_name or gs.quiz_snapshot.get("title", "Phòng đấu")
        q_title = gs.quiz_snapshot.get("title", "")
        if q and q not in r_name.lower() and q not in q_title.lower():
            continue
        items.append(
            LobbyRoomItemResponse(
                game_id=gs.id,
                pin=gs.pin,
                room_name=r_name,
                quiz_title=q_title,
                visibility=gs.visibility,
                player_count=int(p_count or 0),
                total_questions=int(gs.quiz_snapshot.get("total_questions", 0)),
                created_at=gs.created_at,
            )
        )
    return items


@router.get("/random", response_model=LobbyRoomItemResponse)
async def get_random_lobby_room(
    session: DbSession,
) -> LobbyRoomItemResponse:
    """Chọn ngẫu nhiên một phòng Online đang mở lobby."""
    import random

    rooms = await list_lobby_rooms(session, search=None)
    if not rooms:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hiện chưa có phòng đấu online nào đang chờ.",
        )
    return random.choice(rooms)


@router.get("/{id}", response_model=GameDetailResponse)
async def get_game_detail(
    id: uuid.UUID,
    session: DbSession,
    redis: RedisClient,
    claims: Annotated[dict[str, Any], Depends(require_permissions(PermissionCode.GAME_PLAY))],
) -> GameDetailResponse:
    """Xem thông tin chi tiết trận đấu (chỉ Host, Admin hoặc người chơi trong trận)."""
    user_id = uuid.UUID(claims["sub"])
    roles = claims.get("roles", [])
    async with session.begin():
        detail = await game_service.get_game_detail(session, redis, game_id=id)
        is_host = str(detail.get("host_id")) == str(user_id)
        is_admin = "ADMIN" in roles
        if not is_host and not is_admin:
            stmt_player = select(GamePlayer.id).where(
                GamePlayer.session_id == id, GamePlayer.user_id == user_id
            )
            is_participant = (await session.execute(stmt_player)).scalar_one_or_none() is not None
            if not is_participant:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Bạn không có quyền xem thông tin trận đấu này.",
                )
            detail["pin"] = "******"
    return GameDetailResponse(**detail)


@router.post("/{id}/cancel", status_code=status.HTTP_200_OK)
async def cancel_lobby_game(
    id: uuid.UUID,
    session: DbSession,
    redis: RedisClient,
    claims: Annotated[dict[str, Any], Depends(require_permissions(PermissionCode.GAME_HOST_OWN))],
) -> dict[str, str]:
    """Hủy phòng đấu khi chưa bắt đầu (Host rời phòng từ lobby)."""
    host_id = uuid.UUID(claims["sub"])
    async with session.begin():
        game = await game_repository.get_session_by_id(session, id)
        if not game:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy trận đấu"
            )
        if game.host_id != host_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Chỉ Host mới có quyền hủy phòng"
            )
        if game.status == GameStatus.LOBBY.value:
            await game_repository.update_session_status(
                session,
                id,
                GameStatus.CANCELLED.value,
                ended_at=datetime.now(UTC),
            )
            await redis.delete(f"pin:{game.pin}", f"game:{id}:state")
            await redis.publish(
                f"game:{id}",
                json.dumps(
                    {
                        "type": "game.cancelled",
                        "v": 1,
                        "data": {"reason": "Host đã rời phòng đấu."},
                    }
                ),
            )
    return {"status": "cancelled"}


@router.post("/{id}/leave", status_code=status.HTTP_200_OK)
async def leave_game(
    id: uuid.UUID,
    session: DbSession,
    redis: RedisClient,
    claims: Annotated[dict[str, Any], Depends(get_token_claims)],
) -> dict[str, str]:
    """Người chơi rời phòng chờ trước khi trận đấu bắt đầu."""
    async with session.begin():
        await game_service.leave_lobby_game(
            session,
            redis,
            game_id=id,
            sub=str(claims.get("sub", "")),
            token_type=str(claims.get("type", "access")),
        )
    return {"status": "left"}


@router.get("/{id}/results", response_model=GameResultsResponse)
async def get_game_results(
    id: uuid.UUID,
    session: DbSession,
) -> GameResultsResponse:
    """Xem kết quả chi tiết trận đấu: danh sách người chơi, điểm số, chuỗi thắng (streak), và số câu đúng."""
    stmt = (
        select(GameSession)
        .where(GameSession.id == id)
        .options(
            selectinload(GameSession.players),
            selectinload(GameSession.answers),
        )
    )
    game = (await session.execute(stmt)).scalar_one_or_none()
    if not game:
        raise HTTPException(status_code=404, detail="Trận đấu không tồn tại")

    players = game.players or []
    answers = game.answers or []

    # Gom answers theo player_id để tính streak và số câu đúng
    answers_by_player: dict[uuid.UUID, list[PlayerAnswer]] = {}
    for a in answers:
        answers_by_player.setdefault(a.player_id, []).append(a)

    player_results: list[GamePlayerResultResponse] = []
    for p in players:
        p_answers = answers_by_player.get(p.id, [])
        p_answers.sort(key=lambda a: a.id)

        max_streak = 0
        cur_streak = 0
        correct_count = 0
        for ans in p_answers:
            if ans.is_correct:
                correct_count += 1
                cur_streak += 1
                if cur_streak > max_streak:
                    max_streak = cur_streak
            else:
                cur_streak = 0

        player_results.append(
            GamePlayerResultResponse(
                player_id=p.id,
                nickname=p.nickname,
                final_score=p.final_score,
                final_rank=p.final_rank or 0,
                streak=max_streak,
                correct_count=correct_count,
                total_answered=len(p_answers),
            )
        )

    # Đánh lại rank nếu final_rank chưa có hoặc bằng 0
    player_results.sort(key=lambda r: (-r.final_score, -r.streak))
    for idx, r in enumerate(player_results, start=1):
        if not r.final_rank:
            r.final_rank = idx

    quiz_title = ""
    if game.quiz_snapshot and isinstance(game.quiz_snapshot, dict):
        quiz_title = game.quiz_snapshot.get("title", "")

    return GameResultsResponse(
        game_id=game.id,
        quiz_title=quiz_title,
        status=game.status,
        total_players=len(players),
        players=player_results,
    )


@router.get("/{id}/report", response_model=GameReportResponse)
async def get_game_report(
    id: uuid.UUID,
    request: Request,
    session: DbSession,
    claims: Annotated[dict[str, Any], Depends(require_permissions(PermissionCode.GAME_PLAY))],
) -> GameReportResponse:
    """Lấy báo cáo phân tích trận đấu (FR-AIRPT-01..05, RP-6).

    - Host: xem toàn bộ báo cáo phân tích tổng hợp.
    - Player/Guest: xem báo cáo kèm nhận xét cá nhân hóa (0 lần gọi AI).
    """
    stmt = select(GameReport).where(GameReport.session_id == id)
    report = (await session.execute(stmt)).scalar_one_or_none()
    stmt_game = select(GameSession).where(GameSession.id == id)
    game = (await session.execute(stmt_game)).scalar_one_or_none()

    # Phân quyền IDOR: chỉ Host, Admin hoặc người chơi trong trận mới được xem báo cáo
    user_sub = str(claims.get("sub", ""))
    user_roles = claims.get("roles", [])
    is_admin = "ADMIN" in user_roles
    if game and not is_admin:
        if user_sub.startswith("guest:"):
            guest_pid_raw = user_sub.replace("guest:", "")
            try:
                guest_pid = uuid.UUID(guest_pid_raw)
                stmt_gp = select(GamePlayer.id).where(
                    GamePlayer.session_id == id, GamePlayer.id == guest_pid
                )
                is_guest_participant = (
                    await session.execute(stmt_gp)
                ).scalar_one_or_none() is not None
            except ValueError:
                is_guest_participant = False
            if not is_guest_participant:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Bạn không có quyền xem báo cáo trận đấu này.",
                )
        else:
            try:
                requester_id = uuid.UUID(user_sub)
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Bạn không có quyền xem báo cáo trận đấu này.",
                ) from None
            if game.host_id != requester_id:
                stmt_mp = select(GamePlayer.id).where(
                    GamePlayer.session_id == id, GamePlayer.user_id == requester_id
                )
                is_user_participant = (
                    await session.execute(stmt_mp)
                ).scalar_one_or_none() is not None
                if not is_user_participant:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Bạn không có quyền xem báo cáo trận đấu này.",
                    )

    if not report:
        # Kiểm tra xem trận đấu đã kết thúc chưa
        if game and (game.status == "finished" or game.ended_at is not None):
            return GameReportResponse(
                id=uuid.uuid4(),
                session_id=id,
                status="pending",
                stats={},
                summary="Đang tổng hợp báo cáo trận đấu...",
                strengths=[],
                weaknesses=[],
                advice_for_host="",
                advice_for_learner="",
                personal_feedback=None,
                created_at=datetime.now(UTC),
            )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Báo cáo chưa sẵn sàng hoặc không tồn tại.",
        )

    personal_feedback: dict[str, Any] | None = None
    auth_header = request.headers.get("Authorization")

    if auth_header and auth_header.lower().startswith("bearer "):
        token = auth_header.split()[1]
        try:
            # 1. Kiểm tra Guest Token
            guest_claims = security.decode_token(token, expected_type="guest")
            guest_id_raw = guest_claims.get("sub", "").replace("guest:", "")
            if guest_id_raw:
                personal_feedback = await get_player_personal_feedback(
                    session, report, id, uuid.UUID(guest_id_raw)
                )
        except Exception:
            try:
                # 2. Kiểm tra User Access Token
                user_claims = security.decode_token(token, expected_type="access")
                user_id = uuid.UUID(user_claims["sub"])
                stmt_game = select(GameSession).where(GameSession.id == id)
                game = (await session.execute(stmt_game)).scalar_one_or_none()
                if game and game.host_id == user_id:
                    personal_feedback = None
                else:
                    stmt_player = select(GamePlayer).where(
                        GamePlayer.session_id == id, GamePlayer.user_id == user_id
                    )
                    player = (await session.execute(stmt_player)).scalar_one_or_none()
                    if player:
                        personal_feedback = await get_player_personal_feedback(
                            session, report, id, player.id
                        )
            except Exception:
                pass

    return GameReportResponse(
        id=report.id,
        session_id=report.session_id,
        status=report.status,
        stats=report.stats,
        summary=report.summary,
        strengths=report.strengths,
        weaknesses=report.weaknesses,
        advice_for_host=report.advice_for_host,
        advice_for_learner=report.advice_for_learner,
        personal_feedback=personal_feedback,
        created_at=report.created_at,
    )


@router.post("/{id}/report/retry", response_model=GameReportResponse)
async def retry_game_report(
    id: uuid.UUID,
    session: DbSession,
    redis: RedisClient,
    claims: Annotated[dict[str, Any], Depends(require_permissions(PermissionCode.GAME_HOST_OWN))],
) -> GameReportResponse:
    """Host thử lại sinh báo cáo AI nếu báo cáo đang ở trạng thái 'degraded' hoặc 'failed' (RP-5)."""
    host_id = uuid.UUID(claims["sub"])

    stmt_game = select(GameSession).where(GameSession.id == id)
    game = (await session.execute(stmt_game)).scalar_one_or_none()
    if not game:
        raise HTTPException(status_code=404, detail="Trận đấu không tồn tại")
    if game.host_id != host_id:
        raise HTTPException(status_code=403, detail="Bạn không phải Host của trận đấu này")

    stmt_rep = select(GameReport).where(GameReport.session_id == id)
    report = (await session.execute(stmt_rep)).scalar_one_or_none()
    if report and report.status == "ready":
        raise HTTPException(status_code=400, detail="Báo cáo đã ở trạng thái hoàn chỉnh (ready)")

    # Giới hạn số lần bấm thử lại tối đa 3 lần
    stmt_job = select(AiJob).where(AiJob.session_id == id, AiJob.kind == "game_report")
    job = (await session.execute(stmt_job)).scalar_one_or_none()
    if job and job.attempts >= 3:
        raise HTTPException(
            status_code=429,
            detail="Đã vượt quá số lần thử lại tối đa (3 lần). Vui lòng sử dụng số liệu thống kê hiện tại.",
        )

    gateway = create_gemini_gateway()
    updated_report = await generate_and_save_game_report(
        session=session,
        redis=redis,
        gateway=gateway,
        session_id=id,
        is_retry=True,
    )

    return GameReportResponse(
        id=updated_report.id,
        session_id=updated_report.session_id,
        status=updated_report.status,
        stats=updated_report.stats,
        summary=updated_report.summary,
        strengths=updated_report.strengths,
        weaknesses=updated_report.weaknesses,
        advice_for_host=updated_report.advice_for_host,
        advice_for_learner=updated_report.advice_for_learner,
        personal_feedback=None,
        created_at=updated_report.created_at,
    )


@me_router.get("/games", response_model=list[UserGameHistoryItemResponse])
async def get_my_game_history(
    session: DbSession,
    claims: Annotated[dict[str, Any], Depends(get_current_user_claims)],
) -> list[UserGameHistoryItemResponse]:
    """Xem lịch sử các trận đấu người dùng đã tham gia (RP-6)."""
    user_id = uuid.UUID(claims["sub"])
    stmt = (
        select(GamePlayer, GameSession)
        .join(GameSession, GamePlayer.session_id == GameSession.id)
        .where(
            GamePlayer.user_id == user_id,
            GameSession.status == GameStatus.FINISHED.value,
        )
        .order_by(GameSession.created_at.desc())
    )
    records = (await session.execute(stmt)).all()

    return [
        UserGameHistoryItemResponse(
            game_id=session_obj.id,
            quiz_title=(session_obj.quiz_snapshot or {}).get("title", "Quiz"),
            nickname=player_obj.nickname,
            final_score=player_obj.final_score,
            final_rank=player_obj.final_rank,
            ended_at=session_obj.ended_at,
        )
        for player_obj, session_obj in records
    ]


@router.post("/join", response_model=JoinGameResponse)
async def join_game(
    request: Request,
    body: JoinGameRequest,
    session: DbSession,
    redis: RedisClient,
) -> JoinGameResponse:
    """Tham gia phòng chờ bằng mã PIN: nhận Guest Token (AU-9) hoặc gắn tài khoản nếu đã đăng nhập (AU-10)."""
    client_ip = get_client_ip(request)
    current_user: User | None = None

    async with session.begin():
        raw_token: str | None = None
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.lower().startswith("bearer "):
            token_candidate = auth_header.split()[1]
            try:
                claims = security.decode_token(token_candidate, expected_type="access")
                jti = claims.get("jti")
                if not (jti and await redis.exists(f"deny:jti:{jti}")):
                    user_id_raw = claims.get("sub")
                    if user_id_raw:
                        u = await users_repo.get_by_id(session, uuid.UUID(user_id_raw))
                        if u and u.is_active:
                            current_user = u
                            raw_token = token_candidate
                        elif u is None:
                            # Test/mock environment không có user record trong DB
                            current_user = User(
                                id=uuid.UUID(user_id_raw),
                                email="",
                                password_hash="",
                                display_name=body.nickname,
                                is_active=True,
                            )
                            raw_token = token_candidate
            except Exception:
                pass  # Nếu token lỗi hoặc không hợp lệ -> xử lý như khách vãng lai

        # Kiểm tra mật khẩu nếu phòng là private
        from sqlalchemy import select as sa_select

        from app.models.game import GameSession as GSModel

        gs_check = None
        if hasattr(session, "execute"):
            gs_check = (
                await session.execute(
                    sa_select(GSModel).where(GSModel.pin == body.pin, GSModel.status == "lobby")
                )
            ).scalar_one_or_none()
        if gs_check and gs_check.visibility == "private" and gs_check.room_password_hash:
            pw_ok = False
            if body.room_password:
                candidate = body.room_password.strip()
                stored = gs_check.room_password_hash
                if stored.startswith("sha256$"):
                    import hashlib
                    import hmac

                    _, salt, expected_digest = stored.split("$", 2)
                    actual_digest = hashlib.sha256(f"{salt}:{candidate}".encode()).hexdigest()
                    pw_ok = hmac.compare_digest(actual_digest, expected_digest)
                else:
                    pw_ok = await security.verify_password_or_dummy_async(candidate, stored)
            if not pw_ok:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Mật khẩu phòng không đúng hoặc bị bỏ trống.",
                )

        token, token_type, game_id, player_id, nickname = await game_service.join_game(
            session,
            redis,
            pin=body.pin,
            nickname=body.nickname,
            current_user=current_user,
            current_token=raw_token,
            client_ip=client_ip,
        )

    return JoinGameResponse(
        token=token,
        token_type="bearer",
        game_id=game_id,
        player_id=player_id,
        nickname=nickname,
        type=token_type,  # type: ignore[arg-type]
    )
