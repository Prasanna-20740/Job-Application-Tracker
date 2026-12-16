"""add hr role to user_role enum

Revision ID: 96878303c95d
Revises: 03927e2a9c4f
Create Date: 2026-12-15 16:49:21.441431

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '96878303c95d'
down_revision = '03927e2a9c4f'
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'HR'")


def downgrade():
    pass
