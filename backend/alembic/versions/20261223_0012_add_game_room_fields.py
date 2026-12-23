"""add room_name, visibility, room_password_hash to game_sessions

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-23
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("game_sessions", sa.Column("room_name", sa.String(100), nullable=True))
    op.add_column(
        "game_sessions",
        sa.Column("visibility", sa.String(20), nullable=False, server_default="online"),
    )
    op.add_column("game_sessions", sa.Column("room_password_hash", sa.String(255), nullable=True))


def downgrade() -> None:
    op.drop_column("game_sessions", "room_password_hash")
    op.drop_column("game_sessions", "visibility")
    op.drop_column("game_sessions", "room_name")
