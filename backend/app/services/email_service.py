"""Dịch vụ gửi email (SMTP STARTTLS) phục vụ mã xác thực OTP."""

import asyncio
import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def _send_smtp_sync(to_email: str, subject: str, body: str) -> None:
    settings = get_settings()
    if not settings.smtp_user or not settings.smtp_password:
        logger.warning(
            "SMTP chưa được cấu hình (SMTP_USER/SMTP_PASSWORD trống). Bỏ qua gửi email tới %s.",
            to_email,
        )
        return

    msg = EmailMessage()
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        server.starttls()
        server.login(settings.smtp_user, settings.smtp_password.get_secret_value())
        server.send_message(msg)


async def send_otp_email(to_email: str, code: str) -> None:
    """Gửi mã OTP 6 số tới email người dùng."""
    settings = get_settings()
    ttl_minutes = max(1, settings.email_otp_ttl_seconds // 60)
    subject = f"[QuizArena] Mã xác nhận đăng nhập: {code}"
    body = (
        f"Xin chào,\n\n"
        f"Mã xác nhận đăng nhập QuizArena của bạn là: {code}\n"
        f"Mã có hiệu lực trong {ttl_minutes} phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.\n\n"
        f"Trân trọng,\nQuizArena"
    )
    await asyncio.to_thread(_send_smtp_sync, to_email, subject, body)


async def send_game_report_email(
    to_email: str,
    *,
    quiz_title: str,
    nickname: str,
    final_score: int,
    final_rank: int,
    total_players: int,
    game_id: str,
) -> None:
    """Gửi email tóm tắt kết quả trận đấu cho người dùng đã bật email_report_enabled."""
    subject = f"[QuizArena] Báo cáo kết quả trận đấu: {quiz_title}"
    body = (
        f"Xin chào {nickname},\n\n"
        f"Trận đấu \"{quiz_title}\" đã kết thúc! Dưới đây là kết quả của bạn:\n"
        f"- Hạng: #{final_rank} / {total_players}\n"
        f"- Tổng điểm: {final_score}\n\n"
        f"Xem báo cáo chi tiết tại: https://requiz.io.vn/games/{game_id}/report\n\n"
        f"Trân trọng,\nQuizArena"
    )
    await asyncio.to_thread(_send_smtp_sync, to_email, subject, body)
