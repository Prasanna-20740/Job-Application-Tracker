


"""Add user timezone and encrypted Slack webhook settings

Revision ID: be10873b2d36
Revises: 5ed45d0e090f
Create Date: 2026-12-14 11:25:10.013573
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "be10873b2d36"
down_revision = "5ed45d0e090f"
branch_labels = None
depends_on = None


def upgrade():
    # Add timezone column to existing users.
    # Existing users will receive Asia/Kolkata as the default.
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                "timezone",
                sa.String(length=100),
                nullable=False,
                server_default="Asia/Kolkata"
            )
        )

        batch_op.add_column(
            sa.Column(
                "slack_webhook_encrypted",
                sa.Text(),
                nullable=True
            )
        )


def downgrade():
    # Remove only the columns introduced by this migration.
    with op.batch_alter_table("users", schema=None) as batch_op:
        batch_op.drop_column("slack_webhook_encrypted")
        batch_op.drop_column("timezone")
