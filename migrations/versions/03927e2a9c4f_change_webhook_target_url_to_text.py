"""Change webhook target URL to text

Revision ID: 03927e2a9c4f
Revises: be10873b2d36
"""
from alembic import op
import sqlalchemy as sa


revision = '03927e2a9c4f'
down_revision = 'be10873b2d36'
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column(
        'webhook_deliveries',
        'target_url',
        existing_type=sa.VARCHAR(length=1000),
        type_=sa.Text(),
        existing_nullable=False
    )


def downgrade():
    op.alter_column(
        'webhook_deliveries',
        'target_url',
        existing_type=sa.Text(),
        type_=sa.VARCHAR(length=1000),
        existing_nullable=False
    )
