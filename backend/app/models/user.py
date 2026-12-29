from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, String, func, text
from sqlalchemy.dialects.postgresql import CITEXT
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.quiz import Quiz


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, server_default=text("gen_random_uuid()")
    )
    # citext: so sánh không phân biệt hoa thường → UNIQUE chặn "A@x.com" và "a@x.com" (FR-AUTH-01)
    email: Mapped[str] = mapped_column(CITEXT(), unique=True)
    password_hash: Mapped[str]
    display_name: Mapped[str]
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    email_report_enabled: Mapped[bool] = mapped_column(server_default=text("false"))
    report_language: Mapped[str] = mapped_column(
        String(8), nullable=False, default="vi", server_default=text("'vi'")
    )
    token_version: Mapped[int] = mapped_column(server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    quizzes: Mapped[list[Quiz]] = relationship(
        "Quiz", back_populates="owner", cascade="all, delete-orphan"
    )
