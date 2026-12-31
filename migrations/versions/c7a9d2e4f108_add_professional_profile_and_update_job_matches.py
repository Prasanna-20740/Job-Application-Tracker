"""add professional profile and update job matches

Revision ID: c7a9d2e4f108
Revises: a5b5a0750141
Create Date: 2026-12-31 12:44:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "c7a9d2e4f108"
down_revision = "a5b5a0750141"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "user_professional_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(length=150), nullable=True),
        sa.Column("phone", sa.String(length=20), nullable=True),
        sa.Column("current_city", sa.String(length=100), nullable=True),
        sa.Column("current_state", sa.String(length=100), nullable=True),
        sa.Column("degree", sa.String(length=150), nullable=True),
        sa.Column("department", sa.String(length=150), nullable=True),
        sa.Column("college", sa.String(length=200), nullable=True),
        sa.Column("graduation_year", sa.Integer(), nullable=True),
        sa.Column("cgpa", sa.Numeric(precision=4, scale=2), nullable=True),
        sa.Column("technical_skills", sa.JSON(), nullable=False),
        sa.Column("soft_skills", sa.JSON(), nullable=False),
        sa.Column("experience_type", sa.String(length=30), nullable=True),
        sa.Column("experience_years", sa.Numeric(precision=4, scale=1), nullable=True),
        sa.Column("experience_details", sa.JSON(), nullable=False),
        sa.Column("projects", sa.JSON(), nullable=False),
        sa.Column("preferred_role", sa.String(length=150), nullable=True),
        sa.Column("preferred_industry", sa.String(length=150), nullable=True),
        sa.Column("preferred_location", sa.JSON(), nullable=False),
        sa.Column("work_mode", sa.JSON(), nullable=False),
        sa.Column("employment_type", sa.JSON(), nullable=False),
        sa.Column("expected_salary", sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column("languages", sa.JSON(), nullable=False),
        sa.Column("linkedin_url", sa.String(length=500), nullable=True),
        sa.Column("github_url", sa.String(length=500), nullable=True),
        sa.Column("portfolio_url", sa.String(length=500), nullable=True),
        sa.Column("profile_status", sa.String(length=30), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_user_professional_profiles_user_id_users"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="uq_user_professional_profiles_user_id"),
    )
    with op.batch_alter_table("user_professional_profiles", schema=None) as batch_op:
        batch_op.create_index(batch_op.f("ix_user_professional_profiles_profile_status"), ["profile_status"], unique=False)

    with op.batch_alter_table("job_matches", schema=None) as batch_op:
        batch_op.add_column(sa.Column("professional_profile_id", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("candidate_version", sa.String(length=64), nullable=True))
        batch_op.create_index(batch_op.f("ix_job_matches_professional_profile_id"), ["professional_profile_id"], unique=False)
        batch_op.create_foreign_key(
            "fk_job_matches_professional_profile_id",
            "user_professional_profiles",
            ["professional_profile_id"],
            ["id"],
        )

    op.execute(
        sa.text(
            "UPDATE job_matches "
            "SET candidate_version = 'resume:' || CAST(resume_analysis_id AS VARCHAR) "
            "WHERE candidate_version IS NULL"
        )
    )

    with op.batch_alter_table("job_matches", schema=None) as batch_op:
        batch_op.alter_column("candidate_version", existing_type=sa.String(length=64), nullable=False)
        batch_op.alter_column("resume_analysis_id", existing_type=sa.Integer(), nullable=True)
        batch_op.drop_constraint("uq_user_job_analysis_match", type_="unique")
        batch_op.create_unique_constraint(
            "uq_user_job_candidate_version_match",
            ["user_id", "job_id", "job_analysis_id", "candidate_version"],
        )
        batch_op.create_check_constraint(
            "ck_job_matches_candidate_source",
            "resume_analysis_id IS NOT NULL OR professional_profile_id IS NOT NULL",
        )


def downgrade():
    bind = op.get_bind()
    profile_only_count = bind.execute(
        sa.text("SELECT COUNT(*) FROM job_matches WHERE resume_analysis_id IS NULL")
    ).scalar()
    if profile_only_count and profile_only_count > 0:
        raise RuntimeError(
            f"Cannot downgrade safely: {profile_only_count} profile-only job_matches row(s) "
            "have NULL resume_analysis_id. Delete or backfill them before downgrading."
        )

    with op.batch_alter_table("job_matches", schema=None) as batch_op:
        batch_op.drop_constraint("ck_job_matches_candidate_source", type_="check")
        batch_op.drop_constraint("uq_user_job_candidate_version_match", type_="unique")
        batch_op.create_unique_constraint(
            "uq_user_job_analysis_match",
            ["user_id", "job_id", "resume_analysis_id", "job_analysis_id"],
        )
        batch_op.alter_column("resume_analysis_id", existing_type=sa.Integer(), nullable=False)
        batch_op.drop_constraint("fk_job_matches_professional_profile_id", type_="foreignkey")
        batch_op.drop_index(batch_op.f("ix_job_matches_professional_profile_id"))
        batch_op.drop_column("candidate_version")
        batch_op.drop_column("professional_profile_id")

    with op.batch_alter_table("user_professional_profiles", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_user_professional_profiles_profile_status"))

    op.drop_table("user_professional_profiles")
