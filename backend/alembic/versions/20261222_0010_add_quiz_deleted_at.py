"""Thêm cột deleted_at vào bảng quizzes để hỗ trợ xóa mềm (soft delete).

Revision ID: 20261222_0010
Revises: 20261221_0009
Create Date: 2026-12-22 13:38:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "20261222_0010"
down_revision: str | None = "20261221_0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "quizzes",
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_quizzes_deleted_at", "quizzes", ["deleted_at"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_quizzes_deleted_at", table_name="quizzes")
    op.drop_column("quizzes", "deleted_at")
