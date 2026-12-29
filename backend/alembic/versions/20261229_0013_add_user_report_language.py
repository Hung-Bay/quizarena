"""add report_language to users

Revision ID: 0013
Revises: 0012
Create Date: 2026-12-29
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "report_language",
            sa.String(8),
            nullable=False,
            server_default=sa.text("'vi'"),
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "report_language")
