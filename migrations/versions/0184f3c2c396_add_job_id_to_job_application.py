
"""add job_id to job_application

Revision ID: 0184f3c2c396
Revises: 4c5d7379ee3d
Create Date: 2026-12-17 10:41:46.720210

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '0184f3c2c396'
down_revision = '4c5d7379ee3d'
branch_labels = None
depends_on = None


def upgrade():
    # Add job_id to interviews table
    with op.batch_alter_table('interviews', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('job_id', sa.Integer(), nullable=True)
        )
        batch_op.create_index(
            batch_op.f('ix_interviews_job_id'),
            ['job_id'],
            unique=False
        )
        batch_op.create_foreign_key(
            'fk_interviews_job_id_jobs',
            'jobs',
            ['job_id'],
            ['id']
        )

    # Add job_id to job_application table
    with op.batch_alter_table('job_application', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('job_id', sa.Integer(), nullable=True)
        )
        batch_op.create_index(
            batch_op.f('ix_job_application_job_id'),
            ['job_id'],
            unique=False
        )
        batch_op.create_unique_constraint(
            'uq_user_job_application',
            ['user_id', 'job_id']
        )
        batch_op.create_foreign_key(
            'fk_job_application_job_id_jobs',
            'jobs',
            ['job_id'],
            ['id']
        )


def downgrade():
    # Remove job_id from job_application table
    with op.batch_alter_table('job_application', schema=None) as batch_op:
        batch_op.drop_constraint(
            'fk_job_application_job_id_jobs',
            type_='foreignkey'
        )
        batch_op.drop_constraint(
            'uq_user_job_application',
            type_='unique'
        )
        batch_op.drop_index(
            batch_op.f('ix_job_application_job_id')
        )
        batch_op.drop_column('job_id')

    # Remove job_id from interviews table
    with op.batch_alter_table('interviews', schema=None) as batch_op:
        batch_op.drop_constraint(
            'fk_interviews_job_id_jobs',
            type_='foreignkey'
        )
        batch_op.drop_index(
            batch_op.f('ix_interviews_job_id')
        )
        batch_op.drop_column('job_id')
