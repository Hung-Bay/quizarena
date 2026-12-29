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
    evaluation: str = "",
    advice_for_learner: str = "",
    weak_topics: list[str] | None = None,
    language: str = "vi",
) -> None:
    """Gửi email tóm tắt kết quả trận đấu kèm nhận xét thực tế (không gửi link)."""
    _ = game_id
    topics_list = [t.strip() for t in (weak_topics or []) if t and t.strip()]

    if language == "en":
        subject = f"[QuizArena] Match Report: {quiz_title}"
        lines = [
            f"Hi {nickname},",
            "",
            f'The match "{quiz_title}" has ended! Here is your result:',
        ]
        if final_rank > 0:
            lines.append(f"- Rank: #{final_rank} / {total_players}")
            lines.append(f"- Total score: {final_score}")
        else:
            lines.append(f"- Total players: {total_players}")
        if evaluation:
            lines.extend(["", f"Overall Evaluation: {evaluation}"])
        if advice_for_learner:
            lines.extend(["", "Review Advice For You:", advice_for_learner])
        if topics_list:
            lines.extend(["", "Topics to review:"])
            lines.extend(f"- {t}" for t in topics_list)
        lines.extend(["", "Best regards,", "QuizArena"])
    else:
        subject = f"[QuizArena] Báo cáo kết quả trận đấu: {quiz_title}"
        lines = [
            f"Xin chào {nickname},",
            "",
            f'Trận đấu "{quiz_title}" đã kết thúc! Dưới đây là kết quả của bạn:',
        ]
        if final_rank > 0:
            lines.append(f"- Hạng: #{final_rank} / {total_players}")
            lines.append(f"- Tổng điểm: {final_score}")
        else:
            lines.append(f"- Tổng số người chơi: {total_players}")
        if evaluation:
            lines.extend(["", f"Đánh giá chung: {evaluation}"])
        if advice_for_learner:
            lines.extend(["", "Lời khuyên ôn tập dành cho bạn:", advice_for_learner])
        if topics_list:
            lines.extend(["", "Các chủ đề cần lưu ý:"])
            lines.extend(f"- {t}" for t in topics_list)
        lines.extend(["", "Trân trọng,", "QuizArena"])

    body = "\n".join(lines)
    await asyncio.to_thread(_send_smtp_sync, to_email, subject, body)
