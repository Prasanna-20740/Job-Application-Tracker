import logging
import os
from datetime import datetime, timedelta

from flask_mail import Message

from celery_app import celery
from app import (
    app as flask_app,
    db,
    mail,
    User,
    JobApplication,
    ApplicationStatus,
    extract_pdf_text,
    extract_skills
)


logger = logging.getLogger(__name__)


# --------------------------------------------------
# Asynchronous Resume Parsing Task
# --------------------------------------------------

@celery.task(
    bind=True,
    name="tasks.parse_resume"
)
def parse_resume_task(self, application_id):

    application = JobApplication.query.get(application_id)

    if application is None:
        return {
            "status": "NOT_FOUND",
            "application_id": application_id
        }

    if not application.resume_path:
        application.resume_parse_status = "FAILED"
        db.session.commit()

        return {
            "status": "FAILED",
            "message": "No resume file found",
            "application_id": application_id
        }

    upload_folder = flask_app.config.get(
        "UPLOAD_FOLDER",
        os.path.join(flask_app.root_path, "uploads")
    )

    file_path = os.path.join(
        upload_folder,
        os.path.basename(application.resume_path)
    )

    try:

        # Mark parsing as started.
        application.resume_parse_status = "PROCESSING"
        db.session.commit()

        if not os.path.isfile(file_path):
            raise FileNotFoundError("Resume file not found")

        # Extract PDF text.
        extracted_text = extract_pdf_text(file_path)

        # Extract skills from resume text.
        skills = extract_skills(extracted_text)

        # Save parsing results.
        application.resume_text = extracted_text
        application.resume_skills = skills
        application.resume_parse_status = "COMPLETED"
        application.resume_parsed_at = datetime.utcnow()

        db.session.commit()

        logger.info(
            "Resume parsing completed for application %s",
            application_id
        )

        return {
            "status": "COMPLETED",
            "application_id": application_id,
            "skills": skills
        }

    except Exception:

        db.session.rollback()

        logger.exception(
            "Resume parsing failed for application %s",
            application_id
        )

        # Update the database status after failure.
        application = JobApplication.query.get(application_id)

        if application is not None:
            application.resume_parse_status = "FAILED"
            db.session.commit()

        raise

# --------------------------------------------------
# Stale Application Alert - Day 16
# --------------------------------------------------

@celery.task(
    bind=True,
    name="tasks.send_stale_application_alerts"
)
def send_stale_application_alerts(self):

    cutoff_date = datetime.utcnow() - timedelta(days=14)

    stale_applications = JobApplication.query.filter(
        JobApplication.updated_at <= cutoff_date,
        JobApplication.stale_alert_sent_at.is_(None),
        JobApplication.user_id.isnot(None),
        JobApplication.status.notin_([
            ApplicationStatus.OFFER,
            ApplicationStatus.REJECTED
        ])
    ).all()

    sent_count = 0
    failed_count = 0

    for application in stale_applications:

        try:
            user = application.user

            if user is None or not user.email:
                logger.warning(
                    "No email found for application %s",
                    application.id
                )
                continue

            message = Message(
                subject="Reminder: Update Your Job Application",
                recipients=[user.email],
                body=(
                    f"Hello {user.username},\n\n"
                    f"Your job application for "
                    f"{application.role} at {application.company} "
                    f"has not been updated for more than 14 days.\n\n"
                    "Please log in to your Job Application Tracker "
                    "and update its current status.\n\n"
                    "Regards,\n"
                    "Job Application Tracker"
                )
            )

            mail.send(message)

            application.stale_alert_sent_at = datetime.utcnow()
            db.session.commit()

            sent_count += 1

            logger.info(
                "Stale alert sent for application %s",
                application.id
            )

        except Exception:

            db.session.rollback()
            failed_count += 1

            logger.exception(
                "Failed to send stale alert for application %s",
                application.id
            )

    return {
        "status": "COMPLETED",
        "total_stale": len(stale_applications),
        "sent": sent_count,
        "failed": failed_count
    }
@celery.task(name="tasks.send_test_email")
def send_test_email(recipient):
    """Send one test email through Celery to a specified recipient."""

    message = Message(
        subject="Celery + Mailtrap Test Email",
        recipients=[recipient],
        body=(
            "Hello!\n\n"
            "This is a test email sent successfully through "
            "Celery and Flask-Mail.\n\n"
            "Redis: Task Broker\n"
            "Celery: Background Task Worker\n"
            "Mailtrap: Email Testing SMTP\n\n"
            "Regards,\n"
            "Job Application Tracker"
        )
    )

    mail.send(message)

    logger.info("Test email sent to %s", recipient)

    return {
        "status": "SUCCESS",
        "recipient": recipient
    }


# --------------------------------------------------
# AI Resume Analysis, Job Analysis & Matching Tasks
# --------------------------------------------------

@celery.task(bind=True, name="tasks.analyze_user_resume", max_retries=2, default_retry_delay=10)
def analyze_user_resume_task(self, user_id, resume_path, analysis_version=None):
    from sqlalchemy.exc import OperationalError
    from app import UserResumeAnalysis
    from services.ai_resume_analyzer import (
        DEFAULT_ANALYSIS_VERSION,
        analyze_and_store_resume,
        compute_resume_hash,
        resolve_user_resume_path,
    )

    version = analysis_version or DEFAULT_ANALYSIS_VERSION
    upload_folder = flask_app.config.get(
        "UPLOAD_FOLDER",
        os.path.join(flask_app.root_path, "uploads"),
    )

    try:
        safe_rel, abs_path = resolve_user_resume_path(user_id, resume_path, upload_folder)
        resume_hash = compute_resume_hash(abs_path)
        extracted_text = extract_pdf_text(abs_path)
        record = analyze_and_store_resume(
            db=db,
            UserResumeAnalysis=UserResumeAnalysis,
            user_id=user_id,
            resume_path=safe_rel,
            resume_hash=resume_hash,
            resume_text=extracted_text,
            analysis_version=version,
        )
        if record.status == "COMPLETED":
            try:
                compute_user_matches_task.delay(user_id, record.id)
            except Exception:
                logger.warning("Failed to enqueue match computation for user_id=%s", user_id)
        return {"status": record.status, "analysis_id": record.id}
    except (ValueError, PermissionError, FileNotFoundError) as exc:
        logger.warning("Resume analysis validation failed for user_id=%s: %s", user_id, type(exc).__name__)
        return {"status": "FAILED", "error": str(exc)}
    except (OperationalError, ConnectionError, TimeoutError) as exc:
        db.session.rollback()
        logger.warning(
            "Transient failure in analyze_user_resume_task for user_id=%s (%s); retrying",
            user_id,
            type(exc).__name__,
        )
        raise self.retry(exc=exc)
    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error in analyze_user_resume_task for user_id=%s", user_id)
        return {"status": "FAILED", "error": "Resume analysis failed"}


@celery.task(bind=True, name="tasks.analyze_job", max_retries=2, default_retry_delay=10)
def analyze_job_task(self, job_id, analysis_version=None):
    from sqlalchemy.exc import OperationalError
    from app import Job, JobAnalysis
    from services.ai_job_analyzer import DEFAULT_JOB_ANALYSIS_VERSION, analyze_and_store_job

    version = analysis_version or DEFAULT_JOB_ANALYSIS_VERSION
    try:
        job = db.session.get(Job, job_id)
        if job is None:
            return {"status": "NOT_FOUND", "job_id": job_id}

        record = analyze_and_store_job(db, JobAnalysis, job, analysis_version=version)
        return {"status": record.status, "job_analysis_id": record.id}
    except (OperationalError, ConnectionError, TimeoutError) as exc:
        db.session.rollback()
        logger.warning(
            "Transient failure in analyze_job_task for job_id=%s (%s); retrying",
            job_id,
            type(exc).__name__,
        )
        raise self.retry(exc=exc)
    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error in analyze_job_task for job_id=%s", job_id)
        return {"status": "FAILED", "error": "Job analysis failed"}


@celery.task(
    bind=True,
    name="tasks.compute_user_matches",
    max_retries=2,
    default_retry_delay=10
)
def compute_user_matches_task(self, user_id, resume_analysis_id=None):
    from datetime import date
    from sqlalchemy.exc import OperationalError
    from app import (
        User,
        Job,
        JobAnalysis,
        JobMatch,
        ProfessionalProfile,
        UserResumeAnalysis,
    )
    from services.ai_job_analyzer import DEFAULT_JOB_ANALYSIS_VERSION, analyze_and_store_job
    from services.job_matching_service import (
        build_candidate_profile,
        compute_and_store_match,
        generate_candidate_version,
    )

    try:
        user = db.session.get(User, user_id)
        if user is None:
            logger.info("Skipping match computation: user_id=%s not found", user_id)
            return {"status": "SKIPPED", "matches": 0}

        preferred_location = user.preferred_location
        profile = ProfessionalProfile.query.filter_by(user_id=user_id).first()

        ra = None
        if resume_analysis_id is not None:
            candidate_ra = db.session.get(UserResumeAnalysis, resume_analysis_id)
            if candidate_ra is not None and candidate_ra.user_id == user_id and candidate_ra.status == "COMPLETED":
                ra = candidate_ra
        else:
            ra = (
                UserResumeAnalysis.query.filter_by(user_id=user_id, status="COMPLETED")
                .order_by(UserResumeAnalysis.id.desc())
                .first()
            )

        if profile is None and ra is None:
            logger.info("Skipping match computation: no profile or completed resume for user_id=%s", user_id)
            return {"status": "SKIPPED", "matches": 0}

        candidate_data = build_candidate_profile(
            resume_analysis=ra,
            professional_profile=profile,
            preferred_location=preferred_location,
        )
        candidate_version = generate_candidate_version(candidate_data)

        today = date.today()
        active_jobs = Job.query.filter(
            Job.status == "PUBLISHED",
            Job.application_deadline >= today,
        ).all()

        count = 0
        failed = 0

        for job in active_jobs:
            try:
                ja = JobAnalysis.query.filter_by(
                    job_id=job.id,
                    analysis_version=DEFAULT_JOB_ANALYSIS_VERSION,
                ).first()

                if ja is None or ja.status != "COMPLETED":
                    ja = analyze_and_store_job(
                        db,
                        JobAnalysis,
                        job,
                        analysis_version=DEFAULT_JOB_ANALYSIS_VERSION,
                    )

                compute_and_store_match(
                    db,
                    JobMatch,
                    user_id,
                    job,
                    resume_analysis=ra,
                    job_analysis=ja,
                    preferred_location=preferred_location,
                    professional_profile=profile,
                )
                count += 1
            except (OperationalError, ConnectionError, TimeoutError):
                raise
            except Exception:
                db.session.rollback()
                failed += 1
                logger.exception("Match computation failed for user_id=%s job_id=%s", user_id, job.id)

        return {
            "status": "COMPLETED",
            "matches": count,
            "failed": failed,
            "candidate_version": candidate_version,
        }
    except (OperationalError, ConnectionError, TimeoutError) as exc:
        db.session.rollback()
        logger.warning(
            "Transient failure in compute_user_matches_task for user_id=%s (%s); retrying",
            user_id,
            type(exc).__name__,
        )
        raise self.retry(exc=exc)
    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error in compute_user_matches_task for user_id=%s", user_id)
        return {"status": "FAILED", "error": "Match computation failed"}


@celery.task(
    bind=True,
    name="tasks.match_job_for_eligible_candidates",
    max_retries=2,
    default_retry_delay=10
)
def match_job_for_eligible_candidates_task(self, job_id, analysis_version=None):
    from datetime import date
    from sqlalchemy.exc import OperationalError
    from app import (
        Job,
        JobAnalysis,
        ProfessionalProfile,
        Role,
        User,
        UserResumeAnalysis,
    )
    from services.ai_job_analyzer import DEFAULT_JOB_ANALYSIS_VERSION, analyze_and_store_job

    version = analysis_version or DEFAULT_JOB_ANALYSIS_VERSION
    try:
        job = db.session.get(Job, job_id)
        if job is None or job.status != "PUBLISHED" or job.application_deadline < date.today():
            logger.info("Skipping candidate match dispatch: job_id=%s not active/published", job_id)
            return {"status": "SKIPPED", "dispatched": 0}

        ja = JobAnalysis.query.filter_by(job_id=job.id, analysis_version=version).first()
        if ja is None or ja.status != "COMPLETED":
            ja = analyze_and_store_job(db, JobAnalysis, job, analysis_version=version)

        profile_user_ids = {
            uid for (uid,) in (
                db.session.query(ProfessionalProfile.user_id)
                .join(User, User.id == ProfessionalProfile.user_id)
                .filter(User.role == Role.USER)
                .all()
            )
        }
        resume_user_ids = {
            uid for (uid,) in (
                db.session.query(UserResumeAnalysis.user_id)
                .join(User, User.id == UserResumeAnalysis.user_id)
                .filter(User.role == Role.USER, UserResumeAnalysis.status == "COMPLETED")
                .distinct()
                .all()
            )
        }
        eligible_user_ids = sorted(profile_user_ids | resume_user_ids)

        dispatched = 0
        failed = 0
        for uid in eligible_user_ids:
            try:
                compute_user_matches_task.delay(uid)
                dispatched += 1
            except Exception:
                failed += 1
                logger.warning("Failed to dispatch match task for user_id=%s job_id=%s", uid, job_id)

        logger.info("Dispatched %s match tasks for job_id=%s (failed=%s)", dispatched, job_id, failed)
        return {"status": "COMPLETED", "job_analysis_id": ja.id, "dispatched": dispatched, "failed": failed}
    except (OperationalError, ConnectionError, TimeoutError) as exc:
        db.session.rollback()
        logger.warning("Transient failure in match_job_for_eligible_candidates_task for job_id=%s (%s); retrying", job_id, type(exc).__name__)
        raise self.retry(exc=exc)
    except Exception:
        db.session.rollback()
        logger.exception("Unexpected error in match_job_for_eligible_candidates_task for job_id=%s", job_id)
        return {"status": "FAILED", "error": "Job candidate matching dispatch failed"}
