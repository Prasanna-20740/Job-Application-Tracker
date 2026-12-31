
from datetime import date, timedelta, datetime
from enum import Enum
import hashlib
import logging
import secrets
import os
import re
import uuid
import csv
import io
import json
import time
import sentry_sdk
from sentry_sdk.integrations.flask import FlaskIntegration
from dotenv import load_dotenv
from flask_caching import Cache
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_talisman import Talisman
from flask_cors import CORS
from services.job_search_service import job_search_service
from schemas.job_suggestion import JobSuggestion
from flask_mail import Mail, Message
from functools import wraps
from services.security_service import sanitize_notes
from cryptography.fernet import Fernet, InvalidToken
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from urllib.parse import urlparse

load_dotenv()
if os.getenv("SENTRY_DSN"):
    sentry_sdk.init(
        dsn=os.getenv("SENTRY_DSN"),
        integrations=[FlaskIntegration()],
        default_integrations=False,
        traces_sample_rate=0.0,
    )

from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    create_refresh_token,
    jwt_required,
    get_jwt_identity,
    get_jwt,
    decode_token
)

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from flask import (
    jsonify,
    request,
    send_from_directory,
    Response,
    stream_with_context
)

from flask_openapi3 import OpenAPI, Info
from pydantic import BaseModel, Field

from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from redis import Redis
from sqlalchemy import text
from werkzeug.utils import secure_filename
from pypdf import PdfReader
from schemas.application_schema import ApplicationSchema
from marshmallow import ValidationError
def encrypt_webhook_url(webhook_url):
    """Encrypt a Slack webhook URL before database storage."""
    if not webhook_url:
        return None

    encryption_key = os.getenv("SLACK_WEBHOOK_ENCRYPTION_KEY")

    if not encryption_key:
        raise RuntimeError("Slack webhook encryption key is not configured")

    cipher = Fernet(encryption_key.encode())
    return cipher.encrypt(webhook_url.encode()).decode()


def decrypt_webhook_url(encrypted_url):
    """Decrypt a stored Slack webhook URL."""
    if not encrypted_url:
        return None

    encryption_key = os.getenv("SLACK_WEBHOOK_ENCRYPTION_KEY")

    if not encryption_key:
        raise RuntimeError("Slack webhook encryption key is not configured")

    cipher = Fernet(encryption_key.encode())
    return cipher.decrypt(encrypted_url.encode()).decode()
# --------------------------------------------------
# Logger Configuration
# --------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    force=True
)

logger = logging.getLogger(__name__)

# --------------------------------------------------
# Flask Configuration
# --------------------------------------------------

def _env_bool(name, default=False):
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


ENABLE_SWAGGER_UI = _env_bool("ENABLE_SWAGGER_UI", default=False)

app = OpenAPI(
    __name__,
    doc_ui=ENABLE_SWAGGER_UI,
    info=Info(
        title="Job Application Tracker API",
        version="1.0.0",
        description="REST API for managing job applications"
    ),
    security_schemes={
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT"
        }
    }
)

security = [{"BearerAuth": []}]

# --------------------------------------------------
#  Rate Limiting Configuration
# --------------------------------------------------
def get_rate_limit_key():
    auth_header = request.headers.get("Authorization", "")
    parts = auth_header.split()

    if (
        len(parts) == 2
        and parts[0].lower() == "bearer"
    ):
        try:
            payload = decode_token(parts[1])
            user_id = payload.get("sub")

            if user_id is not None:
                return f"user:{user_id}"

        except Exception:
            pass

    return f"ip:{get_remote_address()}"
# --------------------------------------------------
# Day 15 - Flask-Limiter Configuration
# --------------------------------------------------

# --------------------------------------------------
# Day 44 - Redis Configuration
# --------------------------------------------------

REDIS_KEY_PREFIX = os.getenv("REDIS_KEY_PREFIX", "")

# --------------------------------------------------
# Flask-Limiter Configuration
# --------------------------------------------------

limiter = Limiter(
    key_func=get_rate_limit_key,
    app=app,
    default_limits=["100 per minute"],
    storage_uri=os.getenv(
        "RATELIMIT_STORAGE_URI",
        "redis://localhost:6379/1"
    ),
    storage_options={
        "key_prefix": f"{REDIS_KEY_PREFIX}ratelimit:"
    },
    strategy="fixed-window",
    headers_enabled=True,
    in_memory_fallback_enabled=True,
    swallow_errors=True
)

# --------------------------------------------------
# Redis Cache Configuration
# --------------------------------------------------

app.config["CACHE_TYPE"] = "RedisCache"
app.config["CACHE_REDIS_URL"] = os.getenv(
    "REDIS_URL",
    "redis://localhost:6379/0"
)
app.config["CACHE_DEFAULT_TIMEOUT"] = 1800
app.config["CACHE_KEY_PREFIX"] = (
    f"{REDIS_KEY_PREFIX}cache:"
)

cache = Cache(app)


# Shared Redis client for real-time notifications (SSE)
notification_redis = Redis.from_url(
    app.config["CACHE_REDIS_URL"],
    decode_responses=True,
    socket_connect_timeout=2,
    socket_timeout=2
)

# --------------------------------------------------
# API Usage Metrics
# --------------------------------------------------

API_CALLS_COUNTER_KEY = f"{REDIS_KEY_PREFIX}metrics:api_calls:total"


@app.before_request
def count_api_requests():
    """Count API requests using Redis."""
    if (
        request.path.startswith("/api/")
        and request.path not in {
            "/api/health",
            "/api/admin/dashboard",
        }
        and request.method != "OPTIONS"
    ):
        try:
            notification_redis.incr(API_CALLS_COUNTER_KEY)
        except Exception:
            # Metrics failure must not interrupt API requests.
            pass

# Upload Configuration
app.config["UPLOAD_FOLDER"] = os.path.join(
    app.root_path, "uploads"
)

app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024


# Database Configuration
app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres123@localhost:5434/job_tracker"
)

app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
# Email Configuration - Mailtrap SMTP

app.config["MAIL_SERVER"] = os.getenv("MAIL_SERVER")
app.config["MAIL_PORT"] = int(os.getenv("MAIL_PORT", 2525))
app.config["MAIL_USERNAME"] = os.getenv("MAIL_USERNAME")
app.config["MAIL_PASSWORD"] = os.getenv("MAIL_PASSWORD")
app.config["MAIL_USE_TLS"] = os.getenv("MAIL_USE_TLS", "True").lower() == "true"
app.config["MAIL_USE_SSL"] = os.getenv("MAIL_USE_SSL", "False").lower() == "true"
app.config["MAIL_DEFAULT_SENDER"] = os.getenv(
    "MAIL_DEFAULT_SENDER",
    "testing@example.com"
)

mail = Mail(app)

os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

db = SQLAlchemy(app)
migrate = Migrate(app, db)
# --------------------------------------------------
# Health Check API
# --------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health_check():
    database_status = "connected"
    redis_status = "connected"

    try:
        db.session.execute(text("SELECT 1"))
    except Exception:
        database_status = "disconnected"
        logger.exception("Database health check failed")

    try:
        redis_client = Redis.from_url(
            app.config["CACHE_REDIS_URL"],
            socket_connect_timeout=2,
            socket_timeout=2
        )
        redis_client.ping()
    except Exception:
        redis_status = "disconnected"
        logger.exception("Redis health check failed")

    is_healthy = (
        database_status == "connected"
        and redis_status == "connected"
    )

    return jsonify({
        "status": "healthy" if is_healthy else "unhealthy",
        "database": database_status,
        "redis": redis_status
    }), 200 if is_healthy else 503



# --------------------------------------------------
# JWT Configuration
# --------------------------------------------------

DEFAULT_DEV_JWT_SECRET = "local-development-secret-change-before-production"
APP_ENV = (os.getenv("APP_ENV") or os.getenv("ENVIRONMENT") or os.getenv("FLASK_ENV") or "development").strip().lower()
IS_PRODUCTION = APP_ENV == "production"
FORCE_HTTPS = _env_bool("FORCE_HTTPS", default=IS_PRODUCTION)

def _resolve_jwt_secret():
    secret = (os.environ.get("JWT_SECRET_KEY") or "").strip()
    if IS_PRODUCTION and (not secret or secret == DEFAULT_DEV_JWT_SECRET):
        raise RuntimeError("JWT_SECRET_KEY must be set to a strong non-default secret in production.")
    return secret or DEFAULT_DEV_JWT_SECRET

app.config["JWT_SECRET_KEY"] = _resolve_jwt_secret()

app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(minutes=15)
app.config["JWT_REFRESH_TOKEN_EXPIRES"] = timedelta(days=7)
app.config["JWT_TOKEN_LOCATION"] = ["headers"]

jwt = JWTManager(app)

# --------------------------------------------------
#  Security Headers Configuration
# --------------------------------------------------

Talisman(
    app,
    force_https=FORCE_HTTPS,
    frame_options="DENY",
    referrer_policy="strict-origin-when-cross-origin",
    content_security_policy={
        "default-src": ["'self'"],
        "script-src": [
            "'self'",
            "'sha256-0l7jaR6NNjiLLJ2qocdy2nOHYIG++0+bcSJVLPggZWw='",
            "'unsafe-hashes'",
            "'sha256-t07Wi8kXvUsGb9nvFVPKLOvA/h+IunEiOz2d/9vlJXU='"
        ],
        "style-src": [
            "'self'",
            "'sha256-BMA3RBkUygxa3xW2oZSjB/AWXM4Q7jQ6uaCFeWiIXuM='",
            "'sha256-c485UmyGra4Qbo/84+PfDEiIfSk1vPr6Oi3vjb8VzUg='"
        ],
        "img-src": ["'self'", "data:"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        "frame-ancestors": ["'none'"]
    }
)

# --------------------------------------------------
# CORS Configuration
# --------------------------------------------------

CORS(
    app,
    resources={
        r"/*": {
            "origins": ["http://localhost:3000"]
        }
    },
    allow_headers=["Content-Type", "Authorization"],
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    expose_headers=[
        "X-RateLimit-Limit",
        "X-RateLimit-Remaining",
        "Retry-After"
    ]
)

# --------------------------------------------------
# Application Status Enum
# --------------------------------------------------

class ApplicationStatus(Enum):
    APPLIED = "APPLIED"
    PHONE_SCREEN = "PHONE_SCREEN"
    INTERVIEW = "INTERVIEW"
    OFFER = "OFFER"
    REJECTED = "REJECTED"

class Role(Enum):
    USER = "USER"
    HR = "HR"
    ADMIN = "ADMIN"

# --------------------------------------------------
# User Model
# --------------------------------------------------

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    username = db.Column(
        db.String(100),
        unique=True,
        nullable=False
    )

    email = db.Column(
        db.String(150),
        unique=True,
        nullable=False
    )

    password_hash = db.Column(
        db.String(255),
        nullable=True
    )

    timezone = db.Column(
        db.String(100),
        nullable=False,
        default="Asia/Kolkata",
        server_default="Asia/Kolkata"
    )

    preferred_location = db.Column(
        db.String(120),
        nullable=True
    )

    resume_path = db.Column(
        db.String(255),
        nullable=True
    )

    slack_webhook_encrypted = db.Column(
        db.Text,
        nullable=True
    )

    role = db.Column(
    db.Enum(Role, name="user_role"),
    nullable=False,
    default=Role.USER
    )

    approval_status = db.Column(
        db.String(20),
        nullable=False,
        default="APPROVED",
        server_default="APPROVED"
    )

    applications = db.relationship(
        "JobApplication",
        backref="user",
        lazy=True
    )

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "role": self.role.value if self.role else Role.USER.value,
            "approval_status": self.approval_status or "APPROVED"
        }

class HRRegistration(db.Model):
    __tablename__ = "hr_registrations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    company_name = db.Column(db.String(200), nullable=False)
    cin_number = db.Column(db.String(21), unique=True, nullable=True)
    company_type = db.Column(db.String(50), nullable=False)
    company_address = db.Column(db.Text, nullable=False)
    hr_name = db.Column(db.String(120), nullable=False)
    approval_status = db.Column(db.String(20), nullable=False, default="PENDING")
    reference_token_hash = db.Column(db.String(64), unique=True, nullable=False)
    submitted_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    reviewed_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    reviewed_at = db.Column(db.DateTime, nullable=True)
    rejection_reason = db.Column(db.Text, nullable=True)

    user = db.relationship("User", foreign_keys=[user_id], backref=db.backref("hr_registration", uselist=False))
    reviewer = db.relationship("User", foreign_keys=[reviewed_by])

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "company_name": self.company_name,
            "cin_number": self.cin_number,
            "company_type": self.company_type,
            "company_address": self.company_address,
            "hr_name": self.hr_name,
            "hr_email": self.user.email if self.user else None,
            "approval_status": self.approval_status,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "reviewed_by": self.reviewed_by,
            "reviewed_at": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "rejection_reason": self.rejection_reason,
        }


class Job(db.Model):
    __tablename__ = "jobs"

    id = db.Column(db.Integer, primary_key=True)
    hr_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    company_name = db.Column(db.String(200), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    required_skills = db.Column(db.Text, nullable=False)
    experience_level = db.Column(db.String(50), nullable=False)
    employment_type = db.Column(db.String(50), nullable=False)
    work_mode = db.Column(db.String(50), nullable=False)
    location = db.Column(db.String(150), nullable=False)
    vacancies = db.Column(db.Integer, nullable=False, default=1)
    min_salary = db.Column(db.Integer, nullable=True)
    max_salary = db.Column(db.Integer, nullable=True)
    qualification = db.Column(db.String(200), nullable=True)
    responsibilities = db.Column(db.Text, nullable=True)
    benefits = db.Column(db.Text, nullable=True)
    application_deadline = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="DRAFT", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    published_at = db.Column(db.DateTime, nullable=True)

    hr_user = db.relationship("User", foreign_keys=[hr_user_id])

    def to_dict(self):
        return {
            "id": self.id,
            "hr_user_id": self.hr_user_id,
            "company_name": self.company_name,
            "title": self.title,
            "description": self.description,
            "required_skills": self.required_skills,
            "experience_level": self.experience_level,
            "employment_type": self.employment_type,
            "work_mode": self.work_mode,
            "location": self.location,
            "vacancies": self.vacancies,
            "min_salary": self.min_salary,
            "max_salary": self.max_salary,
            "qualification": self.qualification,
            "responsibilities": self.responsibilities,
            "benefits": self.benefits,
            "application_deadline": self.application_deadline.isoformat() if self.application_deadline else None,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "published_at": self.published_at.isoformat() if self.published_at else None,
        }


# --------------------------------------------------
# AI Resume Analysis, Job Analysis & Job Match Models
# --------------------------------------------------

class UserResumeAnalysis(db.Model):
    __tablename__ = "user_resume_analyses"
    __table_args__ = (
        db.UniqueConstraint(
            "user_id",
            "resume_hash",
            "analysis_version",
            name="uq_user_resume_hash_version",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    resume_path = db.Column(db.String(500), nullable=False)
    resume_hash = db.Column(db.String(64), nullable=False, index=True)
    status = db.Column(db.String(20), nullable=False, default="PENDING", index=True)
    skills_json = db.Column(db.JSON, nullable=True)
    education_json = db.Column(db.JSON, nullable=True)
    experience_json = db.Column(db.JSON, nullable=True)
    certifications_json = db.Column(db.JSON, nullable=True)
    summary = db.Column(db.Text, nullable=True)
    analysis_version = db.Column(db.String(32), nullable=False, default="v1")
    error_message = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    analyzed_at = db.Column(db.DateTime, nullable=True)

    user = db.relationship("User", foreign_keys=[user_id])

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "resume_path": self.resume_path,
            "resume_hash": self.resume_hash,
            "status": self.status,
            "skills": self.skills_json or [],
            "education": self.education_json or [],
            "experience": self.experience_json or [],
            "certifications": self.certifications_json or [],
            "summary": self.summary,
            "analysis_version": self.analysis_version,
            "error_message": self.error_message,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "analyzed_at": self.analyzed_at.isoformat() if self.analyzed_at else None,
        }


class JobAnalysis(db.Model):
    __tablename__ = "job_analyses"
    __table_args__ = (
        db.UniqueConstraint(
            "job_id",
            "analysis_version",
            name="uq_job_analysis_version",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey("jobs.id"), nullable=False, index=True)
    required_skills_json = db.Column(db.JSON, nullable=True)
    preferred_skills_json = db.Column(db.JSON, nullable=True)
    min_experience_years = db.Column(db.Float, nullable=True)
    max_experience_years = db.Column(db.Float, nullable=True)
    qualification_json = db.Column(db.JSON, nullable=True)
    analysis_version = db.Column(db.String(32), nullable=False, default="v1")
    status = db.Column(db.String(20), nullable=False, default="PENDING", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    analyzed_at = db.Column(db.DateTime, nullable=True)

    job = db.relationship("Job", foreign_keys=[job_id])

    def to_dict(self):
        return {
            "id": self.id,
            "job_id": self.job_id,
            "required_skills": self.required_skills_json or [],
            "preferred_skills": self.preferred_skills_json or [],
            "min_experience_years": self.min_experience_years,
            "max_experience_years": self.max_experience_years,
            "qualifications": self.qualification_json or [],
            "analysis_version": self.analysis_version,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "analyzed_at": self.analyzed_at.isoformat() if self.analyzed_at else None,
        }


class ProfessionalProfile(db.Model):
    __tablename__ = "user_professional_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    full_name = db.Column(db.String(150), nullable=True)
    phone = db.Column(db.String(20), nullable=True)
    current_city = db.Column(db.String(100), nullable=True)
    current_state = db.Column(db.String(100), nullable=True)
    degree = db.Column(db.String(150), nullable=True)
    department = db.Column(db.String(150), nullable=True)
    college = db.Column(db.String(200), nullable=True)
    graduation_year = db.Column(db.Integer, nullable=True)
    cgpa = db.Column(db.Numeric(4, 2), nullable=True)
    technical_skills = db.Column(db.JSON, nullable=False, default=list)
    soft_skills = db.Column(db.JSON, nullable=False, default=list)
    experience_type = db.Column(db.String(30), nullable=True)
    experience_years = db.Column(db.Numeric(4, 1), nullable=True)
    experience_details = db.Column(db.JSON, nullable=False, default=list)
    projects = db.Column(db.JSON, nullable=False, default=list)
    preferred_role = db.Column(db.String(150), nullable=True)
    preferred_industry = db.Column(db.String(150), nullable=True)
    preferred_location = db.Column(db.JSON, nullable=False, default=list)
    work_mode = db.Column(db.JSON, nullable=False, default=list)
    employment_type = db.Column(db.JSON, nullable=False, default=list)
    expected_salary = db.Column(db.Numeric(12, 2), nullable=True)
    languages = db.Column(db.JSON, nullable=False, default=list)
    linkedin_url = db.Column(db.String(500), nullable=True)
    github_url = db.Column(db.String(500), nullable=True)
    portfolio_url = db.Column(db.String(500), nullable=True)
    profile_status = db.Column(db.String(30), nullable=False, default="DRAFT", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = db.relationship("User", backref=db.backref("professional_profile", uselist=False))


class JobMatch(db.Model):
    __tablename__ = "job_matches"
    __table_args__ = (
        db.UniqueConstraint(
            "user_id",
            "job_id",
            "job_analysis_id",
            "candidate_version",
            name="uq_user_job_candidate_version_match",
        ),
        db.CheckConstraint(
            "resume_analysis_id IS NOT NULL OR professional_profile_id IS NOT NULL",
            name="ck_job_matches_candidate_source",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    job_id = db.Column(db.Integer, db.ForeignKey("jobs.id"), nullable=False, index=True)
    resume_analysis_id = db.Column(
        db.Integer,
        db.ForeignKey("user_resume_analyses.id"),
        nullable=True,
        index=True,
    )
    professional_profile_id = db.Column(
        db.Integer,
        db.ForeignKey("user_professional_profiles.id"),
        nullable=True,
        index=True,
    )
    job_analysis_id = db.Column(
        db.Integer,
        db.ForeignKey("job_analyses.id"),
        nullable=False,
        index=True,
    )
    candidate_version = db.Column(db.String(64), nullable=False)
    score = db.Column(db.Float, nullable=False, index=True)
    matched_skills_json = db.Column(db.JSON, nullable=True)
    missing_skills_json = db.Column(db.JSON, nullable=True)
    explanation_json = db.Column(db.JSON, nullable=True)
    computed_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    user = db.relationship("User", foreign_keys=[user_id])
    job = db.relationship("Job", foreign_keys=[job_id])
    resume_analysis = db.relationship("UserResumeAnalysis", foreign_keys=[resume_analysis_id])
    professional_profile = db.relationship("ProfessionalProfile", foreign_keys=[professional_profile_id])
    job_analysis = db.relationship("JobAnalysis", foreign_keys=[job_analysis_id])

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "job_id": self.job_id,
            "resume_analysis_id": self.resume_analysis_id,
            "professional_profile_id": self.professional_profile_id,
            "job_analysis_id": self.job_analysis_id,
            "candidate_version": self.candidate_version,
            "score": self.score,
            "matched_skills": self.matched_skills_json or [],
            "missing_skills": self.missing_skills_json or [],
            "explanation": self.explanation_json or {},
            "computed_at": self.computed_at.isoformat() if self.computed_at else None,
        }


# --------------------------------------------------
# Token Blocklist Model
# --------------------------------------------------

class TokenBlocklist(db.Model):
    __tablename__ = "token_blocklist"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    jti = db.Column(
        db.String(36),
        unique=True,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow
    )

# --------------------------------------------------
# Audit Log Model
# --------------------------------------------------

class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    actor_user_id = db.Column(
        db.Integer,
        nullable=True
    )

    actor_username = db.Column(
        db.String(100),
        nullable=False
    )

    action = db.Column(
        db.String(100),
        nullable=False
    )

    target_user_id = db.Column(
        db.Integer,
        nullable=True
    )

    target_username = db.Column(
        db.String(100),
        nullable=True
    )

    details = db.Column(
        db.JSON,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow
    )


def record_audit(
    actor,
    action,
    target=None,
    details=None
):
    audit = AuditLog(
        actor_user_id=actor.id,
        actor_username=actor.username,
        action=action,
        target_user_id=target.id if target else None,
        target_username=target.username if target else None,
        details=details
    )

    db.session.add(audit)

# --------------------------------------------------
# Notification Model
# --------------------------------------------------

class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    title = db.Column(
        db.String(150),
        nullable=False
    )

    message = db.Column(
        db.String(500),
        nullable=False
    )

    type = db.Column(
        db.String(50),
        nullable=False,
        default="GENERAL"
    )

    related_application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_application.id", ondelete="SET NULL"),
        nullable=True
    )

    is_read = db.Column(
        db.Boolean,
        nullable=False,
        default=False
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "title": self.title,
            "message": self.message,
            "type": self.type,
            "related_application_id": self.related_application_id,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat()
        }

# --------------------------------------------------
# Job Application Model
# --------------------------------------------------

class JobApplication(db.Model):
    __tablename__ = "job_application"

    __table_args__ = (
        db.Index(
            "ix_job_application_user_status_applied_date",
            "user_id",
            "status",
            "applied_date"
        ),
        db.UniqueConstraint(
            "user_id",
            "job_id",
            name="uq_user_job_application"
        ),
    )

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    company = db.Column(
        db.String(150),
        nullable=False
    )

    role = db.Column(
        db.String(150),
        nullable=False
    )

    status = db.Column(
        db.Enum(
            ApplicationStatus,
            name="application_status"
        ),
        nullable=False,
        default=ApplicationStatus.APPLIED
    )

    applied_date = db.Column(
        db.Date,
        nullable=False,
        default=date.today
    )

    notes = db.Column(
        db.Text,
        nullable=True
    )

    job_id = db.Column(
        db.Integer,
        db.ForeignKey("jobs.id"),
        nullable=True,
        index=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=True
    )

    # Resume File Path
    resume_path = db.Column(
        db.String(255),
        nullable=True
    )

    # Resume Parsing Fields - Day 16
    resume_text = db.Column(
        db.Text,
        nullable=True
    )

    resume_skills = db.Column(
        db.JSON,
        nullable=True
    )

    resume_parse_status = db.Column(
        db.String(20),
        nullable=False,
        default="NOT_STARTED",
        server_default="NOT_STARTED"
    )

    resume_parsed_at = db.Column(
        db.DateTime,
        nullable=True
    )

    # Timestamps
    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow
    )

    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

    # Stale Application Alert - Day 16
    stale_alert_sent_at = db.Column(
        db.DateTime,
        nullable=True
    )
    hr_notes = db.Column(
        db.Text,
        nullable=True
    )
    candidate_message = db.Column(
        db.Text,
        nullable=True
    )
    updated_at = db.Column(
        db.DateTime,
        nullable=True,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

    def to_dict(self):
        return {
            "id": self.id,
            "company": self.company,
            "role": self.role,
            "status": self.status.value,
            "applied_date": (
                self.applied_date.isoformat()
                if self.applied_date else None
            ),
            "notes": self.notes,
            "user_id": self.user_id,
            "job_id": self.job_id,
            "resume_path": self.resume_path,
            "resume_filename": os.path.basename(self.resume_path) if self.resume_path else None,
            "resume_skills": self.resume_skills,
        }

# --------------------------------------------------
# Interview Model
# --------------------------------------------------

class Interview(db.Model):
    __tablename__ = "interviews"

    id = db.Column(db.Integer, primary_key=True)

    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_application.id"),
        nullable=False
    )

    interview_date = db.Column(
        db.DateTime,
        nullable=False
    )

    interview_type = db.Column(
        db.String(100),
        nullable=True
    )

    meeting_link = db.Column(
        db.String(500),
        nullable=True
    )

    notes = db.Column(
        db.Text,
        nullable=True
    )

    job_id = db.Column(
        db.Integer,
        db.ForeignKey("jobs.id"),
        nullable=True,
        index=True
    )

    reminder_sent = db.Column(
        db.Boolean,
        nullable=False,
        default=False
    )

    application = db.relationship(
        "JobApplication",
        backref=db.backref("interviews", lazy=True)
    )

# --------------------------------------------------
# Application Status History Model
# --------------------------------------------------

class ApplicationStatusHistory(db.Model):
    __tablename__ = "application_status_history"

    id = db.Column(db.Integer, primary_key=True)

    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_application.id"),
        nullable=False,
        index=True
    )

    status = db.Column(
        db.Enum(
            ApplicationStatus,
            name="application_history_status"
        ),
        nullable=False
    )

    entered_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow
    )

    exited_at = db.Column(
        db.DateTime,
        nullable=True
    )
    previous_status = db.Column(
        db.String(50),
        nullable=True
    )
    changed_by_user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=True
    )
    candidate_message = db.Column(
        db.Text,
        nullable=True
    )

    application = db.relationship(
        "JobApplication",
        backref=db.backref("status_history", lazy=True)
    )


# --------------------------------------------------
# Webhook Delivery Model
# --------------------------------------------------

class WebhookDelivery(db.Model):
    __tablename__ = "webhook_deliveries"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    event_type = db.Column(
        db.String(100),
        nullable=False,
        index=True
    )

    payload = db.Column(
        db.JSON,
        nullable=False
    )

    target_url = db.Column(
    db.Text,
    nullable=False
    )

    status = db.Column(
        db.String(20),
        nullable=False,
        default="PENDING",
        index=True
    )

    attempt_count = db.Column(
        db.Integer,
        nullable=False,
        default=0
    )

    next_retry_at = db.Column(
        db.DateTime,
        nullable=True
    )

    last_error = db.Column(
        db.Text,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow
    )

    delivered_at = db.Column(
        db.DateTime,
        nullable=True
    )


# --------------------------------------------------
# JWT Token Blocklist Callback
# --------------------------------------------------

@jwt.token_in_blocklist_loader
def check_if_token_revoked(jwt_header, jwt_payload):
    jti = jwt_payload["jti"]

    token = db.session.query(TokenBlocklist.id).filter_by(
        jti=jti
    ).scalar()

    return token is not None
# --------------------------------------------------
# Admin Authorization Decorator
# --------------------------------------------------

def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def decorated_function(*args, **kwargs):

        try:
            current_user_id = int(get_jwt_identity())

        except (TypeError, ValueError):
            return jsonify({
                "error": "Invalid user identity"
            }), 401

        current_user = db.session.get(User, current_user_id)

        if current_user is None:
            return jsonify({
                "error": "User not found"
            }), 404

        if current_user.role != Role.ADMIN:
            return jsonify({
                "error": "Admin access required"
            }), 403

        return fn(*args, **kwargs)

    return decorated_function

# --------------------------------------------------
# Helper Functions
# --------------------------------------------------

def is_valid_user_id(user_id):

    if user_id is None:
        return True

    if not isinstance(user_id, int) or isinstance(user_id, bool):
        return False

    return db.session.get(User, user_id) is not None


def parse_application_data(data, creating=False):

    if not isinstance(data, dict):
        raise ValueError("Request body must be a JSON object")

    parsed = {}

    if creating and "company" not in data:
        raise ValueError("Company is required")

    if "company" in data:
        company = data["company"]

        if not isinstance(company, str) or not company.strip():
            raise ValueError("Company must be a non-empty string")

        parsed["company"] = company.strip()

    if creating and "role" not in data:
        raise ValueError("Role is required")

    if "role" in data:
        role = data["role"]

        if not isinstance(role, str) or not role.strip():
            raise ValueError("Role must be a non-empty string")

        parsed["role"] = role.strip()

    if "notes" in data:
        notes = data["notes"]

        if notes is not None and not isinstance(notes, str):
            raise ValueError("Notes must be a string or null")

        parsed["notes"] = sanitize_notes(notes)

    if "status" in data:
        status = data["status"]

        if not isinstance(status, str):
            raise ValueError("Status must be a string")

        try:
            parsed["status"] = ApplicationStatus(
                status.strip().upper()
            ).value

        except ValueError:
            valid_statuses = [
                item.value for item in ApplicationStatus
            ]

            raise ValueError(
                f"Invalid status. Allowed values: {valid_statuses}"
            )

    if "applied_date" in data:
        applied_date = data["applied_date"]

        if not isinstance(applied_date, str):
            raise ValueError(
                "applied_date must use YYYY-MM-DD format"
            )

        try:
            parsed["applied_date"] = date.fromisoformat(applied_date)

        except ValueError:
            raise ValueError(
                "Invalid applied_date. Use YYYY-MM-DD format"
            )

    if "user_id" in data:
        user_id = data["user_id"]

        if user_id is not None and not is_valid_user_id(user_id):
            raise ValueError("Invalid user_id")

        parsed["user_id"] = user_id

    return parsed


# --------------------------------------------------
# Resume Helper Functions
# --------------------------------------------------

def delete_resume_file(resume_path):

    if not resume_path:
        return

    filename = os.path.basename(resume_path)

    if not filename:
        return

    file_path = os.path.join(
        app.config["UPLOAD_FOLDER"],
        filename
    )

    try:
        if os.path.isfile(file_path):
            os.remove(file_path)
            logger.info("Resume file deleted: %s", filename)

    except OSError:
        logger.exception("Unable to delete resume file: %s", filename)


def extract_pdf_text(file_path):

    reader = PdfReader(file_path)

    if reader.is_encrypted:
        raise ValueError("Password-protected PDFs are not supported")

    extracted_text = []

    for page in reader.pages:
        page_text = page.extract_text()

        if page_text:
            extracted_text.append(page_text)

    return "\n".join(extracted_text)


def extract_skills(text):

    skills_list = [
        "Python",
        "Flask",
        "Django",
        "Java",
        "JavaScript",
        "React",
        "HTML",
        "CSS",
        "SQL",
        "PostgreSQL",
        "MySQL",
        "MongoDB",
        "Docker",
        "Git",
        "GitHub",
        "REST API",
        "Machine Learning",
        "Pandas",
        "NumPy",
        "AWS"
    ]

    found_skills = []

    for skill in skills_list:
        pattern = (
            r"(?<!\w)" +
            re.escape(skill) +
            r"(?!\w)"
        )

        if re.search(pattern, text, re.IGNORECASE):
            found_skills.append(skill)

    return found_skills


# --------------------------------------------------
# Application Service Layer
# --------------------------------------------------

from services.application_service import (
    ApplicationService,
    ApplicationNotFound,
    DuplicateApplication
)

application_service = ApplicationService(
    db,
    JobApplication,
    ApplicationStatus,
    ApplicationStatusHistory,
    WebhookDelivery
)


# --------------------------------------------------
# Home API
# --------------------------------------------------

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "Job Application Tracker API is running"
    }), 200

# --------------------------------------------------
# JWT Authentication APIs
# --------------------------------------------------

@app.route("/api/auth/register", methods=["POST"])
@limiter.limit("5 per minute")
def register():

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "Request body is required"
        }), 400

    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    if not username or not email or not password:
        return jsonify({
            "error": "Username, email and password are required"
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must be at least 8 characters"
        }), 400

    existing_user = User.query.filter(
        (User.username == username) |
        (User.email == email)
    ).first()

    if existing_user:
        return jsonify({
            "error": "Username or email already exists"
        }), 409

    user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(password)
    )

    db.session.add(user)
    db.session.commit()

    return jsonify({
        "message": "User registered successfully",
        "user": user.to_dict()
    }), 201


@app.route("/api/auth/login", methods=["POST"])
@limiter.limit("5 per minute")
def login():

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "Request body is required"
        }), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.password_hash:
        return jsonify({
            "error": "Invalid email or password"
        }), 401

    if not check_password_hash(user.password_hash, password):
        return jsonify({
            "error": "Invalid email or password"
        }), 401

    if user.role == Role.HR and user.approval_status != "APPROVED":
        if user.approval_status == "REJECTED":
            return jsonify({
                "error": "Your HR registration was rejected. Please contact support."
            }), 403
        return jsonify({
            "error": "Your HR account is pending Admin verification."
        }), 403

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role.value}
    )

    refresh_token = create_refresh_token(
        identity=str(user.id)
    )

    return jsonify({
        "message": "Login successful",
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user.to_dict()
    }), 200

@app.route("/api/auth/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():

    current_user_id = get_jwt_identity()
    user = db.session.get(User, int(current_user_id))

    if not user:
        return jsonify({"error": "User not found"}), 404

    if user.role == Role.HR and user.approval_status != "APPROVED":
        return jsonify({"error": "HR account is not approved"}), 403

    new_access_token = create_access_token(
        identity=current_user_id,
        additional_claims={"role": user.role.value}
    )

    return jsonify({
        "message": "Access token refreshed successfully",
        "access_token": new_access_token,
        "user": user.to_dict()
    }), 200


def role_required(*allowed_roles):
    """Verify the authenticated user's database role."""
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            current_user_id = get_jwt_identity()
            user = db.session.get(User, int(current_user_id))

            if not user:
                return jsonify({"error": "User not found"}), 404

            if user.role == Role.HR and user.approval_status != "APPROVED":
                return jsonify({"error": "HR account is not approved"}), 403

            if user.role not in allowed_roles:
                return jsonify({"error": "Forbidden: insufficient permissions"}), 403

            return fn(*args, **kwargs)

        return wrapper

    return decorator


@app.route("/api/admin/dashboard", methods=["GET"])
@role_required(Role.ADMIN)
def admin_dashboard():
    total_users = User.query.count()
    total_applications = JobApplication.query.count()

    try:
        total_api_calls = int(
            notification_redis.get(API_CALLS_COUNTER_KEY) or 0
        )
    except Exception:
        total_api_calls = 0

    total_hr_accounts = User.query.filter_by(role=Role.HR).count()
    pending_hr_approvals = HRRegistration.query.filter_by(approval_status="PENDING").count()
    approved_hr_accounts = HRRegistration.query.filter_by(approval_status="APPROVED").count()
    rejected_hr_approvals = HRRegistration.query.filter_by(approval_status="REJECTED").count()

    total_job_postings = Job.query.count()
    published_jobs = Job.query.filter_by(status="PUBLISHED").count()
    active_applications = JobApplication.query.filter(
        JobApplication.status != ApplicationStatus.REJECTED
    ).count()

    # User registrations grouped by role (User model has no created_at timestamp)
    role_rows = (
        db.session.query(User.role, db.func.count(User.id))
        .group_by(User.role)
        .all()
    )
    user_registrations = [
        {"date": r.value if r else "USER", "count": int(c)}
        for r, c in role_rows
    ]

    # Job postings by status
    job_rows = (
        db.session.query(Job.status, db.func.count(Job.id))
        .group_by(Job.status)
        .all()
    )
    job_postings_by_status = [
        {"status": s or "UNKNOWN", "count": int(c)}
        for s, c in job_rows
    ]

    # Application status distribution
    app_rows = (
        db.session.query(JobApplication.status, db.func.count(JobApplication.id))
        .group_by(JobApplication.status)
        .all()
    )
    application_status_distribution = [
        {"status": s.value if s else "UNKNOWN", "count": int(c)}
        for s, c in app_rows
    ]

    # HR approval status
    hr_rows = (
        db.session.query(HRRegistration.approval_status, db.func.count(HRRegistration.id))
        .group_by(HRRegistration.approval_status)
        .all()
    )
    hr_approval_status = [
        {"status": s or "UNKNOWN", "count": int(c)}
        for s, c in hr_rows
    ]

    # Recent platform activity from AuditLog
    recent_logs = (
        AuditLog.query.order_by(AuditLog.id.desc())
        .limit(8)
        .all()
    )
    recent_activity = [
        {
            "id": log.id,
            "action": log.action,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in recent_logs
    ]

    return jsonify({
        "total_users": total_users,
        "total_applications": total_applications,
        "total_api_calls": total_api_calls,
        "api_calls_tracking": "since_counter_enabled",
        "kpis": {
            "total_registered_users": total_users,
            "total_hr_accounts": total_hr_accounts,
            "pending_hr_approvals": pending_hr_approvals,
            "approved_hr_accounts": approved_hr_accounts,
            "rejected_hr_approvals": rejected_hr_approvals,
            "total_job_postings": total_job_postings,
            "published_jobs": published_jobs,
            "total_applications": total_applications,
            "active_applications": active_applications,
            "total_api_calls": total_api_calls
        },
        "charts": {
            "user_registrations": user_registrations,
            "job_postings_by_status": job_postings_by_status,
            "application_status_distribution": application_status_distribution,
            "hr_approval_status": hr_approval_status,
        },
        "recent_activity": recent_activity,
    }), 200


@app.route("/api/admin/jobs", methods=["GET"])
@role_required(Role.ADMIN)
def admin_list_jobs():
    search = (request.args.get("search") or "").strip().lower()
    status_filter = (request.args.get("status") or "").strip().upper()
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(50, max(1, request.args.get("per_page", 10, type=int)))

    app_count_subq = (
        db.session.query(
            JobApplication.job_id,
            db.func.count(JobApplication.id).label("applicants_count"),
        )
        .filter(JobApplication.job_id.isnot(None))
        .group_by(JobApplication.job_id)
        .subquery()
    )

    query = (
        db.session.query(
            Job,
            User,
            db.func.coalesce(app_count_subq.c.applicants_count, 0).label("applicants_count"),
        )
        .join(User, Job.hr_user_id == User.id)
        .outerjoin(app_count_subq, Job.id == app_count_subq.c.job_id)
    )

    if status_filter and status_filter != "ALL":
        query = query.filter(Job.status == status_filter)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                Job.title.ilike(pattern),
                Job.company_name.ilike(pattern),
                Job.location.ilike(pattern),
                User.username.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    total = query.count()
    rows = (
        query.order_by(Job.id.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return jsonify({
        "jobs": [
            {
                "id": job.id,
                "title": job.title,
                "company_name": job.company_name,
                "hr_name": hr_user.username,
                "hr_email": hr_user.email,
                "status": job.status,
                "location": job.location,
                "work_mode": job.work_mode,
                "employment_type": job.employment_type,
                "application_deadline": job.application_deadline.isoformat() if job.application_deadline else None,
                "vacancies": job.vacancies,
                "applicants_count": int(cnt or 0),
            }
            for job, hr_user, cnt in rows
        ],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": (total + per_page - 1) // per_page,
        },
    }), 200


@app.route("/api/hr/dashboard", methods=["GET"])
@role_required(Role.ADMIN, Role.HR)
def hr_dashboard():
    current_user_id = int(get_jwt_identity())
    user = db.session.get(User, current_user_id)
    total_applications = JobApplication.query.count()
    company_name = user.hr_registration.company_name if user and user.hr_registration else None
    return jsonify({
        "total_applications": total_applications,
        "company_name": company_name,
    }), 200


@app.route("/api/admin/users", methods=["GET"])
@role_required(Role.ADMIN)
def admin_list_users():
    users = User.query.order_by(User.id.asc()).all()
    result = []
    for u in users:
        item = u.to_dict()
        if u.hr_registration:
            item["hr_details"] = u.hr_registration.to_dict()
        result.append(item)
    return jsonify({
        "users": result
    }), 200


@app.route("/api/hr/applications", methods=["GET"])
@role_required(Role.ADMIN, Role.HR)
def hr_list_applications():
    current_user_id = int(get_jwt_identity())
    current_user = db.session.get(User, current_user_id)
    is_admin = current_user and current_user.role == Role.ADMIN

    search = (request.args.get("search") or "").strip().lower()
    status_filter = (request.args.get("status") or "").strip().upper()
    job_id_filter = request.args.get("job_id", type=int)
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(50, max(1, request.args.get("per_page", 10, type=int)))

    query = (
        db.session.query(JobApplication, User, Job)
        .join(User, JobApplication.user_id == User.id)
        .outerjoin(Job, JobApplication.job_id == Job.id)
    )
    if not is_admin:
        query = query.filter(Job.hr_user_id == current_user_id)

    if status_filter and status_filter != "ALL":
        try:
            query = query.filter(JobApplication.status == ApplicationStatus[status_filter])
        except KeyError:
            return jsonify({"error": "Invalid status filter"}), 400

    if job_id_filter:
        query = query.filter(JobApplication.job_id == job_id_filter)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            db.or_(
                JobApplication.role.ilike(pattern),
                JobApplication.company.ilike(pattern),
                User.username.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    total = query.count()
    rows = (
        query.order_by(JobApplication.id.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    return jsonify({
        "applications": [
            {
                "id": a.id,
                "job_id": a.job_id,
                "job_title": j.title if j else a.role,
                "company": a.company,
                "role": a.role,
                "candidate_name": u.username,
                "candidate_email": u.email,
                "status": a.status.value if a.status else "APPLIED",
                "applied_date": a.applied_date.isoformat() if a.applied_date else None,
                "has_resume": bool(a.resume_path),
                "resume_filename": os.path.basename(a.resume_path) if a.resume_path else None,
                "hr_notes": a.hr_notes,
            }
            for a, u, j in rows
        ],
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": (total + per_page - 1) // per_page,
        },
    }), 200


def _get_hr_owned_application(app_id, current_user_id):
    current_user = db.session.get(User, current_user_id)
    is_admin = current_user and current_user.role == Role.ADMIN
    row = (
        db.session.query(JobApplication, User, Job)
        .join(User, JobApplication.user_id == User.id)
        .outerjoin(Job, JobApplication.job_id == Job.id)
        .filter(JobApplication.id == app_id)
        .first()
    )
    if not row:
        return None, None, None, (jsonify({"error": "Application not found"}), 404)
    application, applicant, job = row
    if not is_admin and (not job or job.hr_user_id != current_user_id):
        return None, None, None, (jsonify({"error": "Forbidden"}), 403)
    return application, applicant, job, None


@app.route("/api/hr/applications/<int:app_id>", methods=["GET"])
@role_required(Role.ADMIN, Role.HR)
def hr_get_application_detail(app_id):
    current_user_id = int(get_jwt_identity())
    application, applicant, job, err = _get_hr_owned_application(app_id, current_user_id)
    if err:
        return err

    parsed_skills = []
    if application.resume_skills:
        try:
            parsed_skills = json.loads(application.resume_skills)
        except Exception:
            parsed_skills = [s.strip() for s in str(application.resume_skills).split(",") if s.strip()]

    return jsonify({
        "application": {
            "id": application.id,
            "job_id": application.job_id,
            "job_title": job.title if job else application.role,
            "company": application.company,
            "status": application.status.value if application.status else "APPLIED",
            "applied_date": application.applied_date.isoformat() if application.applied_date else None,
            "hr_notes": application.hr_notes or "",
            "candidate_message": application.candidate_message or "",
            "has_resume": bool(application.resume_path),
            "resume_filename": os.path.basename(application.resume_path) if application.resume_path else None,
            "job": {
                "title": job.title if job else application.role,
                "company_name": job.company_name if job else application.company,
                "description": job.description if job else "",
                "required_skills": job.required_skills if job else "",
                "location": job.location if job else "",
                "work_mode": job.work_mode if job else "",
                "employment_type": job.employment_type if job else "",
            },
            "candidate": {
                "id": applicant.id,
                "name": applicant.username,
                "email": applicant.email,
            },
            "parsed_resume": {
                "skills": parsed_skills,
                "available": bool(parsed_skills),
            },
        }
    }), 200


@app.route("/api/hr/applications/<int:app_id>/status", methods=["PATCH"])
@role_required(Role.ADMIN, Role.HR)
def hr_update_application_status(app_id):
    current_user_id = int(get_jwt_identity())
    application, _applicant, _job, err = _get_hr_owned_application(app_id, current_user_id)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")
    hr_notes = data.get("hr_notes")
    candidate_message = data.get("candidate_message")

    prev_status = application.status.value if application.status else "APPLIED"
    status_alias = {
        "UNDER_REVIEW": "PHONE_SCREEN",
        "SHORTLISTED": "PHONE_SCREEN",
        "OFFERED": "OFFER",
    }

    if new_status is not None:
        normalized = str(new_status).strip().upper()
        normalized = status_alias.get(normalized, normalized)
        try:
            application.status = ApplicationStatus[normalized]
        except KeyError:
            return jsonify({"error": "Invalid application status"}), 400

    if hr_notes is not None:
        application.hr_notes = str(hr_notes).strip()

    if candidate_message is not None:
        application.candidate_message = str(candidate_message).strip()

    now = datetime.utcnow()
    application.updated_at = now

    if new_status is not None or (candidate_message is not None and str(candidate_message).strip()):
        history = ApplicationStatusHistory(
            application_id=application.id,
            status=application.status,
            previous_status=prev_status,
            changed_by_user_id=current_user_id,
            candidate_message=str(candidate_message).strip() if candidate_message is not None else None,
            entered_at=now,
        )
        db.session.add(history)

    db.session.commit()
    return jsonify({
        "message": "Application updated successfully",
        "application": {
            "id": application.id,
            "status": application.status.value if application.status else "APPLIED",
            "hr_notes": application.hr_notes or "",
            "candidate_message": application.candidate_message or "",
            "updated_at": application.updated_at.isoformat() if application.updated_at else None,
        },
    }), 200


@app.route("/api/hr/applications/<int:app_id>/resume", methods=["GET"])
@role_required(Role.ADMIN, Role.HR)
def hr_download_applicant_resume(app_id):
    current_user_id = int(get_jwt_identity())
    application, _applicant, _job, err = _get_hr_owned_application(app_id, current_user_id)
    if err:
        return err

    if not application.resume_path:
        return jsonify({"error": "No resume attached to this application"}), 404

    return send_from_directory(
        app.root_path,
        application.resume_path,
        as_attachment=False,
    )


CIN_REGEX = re.compile(r"^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$")
CIN_REQUIRED_TYPES = {"Private Limited", "Public Limited"}
ALLOWED_COMPANY_TYPES = {
    "Private Limited",
    "Public Limited",
    "LLP",
    "Partnership",
    "Proprietorship",
    "Other",
}


def _hash_reference_token(raw_token):
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


@app.route("/api/auth/register-hr", methods=["POST"])
@limiter.limit("5 per minute")
def register_hr():
    data = request.get_json(silent=True) or {}

    company_name = (data.get("company_name") or "").strip()
    company_type = (data.get("company_type") or "").strip()
    company_address = (data.get("company_address") or "").strip()
    cin_number = (data.get("cin_number") or "").strip().upper() or None
    hr_name = (data.get("hr_name") or "").strip()
    hr_email = (data.get("hr_email") or "").strip().lower()
    password = data.get("password") or ""

    if not all([company_name, company_type, company_address, hr_name, hr_email, password]):
        return jsonify({"error": "All required fields must be provided"}), 400

    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", hr_email):
        return jsonify({"error": "Invalid email address"}), 400

    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    if company_type not in ALLOWED_COMPANY_TYPES:
        return jsonify({"error": "Invalid company type"}), 400

    if company_type in CIN_REQUIRED_TYPES and not cin_number:
        return jsonify({"error": "CIN number is required for Private Limited and Public Limited companies"}), 400

    if cin_number and not CIN_REGEX.match(cin_number):
        return jsonify({"error": "Invalid CIN format (expected 21-character MCA CIN)"}), 400

    if User.query.filter_by(email=hr_email).first():
        return jsonify({"error": "Email is already registered"}), 409

    if cin_number and HRRegistration.query.filter_by(cin_number=cin_number).first():
        return jsonify({"error": "CIN number is already registered"}), 409

    raw_token = secrets.token_urlsafe(24)
    token_hash = _hash_reference_token(raw_token)
    base_username = hr_email.split("@")[0][:80]
    unique_username = f"{base_username}_{secrets.token_hex(3)}"

    try:
        user = User(
            username=unique_username,
            email=hr_email,
            password_hash=generate_password_hash(password),
            role=Role.HR,
            approval_status="PENDING",
        )
        db.session.add(user)
        db.session.flush()

        reg = HRRegistration(
            user_id=user.id,
            company_name=company_name,
            cin_number=cin_number,
            company_type=company_type,
            company_address=company_address,
            hr_name=hr_name,
            approval_status="PENDING",
            reference_token_hash=token_hash,
        )
        db.session.add(reg)
        db.session.commit()

        return jsonify({
            "message": "Your HR registration has been submitted successfully. Your account is pending Admin verification. You will be able to log in after approval.",
            "reference_token": raw_token,
            "approval_status": "PENDING",
        }), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Registration failed due to a conflict or server error"}), 409


@app.route("/api/auth/registration-status", methods=["GET"])
@limiter.limit("30 per minute")
def check_hr_registration_status():
    raw_token = (request.args.get("token") or "").strip()
    if not raw_token:
        return jsonify({"error": "Registration reference token is required"}), 400

    token_hash = _hash_reference_token(raw_token)
    reg = HRRegistration.query.filter_by(reference_token_hash=token_hash).first()
    if not reg:
        return jsonify({"error": "Invalid registration reference token"}), 404

    return jsonify({
        "approval_status": reg.approval_status,
        "rejection_reason": reg.rejection_reason if reg.approval_status == "REJECTED" else None,
        "submitted_at": reg.submitted_at.isoformat() if reg.submitted_at else None,
    }), 200


@app.route("/api/admin/hr-requests", methods=["GET"])
@role_required(Role.ADMIN)
def admin_list_hr_requests():
    status_filter = (request.args.get("status") or "").strip().upper()
    query = HRRegistration.query.order_by(HRRegistration.submitted_at.desc())
    if status_filter in {"PENDING", "APPROVED", "REJECTED"}:
        query = query.filter_by(approval_status=status_filter)

    requests_list = query.all()
    all_regs = HRRegistration.query.all()
    summary = {
        "total": len(all_regs),
        "pending": sum(1 for r in all_regs if r.approval_status == "PENDING"),
        "approved": sum(1 for r in all_regs if r.approval_status == "APPROVED"),
        "rejected": sum(1 for r in all_regs if r.approval_status == "REJECTED"),
    }

    return jsonify({
        "summary": summary,
        "requests": [r.to_dict() for r in requests_list],
    }), 200


@app.route("/api/admin/hr-requests/<int:request_id>", methods=["GET"])
@role_required(Role.ADMIN)
def admin_get_hr_request(request_id):
    reg = db.session.get(HRRegistration, request_id)
    if not reg:
        return jsonify({"error": "HR registration request not found"}), 404
    return jsonify({"request": reg.to_dict()}), 200


@app.route("/api/admin/hr-requests/<int:request_id>/approve", methods=["POST"])
@role_required(Role.ADMIN)
def admin_approve_hr_request(request_id):
    reg = db.session.get(HRRegistration, request_id)
    if not reg:
        return jsonify({"error": "HR registration request not found"}), 404

    if reg.approval_status != "PENDING":
        return jsonify({"error": f"Request has already been {reg.approval_status.lower()}"}), 409

    admin_id = int(get_jwt_identity())
    now = datetime.utcnow()
    try:
        reg.approval_status = "APPROVED"
        reg.reviewed_by = admin_id
        reg.reviewed_at = now
        if reg.user:
            reg.user.approval_status = "APPROVED"
        db.session.commit()
        return jsonify({
            "message": "HR registration approved successfully",
            "request": reg.to_dict(),
        }), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Failed to approve HR registration"}), 500


@app.route("/api/admin/hr-requests/<int:request_id>/reject", methods=["POST"])
@role_required(Role.ADMIN)
def admin_reject_hr_request(request_id):
    reg = db.session.get(HRRegistration, request_id)
    if not reg:
        return jsonify({"error": "HR registration request not found"}), 404

    if reg.approval_status != "PENDING":
        return jsonify({"error": f"Request has already been {reg.approval_status.lower()}"}), 409

    data = request.get_json(silent=True) or {}
    reason = (data.get("rejection_reason") or "").strip()
    if not reason:
        return jsonify({"error": "Rejection reason is required"}), 400

    admin_id = int(get_jwt_identity())
    now = datetime.utcnow()
    try:
        reg.approval_status = "REJECTED"
        reg.rejection_reason = reason
        reg.reviewed_by = admin_id
        reg.reviewed_at = now
        if reg.user:
            reg.user.approval_status = "REJECTED"
        db.session.commit()
        return jsonify({
            "message": "HR registration rejected",
            "request": reg.to_dict(),
        }), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Failed to reject HR registration"}), 500


# --------------------------------------------------
# Phase 1: HR Job Management APIs
# --------------------------------------------------

ALLOWED_EXPERIENCE_LEVELS = {"Fresher", "0-1 years", "1-3 years", "3-5 years", "5+ years"}
ALLOWED_EMPLOYMENT_TYPES = {"Full-time", "Part-time", "Internship", "Contract"}
ALLOWED_WORK_MODES = {"Onsite", "Remote", "Hybrid"}
ALLOWED_JOB_STATUSES = {"DRAFT", "PUBLISHED", "CLOSED", "ARCHIVED"}


def _validate_job_payload(data):
    required_fields = [
        "title",
        "company_name",
        "description",
        "required_skills",
        "experience_level",
        "employment_type",
        "work_mode",
        "location",
        "vacancies",
        "application_deadline",
    ]
    for field in required_fields:
        val = data.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            return None, f"{field.replace('_', ' ').title()} is required"

    experience_level = data["experience_level"].strip()
    if experience_level not in ALLOWED_EXPERIENCE_LEVELS:
        return None, "Invalid experience level"

    employment_type = data["employment_type"].strip()
    if employment_type not in ALLOWED_EMPLOYMENT_TYPES:
        return None, "Invalid employment type"

    work_mode = data["work_mode"].strip()
    if work_mode not in ALLOWED_WORK_MODES:
        return None, "Invalid work mode"

    try:
        vacancies = int(data["vacancies"])
        if vacancies < 1:
            return None, "Number of vacancies must be at least 1"
    except (TypeError, ValueError):
        return None, "Number of vacancies must be a valid integer"

    try:
        deadline = date.fromisoformat(str(data["application_deadline"]).strip())
    except ValueError:
        return None, "Invalid application_deadline (expected YYYY-MM-DD)"

    min_salary = data.get("min_salary")
    max_salary = data.get("max_salary")
    if min_salary not in (None, ""):
        try:
            min_salary = int(min_salary)
        except (TypeError, ValueError):
            return None, "Minimum salary must be an integer"
    else:
        min_salary = None

    if max_salary not in (None, ""):
        try:
            max_salary = int(max_salary)
        except (TypeError, ValueError):
            return None, "Maximum salary must be an integer"
    else:
        max_salary = None

    if min_salary is not None and max_salary is not None and min_salary > max_salary:
        return None, "Minimum salary cannot exceed maximum salary"

    status = (data.get("status") or "DRAFT").strip().upper()
    if status not in {"DRAFT", "PUBLISHED"}:
        status = "DRAFT"

    return {
        "title": data["title"].strip(),
        "company_name": data["company_name"].strip(),
        "description": data["description"].strip(),
        "required_skills": data["required_skills"].strip(),
        "experience_level": experience_level,
        "employment_type": employment_type,
        "work_mode": work_mode,
        "location": data["location"].strip(),
        "vacancies": vacancies,
        "min_salary": min_salary,
        "max_salary": max_salary,
        "qualification": (data.get("qualification") or "").strip() or None,
        "responsibilities": (data.get("responsibilities") or "").strip() or None,
        "benefits": (data.get("benefits") or "").strip() or None,
        "application_deadline": deadline,
        "status": status,
    }, None


def _get_owned_job(job_id):
    job = db.session.get(Job, job_id)
    if not job:
        return None, (jsonify({"error": "Job not found"}), 404)
    current_user_id = int(get_jwt_identity())
    current_user = db.session.get(User, current_user_id)
    if current_user.role != Role.ADMIN and job.hr_user_id != current_user_id:
        return None, (jsonify({"error": "Forbidden: you can only manage your own jobs"}), 403)
    return job, None


JOB_MATCH_RELEVANT_FIELDS = (
    "title",
    "description",
    "required_skills",
    "experience_level",
    "qualification",
    "responsibilities",
    "employment_type",
    "work_mode",
    "location",
    "application_deadline",
)


def _enqueue_job_matching(job_id):
    try:
        from tasks import match_job_for_eligible_candidates_task
        if app.config.get("TESTING") and not hasattr(match_job_for_eligible_candidates_task.delay, "assert_called"):
            return
        match_job_for_eligible_candidates_task.delay(job_id)
    except Exception:
        logger.warning("Failed to enqueue candidate matching for job_id=%s", job_id)


@app.route("/api/hr/jobs", methods=["POST"])
@role_required(Role.ADMIN, Role.HR)
def create_hr_job():
    data = request.get_json(silent=True) or {}
    parsed, err = _validate_job_payload(data)
    if err:
        return jsonify({"error": err}), 400

    current_user_id = int(get_jwt_identity())
    now = datetime.utcnow()
    try:
        job = Job(
            hr_user_id=current_user_id,
            published_at=now if parsed["status"] == "PUBLISHED" else None,
            **parsed,
        )
        db.session.add(job)
        db.session.commit()
        if job.status == "PUBLISHED" and job.application_deadline >= date.today():
            _enqueue_job_matching(job.id)
        return jsonify({"message": "Job created successfully", "job": job.to_dict()}), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Failed to create job"}), 500


@app.route("/api/hr/jobs", methods=["GET"])
@role_required(Role.ADMIN, Role.HR)
def list_hr_jobs():
    current_user_id = int(get_jwt_identity())
    current_user = db.session.get(User, current_user_id)
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(100, max(1, request.args.get("per_page", 10, type=int)))
    status_filter = (request.args.get("status") or "").strip().upper()

    query = Job.query
    if current_user.role != Role.ADMIN:
        query = query.filter_by(hr_user_id=current_user_id)
    if status_filter in ALLOWED_JOB_STATUSES:
        query = query.filter_by(status=status_filter)

    pagination = query.order_by(Job.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        "jobs": [j.to_dict() for j in pagination.items],
        "pagination": {
            "page": pagination.page,
            "per_page": pagination.per_page,
            "total": pagination.total,
            "total_pages": pagination.pages,
        },
    }), 200


@app.route("/api/hr/jobs/<int:job_id>", methods=["GET"])
@role_required(Role.ADMIN, Role.HR)
def get_hr_job(job_id):
    job, err_resp = _get_owned_job(job_id)
    if err_resp:
        return err_resp
    return jsonify({"job": job.to_dict()}), 200


@app.route("/api/hr/jobs/<int:job_id>", methods=["PUT"])
@role_required(Role.ADMIN, Role.HR)
def update_hr_job(job_id):
    job, err_resp = _get_owned_job(job_id)
    if err_resp:
        return err_resp

    data = request.get_json(silent=True) or {}
    parsed, err = _validate_job_payload(data)
    if err:
        return jsonify({"error": err}), 400

    before = {field: getattr(job, field) for field in JOB_MATCH_RELEVANT_FIELDS}
    try:
        for key, value in parsed.items():
            if key != "status":
                setattr(job, key, value)
        db.session.commit()
        changed = any(getattr(job, field) != before[field] for field in JOB_MATCH_RELEVANT_FIELDS)
        if changed and job.status == "PUBLISHED" and job.application_deadline >= date.today():
            _enqueue_job_matching(job.id)
        return jsonify({"message": "Job updated successfully", "job": job.to_dict()}), 200
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Failed to update job"}), 500


@app.route("/api/hr/jobs/<int:job_id>/publish", methods=["POST"])
@role_required(Role.ADMIN, Role.HR)
def publish_hr_job(job_id):
    job, err_resp = _get_owned_job(job_id)
    if err_resp:
        return err_resp
    was_published = job.status == "PUBLISHED"
    job.status = "PUBLISHED"
    job.published_at = job.published_at or datetime.utcnow()
    db.session.commit()
    if not was_published and job.application_deadline >= date.today():
        _enqueue_job_matching(job.id)
    return jsonify({"message": "Job published", "job": job.to_dict()}), 200


@app.route("/api/hr/jobs/<int:job_id>/close", methods=["POST"])
@role_required(Role.ADMIN, Role.HR)
def close_hr_job(job_id):
    job, err_resp = _get_owned_job(job_id)
    if err_resp:
        return err_resp
    job.status = "CLOSED"
    db.session.commit()
    return jsonify({"message": "Job closed", "job": job.to_dict()}), 200


@app.route("/api/hr/jobs/<int:job_id>/archive", methods=["POST"])
@role_required(Role.ADMIN, Role.HR)
def archive_hr_job(job_id):
    job, err_resp = _get_owned_job(job_id)
    if err_resp:
        return err_resp
    job.status = "ARCHIVED"
    db.session.commit()
    return jsonify({"message": "Job archived", "job": job.to_dict()}), 200


# --------------------------------------------------
# Phase 2: User Job Openings & Apply Now APIs
# --------------------------------------------------

def _public_job_dict(job):
    data = job.to_dict()
    data.pop("hr_user_id", None)
    return data


@app.route("/api/jobs", methods=["GET"])
@role_required(Role.ADMIN, Role.USER)
def list_public_jobs():
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(100, max(1, request.args.get("per_page", 10, type=int)))
    q = (request.args.get("q") or "").strip()
    location = (request.args.get("location") or "").strip()
    experience_level = (request.args.get("experience_level") or "").strip()
    employment_type = (request.args.get("employment_type") or "").strip()
    work_mode = (request.args.get("work_mode") or "").strip()

    today = date.today()
    query = Job.query.filter(
        Job.status == "PUBLISHED",
        Job.application_deadline >= today,
    )

    if q:
        like_q = f"%{q}%"
        query = query.filter(
            (Job.title.ilike(like_q))
            | (Job.company_name.ilike(like_q))
            | (Job.required_skills.ilike(like_q))
        )
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    if experience_level:
        query = query.filter(Job.experience_level == experience_level)
    if employment_type:
        query = query.filter(Job.employment_type == employment_type)
    if work_mode:
        query = query.filter(Job.work_mode == work_mode)

    pagination = query.order_by(Job.published_at.desc(), Job.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify({
        "jobs": [_public_job_dict(j) for j in pagination.items],
        "pagination": {
            "page": pagination.page,
            "per_page": pagination.per_page,
            "total": pagination.total,
            "total_pages": pagination.pages,
        },
    }), 200


@app.route("/api/jobs/<int:job_id>", methods=["GET"])
@role_required(Role.ADMIN, Role.USER)
def get_public_job(job_id):
    today = date.today()
    job = Job.query.filter(
        Job.id == job_id,
        Job.status == "PUBLISHED",
        Job.application_deadline >= today,
    ).first()
    if not job:
        return jsonify({"error": "Job opening not found or no longer active"}), 404

    current_user_id = int(get_jwt_identity())
    already_applied = (
        JobApplication.query.filter_by(user_id=current_user_id, job_id=job.id).first()
        is not None
    )
    data = _public_job_dict(job)
    data["already_applied"] = already_applied
    return jsonify({"job": data}), 200

@app.route("/api/user/resume", methods=["GET"])
@role_required(Role.USER, Role.ADMIN)
def get_user_resume_summary():
    current_user_id = int(get_jwt_identity())
    user = db.session.get(User, current_user_id)

    resume_path = user.resume_path if user else None

    return jsonify({
        "profile": {
            "username": user.username if user else "",
            "email": user.email if user else "",
        },
        "resume": {
            "has_resume": bool(resume_path),
            "resume_path": resume_path,
            "resume_filename": (
                os.path.basename(resume_path) if resume_path else None
            ),
        },
    }), 200

@app.route("/api/user/resume", methods=["POST"])
@role_required(Role.USER, Role.ADMIN)
def upload_user_resume_for_apply():
    if "file" not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files["file"]
    if not file or file.filename == "":
        return jsonify({"error": "No selected file"}), 400
    safe_name = secure_filename(file.filename)
    if not safe_name.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are allowed"}), 400

    file_signature = file.stream.read(4)
    file.stream.seek(0)
    if file_signature != b"%PDF":
        return jsonify({"error": "Invalid PDF file"}), 400

    current_user_id = int(get_jwt_identity())
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    unique_name = f"u{current_user_id}_{uuid.uuid4().hex}_{safe_name}"
    full_path = os.path.join(app.config["UPLOAD_FOLDER"], unique_name)
    file.save(full_path)
    rel_path = os.path.join("uploads", unique_name).replace("\\", "/")

    user = db.session.get(User, current_user_id)
    if not user:
        os.remove(full_path)
        return jsonify({"error": "User not found"}), 404

    try:
        user.resume_path = rel_path
        db.session.commit()
    except Exception:
        db.session.rollback()
        if os.path.exists(full_path):
            os.remove(full_path)
        return jsonify({"error": "Failed to save resume"}), 500
    return jsonify({
        "message": "Resume uploaded successfully",
        "resume_path": rel_path,
        "resume_filename": unique_name,
    }), 201


@app.route("/api/jobs/<int:job_id>/apply", methods=["POST"])
@role_required(Role.USER)
def apply_to_job(job_id):
    today = date.today()
    job = db.session.get(Job, job_id)
    if not job:
        return jsonify({"error": "Job not found"}), 404

    if job.status != "PUBLISHED" or job.application_deadline < today:
        return jsonify({"error": "This job opening is closed or expired"}), 400

    current_user_id = int(get_jwt_identity())
    existing = JobApplication.query.filter_by(
        user_id=current_user_id,
        job_id=job.id,
    ).first()
    if existing:
        return jsonify({"error": "You have already applied to this job"}), 409

    data = request.get_json(silent=True) or {}
    requested_resume = data.get("resume_path")
    resume_path = None
    resume_skills = None

    if requested_resume:
        requested_resume = str(requested_resume).strip()
        # 1. Check if this resume is already owned by current_user_id on an existing application
        owned_app = JobApplication.query.filter_by(
            user_id=current_user_id,
            resume_path=requested_resume,
        ).first()
        if owned_app:
            resume_path = owned_app.resume_path
            resume_skills = owned_app.resume_skills
        else:
            # 2. Otherwise, it must be a newly uploaded resume scoped to current_user_id
            expected_prefix = f"uploads/u{current_user_id}_"
            safe_rel = os.path.normpath(requested_resume).replace("\\", "/")
            if not safe_rel.startswith(expected_prefix) or "/" in safe_rel[len("uploads/"):]:
                return jsonify({"error": "Unauthorized or invalid resume reference"}), 403
            candidate_file = os.path.join(app.config["UPLOAD_FOLDER"], os.path.basename(safe_rel))
            if not os.path.isfile(candidate_file):
                return jsonify({"error": "Resume file not found"}), 400
            resume_path = safe_rel
    else:
        latest_with_resume = (
            JobApplication.query.filter(
                JobApplication.user_id == current_user_id,
                JobApplication.resume_path.isnot(None),
            )
            .order_by(JobApplication.id.desc())
            .first()
        )
        if latest_with_resume:
            resume_path = latest_with_resume.resume_path
            resume_skills = latest_with_resume.resume_skills

    try:
        application = JobApplication(
            company=job.company_name,
            role=job.title,
            status=ApplicationStatus.APPLIED,
            applied_date=today,
            notes=f"Applied via JobTrack Job Openings (Job #{job.id})",
            user_id=current_user_id,
            job_id=job.id,
            resume_path=resume_path,
            resume_skills=resume_skills,
        )
        db.session.add(application)
        db.session.commit()
        return jsonify({
            "message": "Application submitted successfully",
            "application": application.to_dict(),
        }), 201
    except Exception:
        db.session.rollback()
        return jsonify({"error": "Unable to submit application"}), 409


@app.route("/api/my-applications", methods=["GET"])
@role_required(Role.USER, Role.ADMIN)
def list_my_job_applications():
    current_user_id = int(get_jwt_identity())
    rows = (
        db.session.query(JobApplication, Job)
        .outerjoin(Job, JobApplication.job_id == Job.id)
        .filter(
            JobApplication.user_id == current_user_id,
            JobApplication.job_id.isnot(None),
        )
        .order_by(JobApplication.id.desc())
        .all()
    )
    return jsonify({
        "applications": [
            {
                "id": a.id,
                "job_id": a.job_id,
                "job_title": j.title if j else a.role,
                "company": j.company_name if j else a.company,
                "applied_date": a.applied_date.isoformat() if a.applied_date else None,
                "status": a.status.value if a.status else "APPLIED",
                "candidate_message": a.candidate_message or "",
                "updated_at": a.updated_at.isoformat() if a.updated_at else (a.applied_date.isoformat() if a.applied_date else None),
                "resume_filename": os.path.basename(a.resume_path) if a.resume_path else None,
            }
            for a, j in rows
        ]
    }), 200


@app.route("/api/my-applications/<int:app_id>", methods=["GET"])
@role_required(Role.USER, Role.ADMIN)
def get_my_job_application_detail(app_id):
    current_user_id = int(get_jwt_identity())
    row = (
        db.session.query(JobApplication, Job)
        .outerjoin(Job, JobApplication.job_id == Job.id)
        .filter(
            JobApplication.id == app_id,
            JobApplication.user_id == current_user_id,
            JobApplication.job_id.isnot(None),
        )
        .first()
    )
    if not row:
        return jsonify({"error": "Application not found"}), 404

    a, j = row
    history_rows = (
        ApplicationStatusHistory.query.filter_by(application_id=a.id)
        .order_by(ApplicationStatusHistory.entered_at.asc(), ApplicationStatusHistory.id.asc())
        .all()
    )
    return jsonify({
        "application": {
            "id": a.id,
            "job_id": a.job_id,
            "job_title": j.title if j else a.role,
            "company": j.company_name if j else a.company,
            "description": j.description if j else "",
            "required_skills": j.required_skills if j else "",
            "location": j.location if j else "",
            "work_mode": j.work_mode if j else "",
            "employment_type": j.employment_type if j else "",
            "resume_filename": os.path.basename(a.resume_path) if a.resume_path else None,
            "applied_date": a.applied_date.isoformat() if a.applied_date else None,
            "status": a.status.value if a.status else "APPLIED",
            "candidate_message": a.candidate_message or "",
            "updated_at": a.updated_at.isoformat() if a.updated_at else None,
            "timeline": [
                {
                    "id": h.id,
                    "previous_status": h.previous_status,
                    "status": h.status.value if h.status else None,
                    "candidate_message": h.candidate_message or "",
                    "updated_at": h.entered_at.isoformat() if h.entered_at else None,
                }
                for h in history_rows
            ],
        }
    }), 200

@app.route("/api/auth/logout", methods=["POST"])
@jwt_required()
def logout():
    try:
        current_user_id = str(get_jwt_identity())
        access_jti = get_jwt()["jti"]

        data = request.get_json(silent=True) or {}
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid request body"}), 400

        refresh_token = data.get("refresh_token")
        refresh_jti = None

        # Validate the optional refresh token before changing the blocklist.
        if refresh_token:
            try:
                refresh_payload = decode_token(refresh_token)
            except Exception:
                return jsonify({"error": "Invalid refresh token"}), 400

            if (
                refresh_payload.get("type") != "refresh"
                or refresh_payload.get("sub") != current_user_id
            ):
                return jsonify({"error": "Invalid refresh token"}), 400

            refresh_jti = refresh_payload.get("jti")
            if not refresh_jti:
                return jsonify({"error": "Invalid refresh token"}), 400

        # Revoke both tokens in one database transaction.
        token_ids = [access_jti]
        if refresh_jti:
            token_ids.append(refresh_jti)

        existing = {
            row.jti
            for row in TokenBlocklist.query.filter(
                TokenBlocklist.jti.in_(token_ids)
            ).all()
        }

        for token_id in token_ids:
            if token_id not in existing:
                db.session.add(TokenBlocklist(jti=token_id))

        db.session.commit()

        return jsonify({
            "message": "Logout successful. Access and refresh tokens revoked."
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Error during logout")
        return jsonify({"error": "Logout failed"}), 500


# User Settings APIs - Day 33
# --------------------------------------------------

@app.route("/api/settings", methods=["GET"])
@jwt_required()
def get_user_settings():
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)

        if not user:
            return jsonify({"error": "User not found"}), 404

        return jsonify({
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "timezone": user.timezone,
                "preferred_location": user.preferred_location,
                "slack_webhook_configured": bool(
                    user.slack_webhook_encrypted
                )
            }
        }), 200

    except Exception:
        logger.exception("Failed to retrieve user settings")
        return jsonify({"error": "Failed to retrieve settings"}), 500


@app.route("/api/settings/profile", methods=["PUT"])
@jwt_required()
def update_user_profile():
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)

        if not user:
            return jsonify({"error": "User not found"}), 404

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Valid JSON body is required"}), 400

        username = data.get("username")
        email = data.get("email")
        timezone_name = data.get("timezone")
        preferred_location = data.get("preferred_location")

        # Validate username
        if not isinstance(username, str) or not username.strip():
            return jsonify({"error": "Username is required"}), 400

        username = username.strip()

        if len(username) > 100:
            return jsonify({"error": "Username must not exceed 100 characters"}), 400

        # Validate email
        if not isinstance(email, str) or not email.strip():
            return jsonify({"error": "Email is required"}), 400

        email = email.strip().lower()

        if len(email) > 150 or not re.fullmatch(
            r"[^@\s]+@[^@\s]+\.[^@\s]+", email
        ):
            return jsonify({"error": "Enter a valid email address"}), 400

        # Check duplicate username
        existing_username = User.query.filter(
            User.username == username,
            User.id != user_id
        ).first()

        if existing_username:
            return jsonify({"error": "Username is already taken"}), 409

        # Check duplicate email
        existing_email = User.query.filter(
            User.email == email,
            User.id != user_id
        ).first()

        if existing_email:
            return jsonify({"error": "Email is already registered"}), 409

        # Validate IANA timezone
        if not isinstance(timezone_name, str) or not timezone_name.strip():
            return jsonify({"error": "Timezone is required"}), 400

        timezone_name = timezone_name.strip()

        try:
            ZoneInfo(timezone_name)
        except (ZoneInfoNotFoundError, ValueError):
            return jsonify({"error": "Invalid timezone"}), 400

        has_preferred_location = "preferred_location" in data
        if has_preferred_location and preferred_location is not None:
            if not isinstance(preferred_location, str):
                return jsonify({
                    "error": "Preferred location must be text"
                }), 400

            preferred_location = preferred_location.strip() or None

            if preferred_location and len(preferred_location) > 120:
                return jsonify({
                    "error": "Preferred location must not exceed 120 characters"
                }), 400


        # Update profile
        previous_preferred_location = user.preferred_location

        user.username = username
        user.email = email
        user.timezone = timezone_name
        if has_preferred_location:
            user.preferred_location = preferred_location

        db.session.commit()

        # Refresh AI recommendations when preferred location changes
        if previous_preferred_location != user.preferred_location:
            try:
                from tasks import compute_user_matches_task

                latest_analysis = UserResumeAnalysis.query.filter_by(
                    user_id=user_id,
                    status="COMPLETED"
                ).order_by(
                    UserResumeAnalysis.analyzed_at.desc()
                ).first()

                if latest_analysis:
                    compute_user_matches_task.delay(
                        user_id,
                        latest_analysis.id
                    )
                    logger.info(
                        "Recommendation refresh queued for user %s",
                        user_id
                    )

            except Exception:
                logger.exception(
                    "Failed to queue recommendation refresh for user %s",
                    user_id
                )

        return jsonify({
            "message": "Profile updated successfully",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "timezone": user.timezone,
                "preferred_location": user.preferred_location,
                "slack_webhook_configured": bool(
                    user.slack_webhook_encrypted
                )
            }
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Failed to update user profile")

        return jsonify({
            "error": "Profile update failed"
        }), 500



@app.route("/api/settings/password", methods=["POST"])
@limiter.limit("5 per minute")
@jwt_required()
def change_user_password():
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)

        if not user:
            return jsonify({"error": "User not found"}), 404

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Valid JSON body is required"}), 400

        current_password = data.get("current_password")
        new_password = data.get("new_password")

        if not isinstance(current_password, str) or not current_password:
            return jsonify({"error": "Current password is required"}), 400

        if not isinstance(new_password, str) or not new_password:
            return jsonify({"error": "New password is required"}), 400

        if not user.password_hash or not check_password_hash(
            user.password_hash, current_password
        ):
            return jsonify({"error": "Current password is incorrect"}), 401

        if len(new_password) < 8:
            return jsonify({
                "error": "New password must be at least 8 characters"
            }), 400

        if current_password == new_password:
            return jsonify({
                "error": "New password must be different from current password"
            }), 400

        user.password_hash = generate_password_hash(new_password)
        current_jti = get_jwt().get("jti")
        if current_jti and not TokenBlocklist.query.filter_by(jti=current_jti).first():
            db.session.add(TokenBlocklist(jti=current_jti))
        db.session.commit()

        return jsonify({
            "message": "Password changed successfully"
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Failed to change user password")
        return jsonify({"error": "Password change failed"}), 500



@app.route("/api/settings/slack-webhook", methods=["PUT"])
@jwt_required()
def save_slack_webhook():
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)

        if not user:
            return jsonify({"error": "User not found"}), 404

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Valid JSON body is required"}), 400

        webhook_url = data.get("webhook_url")

        if not isinstance(webhook_url, str) or not webhook_url.strip():
            return jsonify({"error": "Webhook URL is required"}), 400

        webhook_url = webhook_url.strip()

        if len(webhook_url) > 1000:
            return jsonify({"error": "Webhook URL is too long"}), 400

        parsed_url = urlparse(webhook_url)

        path_parts = parsed_url.path.strip("/").split("/")

        if (
            parsed_url.scheme != "https"
            or parsed_url.hostname != "hooks.slack.com"
            or parsed_url.username is not None
            or parsed_url.password is not None
            or parsed_url.port is not None
            or len(path_parts) != 4
            or path_parts[0] != "services"
            or not all(path_parts)
            or parsed_url.query
            or parsed_url.fragment
        ):
            return jsonify({
                "error": "Please provide a valid Slack incoming webhook URL"
            }), 400

        user.slack_webhook_encrypted = encrypt_webhook_url(webhook_url)

        db.session.commit()

        return jsonify({
            "message": "Slack webhook saved successfully",
            "slack_webhook_configured": True
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Failed to save Slack webhook")
        return jsonify({"error": "Failed to save Slack webhook"}), 500


@app.route("/api/settings/slack-webhook", methods=["DELETE"])
@jwt_required()
def delete_slack_webhook():
    try:
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)

        if not user:
            return jsonify({"error": "User not found"}), 404

        user.slack_webhook_encrypted = None
        db.session.commit()

        return jsonify({
            "message": "Slack webhook deleted successfully",
            "slack_webhook_configured": False
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Failed to delete Slack webhook")
        return jsonify({"error": "Failed to delete Slack webhook"}), 500

class ApplicationQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=10, ge=1, le=100)
    status: str | None = None

class ApplicationPath(BaseModel):
    application_id: int = Field(gt=0)
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=10, ge=1, le=100)
    status: str | None = None

class NotificationPath(BaseModel):
    notification_id: int = Field(gt=0)


class ApplicationCreate(BaseModel):
    company: str
    role: str
    status: str = "APPLIED"
    applied_date: date | None = None
    notes: str | None = None

class ApplicationUpdate(BaseModel):
    company: str | None = None
    role: str | None = None
    status: str | None = None
    applied_date: date | None = None
    notes: str | None = None
# --------------------------------------------------
# Authentication Request Schemas
# --------------------------------------------------

class RegisterRequest(BaseModel):
    username: str = Field(min_length=1)
    email: str = Field(min_length=1)
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: str = Field(min_length=1)
    password: str = Field(min_length=1)


class LogoutRequest(BaseModel):
    refresh_token: str | None = None


class UserPath(BaseModel):
    user_id: int = Field(gt=0)
# --------------------------------------------------
# Create User API
# --------------------------------------------------

@app.route("/users", methods=["POST"])
@jwt_required()
def create_user():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON object is required"
        }), 400

    username = data.get("username")
    email = data.get("email")

    if not isinstance(username, str) or not username.strip():
        return jsonify({
            "error": "Username is required"
        }), 400

    if not isinstance(email, str) or not email.strip():
        return jsonify({
            "error": "Email is required"
        }), 400

    username = username.strip()
    email = email.strip()

    existing_user = User.query.filter(
        (User.username == username) |
        (User.email == email)
    ).first()

    if existing_user:
        return jsonify({
            "error": "Username or email already exists"
        }), 409

    try:
        user = User(
            username=username,
            email=email
        )

        db.session.add(user)
        db.session.commit()

        logger.info("User created successfully: ID %s", user.id)

        return jsonify({
            "message": "User created successfully",
            "user": user.to_dict()
        }), 201

    except Exception:
        db.session.rollback()
        logger.exception("Error creating user")

        return jsonify({
            "error": "Failed to create user"
        }), 500


# --------------------------------------------------
# Get All Users API
# --------------------------------------------------

@app.route("/users", methods=["GET"])
@admin_required
def get_users():

    users = User.query.order_by(User.id).all()

    logger.info("Retrieved %s users", len(users))

    return jsonify([
        user.to_dict() for user in users
    ]), 200


# --------------------------------------------------
# Admin Delete User API
# --------------------------------------------------

@app.route("/admin/users/<int:user_id>", methods=["DELETE"])
@app.route("/api/admin/users/<int:user_id>", methods=["DELETE"])
@admin_required
def admin_delete_user(user_id):

    try:
        # Get logged-in admin
        admin_id = int(get_jwt_identity())
        admin = db.session.get(User, admin_id)

        # Prevent admin from deleting own account
        if admin_id == user_id:
            return jsonify({
                "error": "You cannot delete your own account"
            }), 400

        # Find target user
        target_user = db.session.get(User, user_id)

        if target_user is None:
            return jsonify({
                "error": "User not found"
            }), 404

        # Prevent deletion of the last admin
        if target_user.role == Role.ADMIN:
            admin_count = User.query.filter_by(
                role=Role.ADMIN
            ).count()

            if admin_count <= 1:
                return jsonify({
                    "error": "Cannot delete the last admin"
                }), 400

        # Find target user's applications
        applications = JobApplication.query.filter_by(
            user_id=user_id
        ).all()

        application_ids = [
            application.id for application in applications
        ]

        # Delete related interviews and status history
        if application_ids:

            Interview.query.filter(
                Interview.application_id.in_(application_ids)
            ).delete(synchronize_session=False)

            ApplicationStatusHistory.query.filter(
                ApplicationStatusHistory.application_id.in_(
                    application_ids
                )
            ).delete(synchronize_session=False)

        # Delete applications
        for application in applications:
            db.session.delete(application)

        # Record audit log before deleting user
        record_audit(
            actor=admin,
            action="DELETE_USER",
            target=target_user,
            details={
                "deleted_applications": len(applications),
                "reason": (request.get_json(silent=True) or {}).get("reason", "")
            }
        )

        # Delete user
        db.session.delete(target_user)

        db.session.commit()

        return jsonify({
            "message": "User deleted successfully",
            "deleted_user_id": user_id,
            "deleted_applications": len(applications)
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Admin user deletion failed")

        return jsonify({
            "error": "Failed to delete user"
        }), 500


# --------------------------------------------------
# Admin Impersonate User API
# --------------------------------------------------
@app.route(
    "/api/admin/users/<int:user_id>/impersonate",
    methods=["POST"]
)
@app.route(
    "/admin/users/<int:user_id>/impersonate",
    methods=["POST"]
)
@admin_required
def admin_impersonate_user(user_id):

    try:
        # Get logged-in admin
        admin_id = int(get_jwt_identity())
        admin = db.session.get(User, admin_id)

        # Find target user
        target_user = db.session.get(User, user_id)

        if target_user is None:
            return jsonify({
                "error": "User not found"
            }), 404

        # Prevent impersonating another admin
        if target_user.role == Role.ADMIN:
            return jsonify({
                "error": "Cannot impersonate another admin"
            }), 403

        # Create access token for target user
        impersonation_token = create_access_token(
            identity=str(target_user.id),
            additional_claims={
                "is_impersonation": True,
                "impersonated_by": admin.id
            }
        )

        # Record audit log
        record_audit(
            actor=admin,
            action="IMPERSONATE_USER",
            target=target_user,
            details={
                "impersonation": True
            }
        )

        db.session.commit()

        return jsonify({
            "message": "User impersonation started",
            "access_token": impersonation_token,
            "user": target_user.to_dict(),
            "is_impersonation": True
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Admin impersonation failed")

        return jsonify({
            "error": "Failed to impersonate user"
        }), 500

# --------------------------------------------------
# Get All Applications API (Paginated + Filterable)
# --------------------------------------------------

@app.get(
    "/applications",
    summary="Get all applications",
    description="Get paginated and filterable applications for the logged-in user",
    security=security
)
@jwt_required()
def get_applications(query: ApplicationQuery):

    try:
        current_user_id = int(get_jwt_identity())

        # Pagination parameters
        page = request.args.get("page", 1, type=int)
        per_page = request.args.get("per_page", 10, type=int)

        if page < 1 or per_page < 1 or per_page > 100:
            return jsonify({
                "error": "Invalid pagination parameters",
                "details": {
                    "page": "Must be at least 1",
                    "per_page": "Must be between 1 and 100"
                },
                "status_code": 400
            }), 400

        # Base query: only current user's applications
        query = JobApplication.query.filter_by(
            user_id=current_user_id
        )

        # Optional status filter
        status_filter = request.args.get("status")

        if status_filter:
            try:
                status_enum = ApplicationStatus(status_filter.upper())
            except ValueError:
                return jsonify({
                    "error": "Invalid application status",
                    "valid_statuses": [
                        status.value for status in ApplicationStatus
                    ],
                    "status_code": 400
                }), 400

            query = query.filter(
                JobApplication.status == status_enum
            )

        # Apply pagination
        pagination = query.order_by(
            JobApplication.id
        ).paginate(
            page=page,
            per_page=per_page,
            error_out=False
        )

        response = jsonify({
            "applications": [
                application.to_dict()
                for application in pagination.items
            ],
            "pagination": {
                "page": pagination.page,
                "per_page": pagination.per_page,
                "total": pagination.total,
                "total_pages": pagination.pages,
                "has_next": pagination.has_next,
                "has_prev": pagination.has_prev
            }
        })

        # Pagination headers
        response.headers["X-Total-Count"] = str(pagination.total)
        response.headers["X-Page"] = str(pagination.page)
        response.headers["X-Per-Page"] = str(pagination.per_page)
        response.headers["X-Total-Pages"] = str(pagination.pages)

        return response, 200

    except Exception:
        logger.exception("Error retrieving applications")

        return jsonify({
            "error": "Internal server error",
            "details": {},
            "status_code": 500
        }), 500

# --------------------------------------------------
# CSV Import API
# --------------------------------------------------

@app.route("/applications/import", methods=["POST"])
@jwt_required()
def import_applications():

    current_user_id = int(get_jwt_identity())

    uploaded_file = request.files.get("file")

    if not uploaded_file:
        return jsonify({
            "error": "Please upload a CSV file using the 'file' field"
        }), 400

    if not uploaded_file.filename.lower().endswith(".csv"):
        return jsonify({
            "error": "Only CSV files are allowed"
        }), 400

    try:
        csv_content = uploaded_file.read().decode("utf-8-sig")
        csv_file = io.StringIO(csv_content)

        reader = csv.DictReader(csv_file)

        required_headers = {
            "id",
            "company",
            "role",
            "status",
            "applied_date",
            "notes"
        }

        actual_headers = set(reader.fieldnames or [])
        missing_headers = required_headers - actual_headers

        if missing_headers:
            return jsonify({
                "error": "Invalid CSV headers",
                "missing_headers": sorted(missing_headers)
            }), 400

        created_count = 0
        updated_count = 0
        errors = []

        for row_number, row in enumerate(reader, start=2):

            try:
                with db.session.begin_nested():

                    application_id = (row.get("id") or "").strip()

                    if application_id:
                        if not application_id.isdigit():
                            raise ValueError("Invalid application ID")

                        application = JobApplication.query.filter_by(
                            id=int(application_id),
                            user_id=current_user_id
                        ).first()

                        if not application:
                            raise ValueError(
                                "Application not found or access denied"
                            )

                    else:
                        application = None

                    data = {
                        "company": (row.get("company") or "").strip(),
                        "role": (row.get("role") or "").strip(),
                        "status": (
                            (row.get("status") or "APPLIED").strip().upper()
                        ),
                        "applied_date": (
                            row.get("applied_date") or ""
                        ).strip() or date.today().isoformat(),
                        "notes": (row.get("notes") or "").strip() or None
                    }

                    if not data["role"]:
                        raise ValueError("Role cannot be empty")

                    parsed = ApplicationSchema().load(data)


                    if application:
                        application.company = parsed["company"]
                        application.role = parsed["role"]

                        # Track status changes
                        new_status = ApplicationStatus(
                            parsed["status"]
                        )
                        old_status = application.status

                        if new_status != old_status:
                            current_history = (
                                ApplicationStatusHistory.query
                                .filter_by(
                                    application_id=application.id,
                                    exited_at=None
                                )
                                .order_by(
                                    ApplicationStatusHistory.entered_at.desc()
                                )
                                .first()
                            )

                            if current_history:
                                current_history.exited_at = datetime.utcnow()

                            new_history = ApplicationStatusHistory(
                                application_id=application.id,
                                status=new_status,
                                entered_at=datetime.utcnow(),
                                exited_at=None
                            )

                            db.session.add(new_history)

                        application.status = new_status
                        application.applied_date = parsed["applied_date"]
                        application.notes = parsed["notes"]

                        updated_count += 1

                    else:
                        application = JobApplication(
                            company=parsed["company"],
                            role=parsed["role"],
                            status=ApplicationStatus(parsed["status"]),
                            applied_date=parsed["applied_date"],
                            notes=parsed["notes"],
                            user_id=current_user_id
                        )

                        db.session.add(application)
                        db.session.flush()

                        # Create initial status history
                        new_history = ApplicationStatusHistory(
                            application_id=application.id,
                            status=application.status,
                            entered_at=datetime.utcnow(),
                            exited_at=None
                        )

                        db.session.add(new_history)

                        created_count += 1


            except Exception as row_error:
                errors.append({
                    "row": row_number,
                    "id": row.get("id", ""),
                    "company": row.get("company", ""),
                    "error": str(row_error)
                })

        db.session.commit()

        if errors:
            error_output = io.StringIO()
            error_writer = csv.writer(error_output)

            error_writer.writerow([
                "row",
                "id",
                "company",
                "error"
            ])

            for error in errors:
                error_writer.writerow([
                    error["row"],
                    error["id"],
                    error["company"],
                    error["error"]
                ])

            return Response(
                error_output.getvalue(),
                mimetype="text/csv",
                headers={
                    "Content-Disposition":
                        "attachment; filename=import_error_log.csv",
                    "X-Created-Count": str(created_count),
                    "X-Updated-Count": str(updated_count),
                    "X-Failed-Count": str(len(errors))
                }
            )

        return jsonify({
            "message": "CSV import completed successfully",
            "created": created_count,
            "updated": updated_count,
            "failed": 0
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("CSV import failed")

        return jsonify({
            "error": "CSV import failed",
            "status_code": 500
        }), 500

# --------------------------------------------------
# Bulk Status Update API
# --------------------------------------------------

@app.route("/applications/bulk-status-update", methods=["POST"])
@jwt_required()
def bulk_status_update():

    current_user_id = int(get_jwt_identity())

    uploaded_file = request.files.get("file")

    if not uploaded_file:
        return jsonify({
            "error": "Please upload a CSV file using the 'file' field"
        }), 400

    if not uploaded_file.filename.lower().endswith(".csv"):
        return jsonify({
            "error": "Only CSV files are allowed"
        }), 400

    try:
        csv_content = uploaded_file.read().decode("utf-8-sig")
        csv_file = io.StringIO(csv_content)
        reader = csv.DictReader(csv_file)

        required_headers = {"id", "status"}
        actual_headers = set(reader.fieldnames or [])
        missing_headers = required_headers - actual_headers

        if missing_headers:
            return jsonify({
                "error": "Invalid CSV headers",
                "missing_headers": sorted(missing_headers)
            }), 400

        updated_count = 0
        failed_count = 0
        errors = []

        valid_statuses = {
            status.value for status in ApplicationStatus
        }

        for row_number, row in enumerate(reader, start=2):

            try:
                with db.session.begin_nested():

                    application_id = (
                        row.get("id") or ""
                    ).strip()

                    status_value = (
                        row.get("status") or ""
                    ).strip().upper()

                    if not application_id.isdigit():
                        raise ValueError("Invalid application ID")

                    if status_value not in valid_statuses:
                        raise ValueError(
                            f"Invalid status. Allowed values: "
                            f"{', '.join(sorted(valid_statuses))}"
                        )

                    application = JobApplication.query.filter_by(
                        id=int(application_id),
                        user_id=current_user_id
                    ).first()

                    if not application:
                        raise ValueError(
                            "Application not found or access denied"
                        )


                    new_status = ApplicationStatus(status_value)
                    old_status = application.status

                    if new_status != old_status:

                        # Close the previous status history
                        current_history = (
                            ApplicationStatusHistory.query
                            .filter_by(
                                application_id=application.id,
                                exited_at=None
                            )
                            .order_by(
                                ApplicationStatusHistory.entered_at.desc()
                            )
                            .first()
                        )

                        if current_history:
                            current_history.exited_at = datetime.utcnow()

                        # Create history for the new status
                        new_history = ApplicationStatusHistory(
                            application_id=application.id,
                            status=new_status,
                            entered_at=datetime.utcnow(),
                            exited_at=None
                        )

                        db.session.add(new_history)

                        application.status = new_status

                    db.session.flush()


                updated_count += 1

            except Exception as row_error:

                failed_count += 1

                errors.append({
                    "row": row_number,
                    "id": row.get("id", ""),
                    "status": row.get("status", ""),
                    "error": str(row_error)
                })

        db.session.commit()

        if errors:
            error_output = io.StringIO()
            error_writer = csv.writer(error_output)

            error_writer.writerow([
                "row",
                "id",
                "status",
                "error"
            ])

            for error in errors:
                error_writer.writerow([
                    error["row"],
                    error["id"],
                    error["status"],
                    error["error"]
                ])

            return Response(
                error_output.getvalue(),
                mimetype="text/csv",
                headers={
                    "Content-Disposition":
                        "attachment; filename=bulk_status_error_log.csv",
                    "X-Updated-Count": str(updated_count),
                    "X-Failed-Count": str(failed_count)
                }
            )

        return jsonify({
            "message": "Bulk status update completed successfully",
            "updated": updated_count,
            "failed": 0
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Bulk status update failed")

        return jsonify({
            "error": "Bulk status update failed",
            "status_code": 500
        }), 500

# --------------------------------------------------
# Create Application API
# --------------------------------------------------

@app.post(
    "/applications",
    summary="Create application",
    description="Create a new job application for the logged-in user",
    security=security
)
@jwt_required()
def create_application(body: ApplicationCreate):

    data = request.get_json(silent=True)

    try:
        parsed = ApplicationSchema().load(data or {})

        current_user_id = int(get_jwt_identity())

        application = application_service.create_application(
              company=parsed["company"],
              role=parsed["role"],
              status=parsed.get("status", "APPLIED"),
              notes=parsed.get("notes"),
              applied_date=parsed.get("applied_date"),
              user_id=current_user_id

         )
        # Invalidate analytics cache after creating application
        try:
            cache.delete(f"analytics:user:{current_user_id}")
        except Exception:
            logger.warning(
                   "Failed to invalidate analytics cache for user %s",
                    current_user_id,
                    exc_info=True,
            )

        return jsonify({
            "message": "Application created successfully",
            "application": application.to_dict()
        }), 201

    except ValidationError as error:
        return jsonify({
            "error": "Validation failed",
            "details": error.messages,
            "status_code": 400
        }), 400

    except DuplicateApplication as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 409
        }), 409

    except Exception:
        logger.exception("Error creating application")

        return jsonify({
            "error": "Internal server error",
            "details": {},
            "status_code": 500
        }), 500



# NEW STATS API
@app.get(
    "/applications/stats",
    summary="Get application statistics",
    description="Get application counts grouped by status for the logged-in user",
    security=security
)
@jwt_required()
def application_stats():
    try:
        current_user_id = int(get_jwt_identity())

        counts = {
            status.value: JobApplication.query.filter_by(
                user_id=current_user_id,
                status=status
            ).count()
            for status in ApplicationStatus
        }

        return jsonify({
            "total_applications": sum(counts.values()),
            "status_counts": counts
        }), 200

    except Exception:
        logger.exception("Error retrieving application stats")
        return jsonify({
            "error": "Internal server error",
            "details": {},
            "status_code": 500
        }), 500

# --------------------------------------------------
# Analytics API
# --------------------------------------------------

@app.get(
    "/api/analytics",
    summary="Get application analytics",
    description="Get detailed job application analytics for the logged-in user",
    security=security
)
@jwt_required()
def application_analytics():

    try:
        current_user_id = int(get_jwt_identity())

        cache_key = f"analytics:user:{current_user_id}"
        cached_analytics = cache.get(cache_key)

        if cached_analytics is not None:
            logger.info("Analytics cache HIT for user %s", current_user_id)
            return jsonify(cached_analytics), 200

        logger.info("Analytics cache MISS for user %s", current_user_id)

        # 1. Status counts using SQL GROUP BY
        status_rows = (
            db.session.query(
                JobApplication.status,
                db.func.count(JobApplication.id)
            )
            .filter(JobApplication.user_id == current_user_id)
            .group_by(JobApplication.status)
            .all()
        )

        status_distribution = {
            status.value: count
            for status, count in status_rows
        }

        for status in ApplicationStatus:
            status_distribution.setdefault(status.value, 0)

        total_applications = sum(status_distribution.values())

        interview_count = status_distribution[
            ApplicationStatus.INTERVIEW.value
        ]

        response_rate = (
            (interview_count / total_applications) * 100
            if total_applications > 0 else 0
        )

        # 2. Average duration using SQL AVG
        current_time = datetime.utcnow()

        if db.session.get_bind().dialect.name == "sqlite":
            raw_duration_days = (
                db.func.julianday(
                    db.func.coalesce(
                        ApplicationStatusHistory.exited_at,
                        current_time
                    )
                )
                - db.func.julianday(
                    ApplicationStatusHistory.entered_at
                )
            )
        else:
            raw_duration_days = (
                db.func.extract(
                    "epoch",
                    db.func.coalesce(
                        ApplicationStatusHistory.exited_at,
                        current_time
                    ) - ApplicationStatusHistory.entered_at
                ) / 86400.0
            )

        duration_days = db.case(
            (raw_duration_days < 0, 0),
            else_=raw_duration_days
        )



        history_rows = (
            db.session.query(
                ApplicationStatusHistory.status,
                db.func.avg(duration_days)
            )
            .join(
                JobApplication,
                ApplicationStatusHistory.application_id == JobApplication.id
            )
            .filter(JobApplication.user_id == current_user_id)
            .group_by(ApplicationStatusHistory.status)
            .all()
        )

        average_days_per_status = {
            status.value: round(float(avg_days), 2)
            for status, avg_days in history_rows
        }

        for status in ApplicationStatus:
            average_days_per_status.setdefault(status.value, 0)

        # 3. Weekday counts using SQL GROUP BY
        weekday_names = [
            "Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday", "Saturday", "Sunday"
        ]

        weekday_counts = {

            day: 0 for day in weekday_names
        }

        if db.session.get_bind().dialect.name == "sqlite":
            weekday_number = db.func.strftime(
                 "%w",
                 JobApplication.applied_date
            )

            weekday_rows = (
                db.session.query(
                     weekday_number,
                   db.func.count(JobApplication.id)
                )
                .filter(JobApplication.user_id == current_user_id)
                .group_by(weekday_number)
                .all()
            )

            for day_number, count in weekday_rows:
                # SQLite: Sunday=0, Monday=1, ..., Saturday=6
                weekday_index = (int(day_number) - 1) % 7
                weekday_counts[weekday_names[weekday_index]] = count
        else:
            weekday_number = db.func.extract(
               "isodow",
                JobApplication.applied_date
            )

            weekday_rows = (
                db.session.query(
                     weekday_number,
                     db.func.count(JobApplication.id)
                )
                .filter(JobApplication.user_id == current_user_id)
                .group_by(weekday_number)
                .all()
            )

            for day_number, count in weekday_rows:
                weekday_counts[weekday_names[int(day_number) - 1]] = count

        best_day_to_apply = (
            max(weekday_counts, key=weekday_counts.get)
            if total_applications > 0 else None
        )
                # 3.5 Weekly application counts
        if db.session.get_bind().dialect.name == "sqlite":
            week_key = db.func.strftime(
                "%Y-%W",
                JobApplication.applied_date
            )
        else:
            week_key = db.func.to_char(
                db.func.date_trunc(
                    "week",
                    JobApplication.applied_date
                ),
                "YYYY-MM-DD"
            )

        weekly_rows = (
            db.session.query(
                week_key,
                db.func.count(JobApplication.id)
            )
            .filter(JobApplication.user_id == current_user_id)
            .group_by(week_key)
            .order_by(week_key)
            .all()
        )

        weekly_application_counts = [
            {
                "week": str(week),
                "count": count
            }
            for week, count in weekly_rows
        ]


        # 4. Build analytics response
        analytics_data = {
            "total_applications": total_applications,
            "response_rate": round(response_rate, 2),
            "average_days_per_status": average_days_per_status,
            "best_day_to_apply": best_day_to_apply,
            "weekday_application_counts": weekday_counts,
            "weekly_application_counts": weekly_application_counts,
            "status_distribution": status_distribution
        }

        try:
            cache.set(cache_key, analytics_data, timeout=300)
        except Exception:
            logger.warning(
                "Analytics cache write failed for user %s; returning uncached data",
                current_user_id,
                exc_info=True
            )

        return jsonify(analytics_data), 200

    except Exception:
        logger.exception("Error retrieving application analytics")

        return jsonify({
            "error": "Internal server error",
            "status_code": 500
        }), 500



# --------------------------------------------------
# CSV Export API
# --------------------------------------------------

@app.get(
    "/applications/export",
    summary="Export applications as CSV",
    description="Download the logged-in user's applications as a CSV file",
    security=security
)
@jwt_required()
def export_applications():

    try:
        current_user_id = int(get_jwt_identity())

        applications = JobApplication.query.filter_by(
            user_id=current_user_id
        ).order_by(JobApplication.id.asc()).all()

        output = io.StringIO()
        writer = csv.writer(output)

        # CSV column headers
        writer.writerow([
            "id",
            "company",
            "role",
            "status",
            "applied_date",
            "notes"
        ])

        # Write application records
        for application in applications:
            writer.writerow([
                application.id,
                application.company,
                application.role,
                application.status.value,
                application.applied_date.isoformat()
                if application.applied_date else "",
                application.notes or ""
            ])

        csv_data = output.getvalue()
        output.close()

        return Response(
            csv_data,
            mimetype="text/csv",
            headers={
                "Content-Disposition":
                    "attachment; filename=job_applications.csv"
            }
        )

    except Exception:
        logger.exception("CSV export failed")

        return jsonify({
            "error": "Failed to export applications",
            "status_code": 500
        }), 500



# --------------------------------------------------
# Get Application By ID API
# --------------------------------------------------
@app.get(
    "/applications/<int:application_id>",
    summary="Get application by ID",
    description="Get a specific job application belonging to the logged-in user",
    security=security
)
@jwt_required()
def get_application(path: ApplicationPath):
    application_id = path.application_id

    try:
        current_user_id = int(get_jwt_identity())

        application = JobApplication.query.filter_by(
            id=application_id,
            user_id=current_user_id
        ).first()

        if application is None:
            return jsonify({
                "error": "Application not found",
                "details": {},
                "status_code": 404
            }), 404

        return jsonify(application.to_dict()), 200

    except Exception:
        logger.exception("Error retrieving application")

        return jsonify({
            "error": "Internal server error",
            "details": {},
            "status_code": 500
        }), 500


# --------------------------------------------------
# Update Application API
# --------------------------------------------------
@app.patch(
    "/applications/<int:application_id>",
    summary="Update application",
    description="Partially update a job application belonging to the logged-in user",
    security=security
)
@jwt_required()
def update_application(path: ApplicationPath, body: ApplicationUpdate):
    application_id = path.application_id

    data = body.model_dump(exclude_unset=True)

    try:
        if not isinstance(data, dict) or not data:
            return jsonify({
                "error": "At least one field is required",
                "details": {},
                "status_code": 400
            }), 400

        # Validate only the fields provided by the user
        parsed = ApplicationSchema().load(
            data,
            partial=True
        )

        # Remove default values for fields not included in PUT request
        for field in ("status", "applied_date", "notes"):
            if field not in data:
                parsed.pop(field, None)

        if not parsed:
            return jsonify({
                "error": "At least one valid field is required",
                "details": {},
                "status_code": 400
            }), 400
        current_user_id = int(get_jwt_identity())

        owned_application = JobApplication.query.filter_by(
            id=application_id,
            user_id=current_user_id
        ).first()

        if owned_application is None:
            return jsonify({
                "error": "Application not found",
                "details": {},
                "status_code": 404
            }), 404

        # Prevent changing application ownership
        parsed.pop("user_id", None)

        # Capture previous status before updating
        old_status = owned_application.status

        application = application_service.update_application(
             application_id,
             parsed
        )

        # Create notification only when application status changes
        if (
           "status" in parsed
            and old_status != application.status
        ):
           notification = Notification(
               user_id=current_user_id,
               title="Application Status Updated",
               message=(
                   f"{application.company}: status changed from "
                   f"{old_status.value} to {application.status.value}"
               ),
               type="STATUS_UPDATE",
               related_application_id=application.id
           )

           db.session.add(notification)
           db.session.commit()

           # Publish notification to connected clients through Redis
           notification_redis.publish(
              f"{REDIS_KEY_PREFIX}notifications:{current_user_id}",
              json.dumps(notification.to_dict())
          )

          # Invalidate analytics cache after updating application
           cache.delete(f"analytics:user:{current_user_id}")


        return jsonify({
            "message": "Application updated successfully",
            "application": application.to_dict()
        }), 200

    except ValidationError as error:
        return jsonify({
            "error": "Validation failed",
            "details": error.messages,
            "status_code": 400
        }), 400

    except ValueError as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 400
        }), 400

    except ApplicationNotFound as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 404
        }), 404

    except DuplicateApplication as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 409
        }), 409

    except Exception:
        logger.exception("Error updating application")

        return jsonify({
            "error": "Internal server error",
            "details": {},
            "status_code": 500
        }), 500


# --------------------------------------------------
# Delete Application API
# --------------------------------------------------
@app.delete(
    "/applications/<int:application_id>",
    summary="Delete application",
    description="Delete a job application belonging to the logged-in user",
    security=security
)

@jwt_required()
def delete_application(path: ApplicationPath):
    application_id = path.application_id

    try:
        current_user_id = int(get_jwt_identity())

        # Find application belonging to current user
        application = JobApplication.query.filter_by(
            id=application_id,
            user_id=current_user_id
        ).first()

        if application is None:
            return jsonify({
                "error": "Application not found",
                "details": {},
                "status_code": 404
            }), 404

        resume_path = application.resume_path


        # Delete application
        deleted_application = application_service.delete_application(
            application_id
        )
        # Invalidate analytics cache after deleting application
        cache.delete(f"analytics:user:{current_user_id}")

        # Delete associated resume file
        delete_resume_file(resume_path)

        return jsonify({
            "message": "Application deleted successfully",
            "application": deleted_application.to_dict()
        }), 200

    except ApplicationNotFound as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 404
        }), 404

    except Exception:
        db.session.rollback()
        logger.exception("Error deleting application")

        return jsonify({
            "error": "Internal server error",
            "details": {},
            "status_code": 500
        }), 500

# --------------------------------------------------
# Upload Resume API
# --------------------------------------------------

@app.route(
    "/applications/<int:application_id>/resume",
    methods=["POST"]
)
@jwt_required()
def upload_resume(application_id):

    try:
        current_user_id = int(get_jwt_identity())

        application = JobApplication.query.filter_by(
            id=application_id,
            user_id=current_user_id
        ).first()

        if application is None:
            return jsonify({
                "error": "Application not found",
                "details": {},
                "status_code": 404
            }), 404

        if "resume" not in request.files:
            return jsonify({
                "error": "Resume file is required"
            }), 400

        file = request.files["resume"]

        if not file.filename:
            return jsonify({
                "error": "No file selected"
            }), 400

        original_filename = secure_filename(file.filename)

        if not original_filename.lower().endswith(".pdf"):
            return jsonify({
                "error": "Only PDF files are allowed"
            }), 400

        file_signature = file.stream.read(4)
        file.stream.seek(0)

        if file_signature != b"%PDF":
            return jsonify({
                "error": "Invalid PDF file"
            }), 400

        unique_filename = (
            f"{uuid.uuid4().hex}_{original_filename}"
        )

        file_path = os.path.join(
            app.config["UPLOAD_FOLDER"],
            unique_filename
        )

        file.save(file_path)

        old_resume_path = application.resume_path

        application.resume_path = (
            f"uploads/{unique_filename}"
        )

        # Reset previous parsing results.
        application.resume_text = None
        application.resume_skills = None
        application.resume_parsed_at = None
        application.resume_parse_status = "PENDING"

        try:
            db.session.commit()

        except Exception:
            db.session.rollback()

            if os.path.isfile(file_path):
                os.remove(file_path)

            raise

        # Delete the previous resume after successful commit.
        delete_resume_file(old_resume_path)

        logger.info(
            "Resume uploaded for application ID %s",
            application_id
        )

        # --------------------------------------------------
        # Queue Asynchronous Resume Parsing
        # --------------------------------------------------

        task_id = None

        try:
            from tasks import parse_resume_task

            task = parse_resume_task.delay(application_id)

            task_id = task.id

            logger.info(
                "Resume parsing task queued. Task ID: %s",
                task_id
            )

        except Exception:

            logger.exception(
                "Failed to queue resume parsing for application %s",
                application_id
            )

            db.session.rollback()

            application = JobApplication.query.get(
                application_id
            )

            if application is not None:
                application.resume_parse_status = "FAILED"
                db.session.commit()

        return jsonify({
            "message": "Resume uploaded successfully",
            "application_id": application_id,
            "resume_path": application.resume_path,
            "file_url": (
                f"/files/{application.resume_path}"
            ),
            "resume_parse_status": (
                application.resume_parse_status
            ),
            "task_id": task_id
        }), 201

    except ApplicationNotFound as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 404
        }), 404

    except Exception:
        db.session.rollback()
        logger.exception("Error uploading resume")

        return jsonify({
            "error": "Failed to upload resume",
            "details": {},
            "status_code": 500
        }), 500

# --------------------------------------------------
# Delete Uploaded Resume API
# --------------------------------------------------

@app.route(
    "/applications/<int:application_id>/resume",
    methods=["DELETE"]
)
@jwt_required()
def delete_resume(application_id):

    try:
        current_user_id = int(get_jwt_identity())

        application = JobApplication.query.filter_by(
            id=application_id,
            user_id=current_user_id
        ).first()

        if application is None:
            return jsonify({
                "error": "Application not found",
                "details": {},
                "status_code": 404
            }), 404

        if not application.resume_path:
            return jsonify({
                "error": "No resume uploaded for this application",
                "details": {},
                "status_code": 404
            }), 404

        old_resume_path = application.resume_path

        application.resume_path = None
        application.resume_text = None
        application.resume_skills = None
        application.resume_parsed_at = None
        application.resume_parse_status = "NOT_STARTED"

        db.session.commit()

        # Delete physical file after successful database commit.
        delete_resume_file(old_resume_path)

        logger.info(
            "Resume deleted for application ID %s",
            application_id
        )

        return jsonify({
            "message": "Resume deleted successfully",
            "application_id": application_id
        }), 200

    except Exception:
        db.session.rollback()
        logger.exception("Error deleting resume")

        return jsonify({
            "error": "Failed to delete resume",
            "details": {},
            "status_code": 500
        }), 500

# --------------------------------------------------
# Serve Uploaded Resume API
# --------------------------------------------------
@app.route("/files/<path:filename>", methods=["GET"])
@jwt_required()
def serve_resume(filename):

    try:
        current_user_id = int(get_jwt_identity())

        application = JobApplication.query.filter_by(
            resume_path=filename,
            user_id=current_user_id
        ).first()

        if application is None:
            return jsonify({
                "error": "Resume file not found",
                "details": {},
                "status_code": 404
            }), 404

        return send_from_directory(
            app.root_path,
            filename,
            as_attachment=False
        )

    except Exception:
        logger.exception("Error serving resume")

        return jsonify({
            "error": "Resume file not found",
            "details": {},
            "status_code": 404
        }), 404

# --------------------------------------------------
# Extract Resume Skills API
# --------------------------------------------------

@app.route(
    "/applications/<int:application_id>/resume/skills",
    methods=["GET"]
)
@jwt_required()
def get_resume_skills(application_id):

    try:
        current_user_id = int(get_jwt_identity())

        application = JobApplication.query.filter_by(
            id=application_id,
            user_id=current_user_id
        ).first()

        if application is None:
            return jsonify({
                "error": "Application not found",
                "details": {},
                "status_code": 404
            }), 404

        if not application.resume_path:
            return jsonify({
                "error": "No resume uploaded for this application",
                "details": {},
                "status_code": 404
            }), 404

        filename = os.path.basename(application.resume_path)

        file_path = os.path.join(
            app.config["UPLOAD_FOLDER"],
            filename
        )

        if not os.path.isfile(file_path):
            return jsonify({
                "error": "Resume file not found",
                "details": {},
                "status_code": 404
            }), 404

        extracted_text = extract_pdf_text(file_path)

        skills = extract_skills(extracted_text)

        return jsonify({
            "application_id": application_id,
            "extracted_text": extracted_text,
            "skills": skills
        }), 200

    except ApplicationNotFound as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 404
        }), 404

    except ValueError as error:
        return jsonify({
            "error": str(error),
            "details": {},
            "status_code": 400
        }), 400

    except Exception:
        logger.exception("Error extracting resume skills")

        return jsonify({
            "error": "Failed to extract resume text",
            "details": {},
            "status_code": 500
        }), 500


# --------------------------------------------------
# Global Error Handlers
# --------------------------------------------------

@app.errorhandler(400)
def bad_request(error):
    return jsonify({
        "error": "Bad request",
        "details": {},
        "status_code": 400
    }), 400


@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "error": "Resource not found",
        "details": {},
        "status_code": 404
    }), 404


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "error": "File size exceeds the 5 MB limit",
        "details": {},
        "status_code": 413
    }), 413


@app.errorhandler(500)
def internal_server_error(error):
    logger.error("Internal server error: %s", error)

    return jsonify({
        "error": "Internal server error",
        "details": {},
        "status_code": 500
    }), 500


# Job Search Query Schema
class JobSearchQuery(BaseModel):
    q: str = Field(..., min_length=1, description="Job keyword")
    location: str = Field(..., min_length=1, description="Job location")


# External Job Search API
@app.get("/api/jobs/search", security=security)
def search_external_jobs(query: JobSearchQuery):

    keyword = query.q.strip()
    location = query.location.strip()

    cache_key = f"jobs:{keyword.lower()}:{location.lower()}"

    # Check Redis cache
    cached_jobs = cache.get(cache_key)

    if cached_jobs is not None:
        logger.info("Job search cache HIT: %s", cache_key)
        return jsonify({
            "source": "cache",
            "count": len(cached_jobs),
            "results": cached_jobs
        }), 200

    logger.info("Job search cache MISS: %s", cache_key)

    try:
        jobs = job_search_service.search_jobs(
            keyword=keyword,
            location=location,
            results_per_page=5
        )

        # Validate results using JobSuggestion DTO
        validated_jobs = [
            JobSuggestion(**job).model_dump()
            for job in jobs
        ]

        # Store results in Redis for 30 minutes
        # If cache write fails, still return the job results.

        try:
            cache.set(cache_key, validated_jobs, timeout=1800)
        except Exception:
            logger.warning(
                "Job search cache write failed; returning uncached results",
                exc_info=True
            )

        return jsonify({
            "source": "adzuna_api",
            "count": len(validated_jobs),
            "results": validated_jobs
        }), 200

    except RuntimeError:
        logger.exception("Job search configuration error")
        return jsonify({"error": "Job search API is not configured"}), 503

    except Exception:
        logger.exception("External job search failed")
        return jsonify({"error": "Unable to search jobs at the moment"}), 502

# --------------------------------------------------
# Notification APIs
# --------------------------------------------------

@app.get("/api/notifications", security=security)
@jwt_required()
def get_notifications():
    current_user_id = int(get_jwt_identity())

    notifications = Notification.query.filter_by(
        user_id=current_user_id
    ).order_by(
        Notification.created_at.desc()
    ).all()

    unread_count = Notification.query.filter_by(
        user_id=current_user_id,
        is_read=False
    ).count()

    return jsonify({
        "notifications": [
            notification.to_dict()
            for notification in notifications
        ],
        "unread_count": unread_count
    }), 200


@app.get("/api/notifications/unread-count", security=security)
@jwt_required()
def get_unread_notification_count():
    current_user_id = int(get_jwt_identity())

    count = Notification.query.filter_by(
        user_id=current_user_id,
        is_read=False
    ).count()

    return jsonify({"unread_count": count}), 200


@app.patch("/api/notifications/<int:notification_id>/read", security=security)
@jwt_required()
def mark_notification_read(path: NotificationPath):
    notification_id = path.notification_id
    current_user_id = int(get_jwt_identity())

    notification = Notification.query.filter_by(
        id=notification_id,
        user_id=current_user_id
    ).first()

    if notification is None:
        return jsonify({"error": "Notification not found"}), 404

    notification.is_read = True
    db.session.commit()

    return jsonify({
        "message": "Notification marked as read",
        "notification": notification.to_dict()
    }), 200


@app.patch("/api/notifications/read-all", security=security)
@jwt_required()
def mark_all_notifications_read():
    current_user_id = int(get_jwt_identity())

    notifications = Notification.query.filter_by(
        user_id=current_user_id,
        is_read=False
    ).all()

    for notification in notifications:
        notification.is_read = True

    db.session.commit()

    return jsonify({
        "message": "All notifications marked as read",
        "updated_count": len(notifications)
    }), 200


# --------------------------------------------------
# Real-Time Notifications - SSE
# --------------------------------------------------

# --------------------------------------------------
# AI Resume Analysis & Recommended Jobs APIs
# --------------------------------------------------

@app.route("/api/ai/resume/analyze", methods=["POST"])
@role_required(Role.USER)
@limiter.limit("10 per minute")
def ai_trigger_resume_analysis():
    from services.ai_resume_analyzer import resolve_user_resume_path
    from tasks import analyze_user_resume_task

    current_user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    resume_path = data.get("resume_path")
    analysis_version = str(data.get("analysis_version") or "v1").strip()[:32] or "v1"

    try:
        safe_rel, _abs_path = resolve_user_resume_path(
            current_user_id,
            resume_path,
            app.config["UPLOAD_FOLDER"],
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except PermissionError:
        return jsonify({"error": "Resume path does not belong to the authenticated user"}), 403
    except FileNotFoundError:
        return jsonify({"error": "Resume file not found"}), 404

    try:
        task = analyze_user_resume_task.delay(current_user_id, safe_rel, analysis_version)
        return jsonify({
            "message": "Resume analysis queued",
            "status": "PENDING",
            "task_id": task.id,
            "resume_path": safe_rel,
        }), 202
    except Exception:
        logger.exception("Failed to queue AI resume analysis")
        return jsonify({"error": "Unable to queue resume analysis"}), 503


@app.route("/api/ai/resume/status", methods=["GET"])
@role_required(Role.USER)
def ai_resume_analysis_status():
    current_user_id = int(get_jwt_identity())
    latest = (
        UserResumeAnalysis.query.filter_by(user_id=current_user_id)
        .order_by(UserResumeAnalysis.id.desc())
        .first()
    )
    if not latest:
        return jsonify({"status": "NONE", "analysis": None}), 200
    return jsonify({"status": latest.status, "analysis": latest.to_dict()}), 200


def _resolve_current_candidate_version(user_id):
    from services.job_matching_service import (
        build_candidate_profile,
        generate_candidate_version,
    )

    user = db.session.get(User, user_id)
    if not user:
        return None, None

    profile = ProfessionalProfile.query.filter_by(user_id=user_id).first()
    latest_ra = (
        UserResumeAnalysis.query.filter_by(user_id=user_id, status="COMPLETED")
        .order_by(UserResumeAnalysis.id.desc())
        .first()
    )
    if not profile and not latest_ra:
        return None, None

    candidate_data = build_candidate_profile(
        resume_analysis=latest_ra,
        professional_profile=profile,
        preferred_location=user.preferred_location,
    )
    return generate_candidate_version(candidate_data), candidate_data


@app.route("/api/ai/recommended-jobs", methods=["GET"])
@role_required(Role.USER)
def ai_recommended_jobs():
    current_user_id = int(get_jwt_identity())
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(50, max(1, request.args.get("per_page", 10, type=int)))
    today = date.today()

    candidate_version, _candidate_data = _resolve_current_candidate_version(current_user_id)
    if not candidate_version:
        return jsonify({
            "recommendations": [],
            "pagination": {"page": page, "per_page": per_page, "total": 0, "pages": 0},
        }), 200

    query = (
        db.session.query(JobMatch, Job)
        .join(Job, JobMatch.job_id == Job.id)
        .filter(
            JobMatch.user_id == current_user_id,
            JobMatch.candidate_version == candidate_version,
            Job.status == "PUBLISHED",
            Job.application_deadline >= today,
        )
    )
    total = query.count()
    rows = (
        query.order_by(JobMatch.score.desc(), JobMatch.id.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    page_job_ids = [job.id for match, job in rows]
    applied_job_ids = set()

    if page_job_ids:
        applied_job_ids = {
            job_id
            for (job_id,) in (
                db.session.query(JobApplication.job_id)
                .filter(
                    JobApplication.user_id == current_user_id,
                    JobApplication.job_id.in_(page_job_ids),
                )
                .all()
            )
        }

    recommendations = [
        {
            "job": job.to_dict(),
            "match": match.to_dict(),
            "already_applied": job.id in applied_job_ids,
        }
        for match, job in rows
    ]

    return jsonify({
        "recommendations": recommendations,
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": (total + per_page - 1) // per_page,
        },
    }), 200


@app.route("/api/ai/jobs/<int:job_id>/match", methods=["GET"])
@role_required(Role.USER)
def ai_job_match_detail(job_id):
    current_user_id = int(get_jwt_identity())
    today = date.today()

    job = db.session.get(Job, job_id)
    if not job or job.status != "PUBLISHED" or job.application_deadline < today:
        return jsonify({"error": "Published job not found"}), 404

    candidate_version, _candidate_data = _resolve_current_candidate_version(current_user_id)
    if not candidate_version:
        return jsonify({"error": "Match analysis not available for this job"}), 404

    match = (
        JobMatch.query.filter_by(
            user_id=current_user_id,
            job_id=job_id,
            candidate_version=candidate_version,
        )
        .order_by(JobMatch.computed_at.desc(), JobMatch.id.desc())
        .first()
    )
    if not match:
        return jsonify({"error": "Match analysis not available for this job"}), 404

    return jsonify({"job": job.to_dict(), "match": match.to_dict()}), 200


# --------------------------------------------------
# Professional Profile CRUD APIs
# --------------------------------------------------

@app.route("/api/user/professional-profile", methods=["GET"])
@role_required(Role.USER)
def get_user_professional_profile():
    from services.professional_profile_service import (
        calculate_profile_completion,
        serialize_professional_profile,
    )

    current_user_id = int(get_jwt_identity())
    profile = ProfessionalProfile.query.filter_by(user_id=current_user_id).first()
    return jsonify({
        "exists": profile is not None,
        "profile": serialize_professional_profile(profile),
        "completion": calculate_profile_completion(profile),
    }), 200


@app.route("/api/user/professional-profile", methods=["PUT"])
@role_required(Role.USER)
def upsert_user_professional_profile():
    from services.professional_profile_service import (
        calculate_profile_completion,
        serialize_professional_profile,
        validate_profile_payload,
    )
    from tasks import compute_user_matches_task

    current_user_id = int(get_jwt_identity())
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON object is required"}), 400

    updates, errors = validate_profile_payload(data)
    if errors:
        return jsonify({"error": "Validation failed", "details": errors}), 400

    prev_version, _ = _resolve_current_candidate_version(current_user_id)

    profile = ProfessionalProfile.query.filter_by(user_id=current_user_id).first()
    if profile is None:
        profile = ProfessionalProfile(user_id=current_user_id, profile_status="DRAFT")
        db.session.add(profile)

    for key, value in updates.items():
        setattr(profile, key, value)

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        logger.exception("Failed to save professional profile for user_id=%s", current_user_id)
        return jsonify({"error": "Failed to save professional profile"}), 500

    new_version, _ = _resolve_current_candidate_version(current_user_id)
    match_refresh_queued = False
    if new_version and new_version != prev_version:
        try:
            compute_user_matches_task.delay(current_user_id)
            match_refresh_queued = True
        except Exception:
            logger.warning("Failed to enqueue match refresh for user_id=%s", current_user_id)

    return jsonify({
        "message": "Professional profile saved",
        "profile": serialize_professional_profile(profile),
        "completion": calculate_profile_completion(profile),
        "match_refresh_queued": match_refresh_queued,
    }), 200


@app.route("/api/user/professional-profile/completion", methods=["GET"])
@role_required(Role.USER)
def get_user_professional_profile_completion():
    from services.professional_profile_service import calculate_profile_completion

    current_user_id = int(get_jwt_identity())
    profile = ProfessionalProfile.query.filter_by(user_id=current_user_id).first()
    return jsonify(calculate_profile_completion(profile)), 200


@app.route("/api/user/professional-profile/submit", methods=["POST"])
@role_required(Role.USER)
def submit_user_professional_profile():
    from services.professional_profile_service import (
        calculate_profile_completion,
        serialize_professional_profile,
    )
    from tasks import compute_user_matches_task

    current_user_id = int(get_jwt_identity())
    profile = ProfessionalProfile.query.filter_by(user_id=current_user_id).first()
    completion = calculate_profile_completion(profile)
    if not completion["is_complete"]:
        return jsonify({
            "error": "Profile is incomplete",
            "missing_fields": completion["missing_fields"],
            "completion_percentage": completion["completion_percentage"],
        }), 400

    was_completed = profile.profile_status == "COMPLETED"
    profile.profile_status = "COMPLETED"
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        logger.exception("Failed to submit professional profile for user_id=%s", current_user_id)
        return jsonify({"error": "Failed to submit professional profile"}), 500

    match_refresh_queued = False
    if not was_completed:
        try:
            compute_user_matches_task.delay(current_user_id)
            match_refresh_queued = True
        except Exception:
            logger.warning("Failed to enqueue match refresh on submit for user_id=%s", current_user_id)

    return jsonify({
        "message": "Professional profile submitted successfully",
        "profile": serialize_professional_profile(profile),
        "completion": completion,
        "match_refresh_queued": match_refresh_queued,
    }), 200


@app.get("/api/notifications/stream", security=security)
@jwt_required()
def notification_stream():
    current_user_id = int(get_jwt_identity())

    pubsub = notification_redis.pubsub()
    channel = f"{REDIS_KEY_PREFIX}notifications:{current_user_id}"

    def generate():
        try:
            pubsub.subscribe(channel)

            yield "event: connected\ndata: {}\n\n"

            while True:
                message = pubsub.get_message(
                    ignore_subscribe_messages=True,
                    timeout=15
                )

                if message and message["type"] == "message":
                    yield f"data: {message['data']}\n\n"
                else:
                    yield ": keep-alive\n\n"

        except GeneratorExit:
            raise

        except Exception:
            logger.exception("Notification SSE stream failed")

        finally:
            pubsub.close()

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )


# --------------------------------------------------
# API Versioning - V1 and V2
# --------------------------------------------------

from api.v1 import v1_bp
from api.v2 import v2_bp

app.register_api(v1_bp, url_prefix="/api/v1")
app.register_api(v2_bp, url_prefix="/api/v2")


# --------------------------------------------------
# Run Flask Application
# --------------------------------------------------

if __name__ == "__main__":

    from services.scheduler_service import start_scheduler

    if not app.debug or os.environ.get("WERKZEUG_RUN_MAIN") == "true":
        start_scheduler(app)

    app.run(debug=True)
