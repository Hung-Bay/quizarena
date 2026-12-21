"""Thêm cột cloned_from_id vào quizzes và tạo bảng quiz_likes."""

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "quizzes",
        sa.Column(
            "cloned_from_id",
            sa.Uuid(),
            sa.ForeignKey("quizzes.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.create_table(
        "quiz_likes",
        sa.Column(
            "quiz_id", sa.Uuid(), sa.ForeignKey("quizzes.id", ondelete="CASCADE"), primary_key=True
        ),
        sa.Column(
            "user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_table("quiz_likes")
    op.drop_column("quizzes", "cloned_from_id")
