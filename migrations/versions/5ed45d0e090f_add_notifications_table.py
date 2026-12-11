
"""Add notifications table

Revision ID: 5ed45d0e090f
Revises: 6e5476735fe5
"""

from alembic import op
import sqlalchemy as sa

revision = '5ed45d0e090f'
down_revision = '6e5476735fe5'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=150), nullable=False),
        sa.Column('message', sa.String(length=500), nullable=False),
        sa.Column('type', sa.String(length=50), nullable=False),
        sa.Column('related_application_id', sa.Integer(), nullable=True),
        sa.Column('is_read', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ['related_application_id'],
            ['job_application.id'],
            ondelete='SET NULL'
        ),
        sa.ForeignKeyConstraint(
            ['user_id'],
            ['users.id'],
            ondelete='CASCADE'
        ),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        'ix_notifications_user_id',
        'notifications',
        ['user_id'],
        unique=False
    )


def downgrade():
    op.drop_index(
        'ix_notifications_user_id',
        table_name='notifications'
    )

    op.drop_table('notifications')
