import re
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse

import nh3

MAX_LIST_ITEMS = 50
MAX_LIST_ITEM_LEN = 100
MAX_OBJECT_ITEMS = 25

STRING_LIMITS = {
    "full_name": 150,
    "phone": 20,
    "current_city": 100,
    "current_state": 100,
    "degree": 150,
    "department": 150,
    "college": 200,
    "experience_type": 30,
    "preferred_role": 150,
    "preferred_industry": 150,
    "linkedin_url": 500,
    "github_url": 500,
    "portfolio_url": 500,
}

STRING_LIST_FIELDS = (
    "technical_skills",
    "soft_skills",
    "preferred_location",
    "work_mode",
    "employment_type",
    "languages",
)

ALLOWED_EXPERIENCE_TYPES = {"FRESHER", "EXPERIENCED", "INTERN"}
ALLOWED_WORK_MODES = {"ONSITE", "ON-SITE", "REMOTE", "HYBRID"}
ALLOWED_EMPLOYMENT_TYPES = {"FULL-TIME", "PART-TIME", "INTERNSHIP", "CONTRACT"}

ALLOWED_EXPERIENCE_KEYS = {"company", "role", "start_date", "end_date", "description"}
ALLOWED_PROJECT_KEYS = {"title", "description", "tech_stack", "url"}

REQUIRED_PROFILE_FIELDS = (
    "full_name",
    "current_city",
    "degree",
    "college",
    "graduation_year",
    "technical_skills",
    "experience_type",
    "preferred_role",
    "preferred_location",
    "work_mode",
    "employment_type",
)

PHONE_RE = re.compile(r"^\+?[0-9\s\-()]{7,20}$")


def _clean_str(value, max_len):
    cleaned = nh3.clean(value, tags=set(), attributes={}).strip()
    if len(cleaned) > max_len:
        raise ValueError(f"Must not exceed {max_len} characters")
    return cleaned or None


def _validate_url(value, field_name):
    cleaned = _clean_str(value, STRING_LIMITS[field_name])
    if cleaned is None:
        return None
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError(f"{field_name} must be a valid http or https URL")
    return cleaned


def _validate_string_list(value, field_name, allowed_upper=None):
    if not isinstance(value, list):
        raise ValueError(f"{field_name} must be a list of strings")
    if len(value) > MAX_LIST_ITEMS:
        raise ValueError(f"{field_name} must not exceed {MAX_LIST_ITEMS} items")
    seen = set()
    result = []
    for item in value:
        if not isinstance(item, str):
            raise ValueError(f"{field_name} items must be strings")
        cleaned = _clean_str(item, MAX_LIST_ITEM_LEN)
        if not cleaned:
            continue
        if allowed_upper and cleaned.upper() not in allowed_upper:
            raise ValueError(f"Invalid value '{cleaned}' in {field_name}")
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result


def _validate_object_list(value, field_name, allowed_keys):
    if not isinstance(value, list):
        raise ValueError(f"{field_name} must be a list of objects")
    if len(value) > MAX_OBJECT_ITEMS:
        raise ValueError(f"{field_name} must not exceed {MAX_OBJECT_ITEMS} items")
    result = []
    for item in value:
        if not isinstance(item, dict):
            raise ValueError(f"{field_name} items must be objects")
        unknown = set(item.keys()) - allowed_keys
        if unknown:
            raise ValueError(f"Unexpected field(s) in {field_name}: {', '.join(sorted(unknown))}")
        cleaned_obj = {}
        for k, v in item.items():
            if v is None:
                cleaned_obj[k] = None
            elif k == "tech_stack":
                cleaned_obj[k] = _validate_string_list(v, f"{field_name}.tech_stack")
            elif k == "url":
                cleaned_obj[k] = _validate_url(v, "portfolio_url") if isinstance(v, str) else None
                if not isinstance(v, str):
                    raise ValueError(f"{field_name}.url must be a string")
            else:
                if not isinstance(v, str):
                    raise ValueError(f"{field_name}.{k} must be a string")
                max_len = 1000 if k == "description" else 200
                cleaned_obj[k] = _clean_str(v, max_len)
        result.append(cleaned_obj)
    return result


def _to_decimal_range(value, field_name, min_val, max_val, places):
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        raise ValueError(f"{field_name} must be a number")
    try:
        num = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError(f"{field_name} must be a valid number")
    if not num.is_finite():
        raise ValueError(f"{field_name} must be a finite number")
    if num < Decimal(str(min_val)) or (max_val is not None and num > Decimal(str(max_val))):
        if max_val is not None:
            raise ValueError(f"{field_name} must be between {min_val} and {max_val}")
        raise ValueError(f"{field_name} must be at least {min_val}")
    return num.quantize(Decimal(places))


def validate_profile_payload(data):
    """Validate and sanitize a partial/full ProfessionalProfile payload."""
    if not isinstance(data, dict):
        raise ValueError("Valid JSON object is required")

    updates = {}
    errors = {}

    for field, max_len in STRING_LIMITS.items():
        if field not in data:
            continue
        raw = data[field]
        if raw is None:
            updates[field] = None
            continue
        if not isinstance(raw, str):
            errors[field] = f"{field} must be a string"
            continue
        try:
            if field in ("linkedin_url", "github_url", "portfolio_url"):
                updates[field] = _validate_url(raw, field)
            elif field == "phone":
                cleaned = _clean_str(raw, max_len)
                if cleaned and not PHONE_RE.match(cleaned):
                    raise ValueError("Invalid phone number format")
                updates[field] = cleaned
            elif field == "experience_type":
                cleaned = _clean_str(raw, max_len)
                if cleaned and cleaned.upper() not in ALLOWED_EXPERIENCE_TYPES:
                    raise ValueError(f"experience_type must be one of {sorted(ALLOWED_EXPERIENCE_TYPES)}")
                updates[field] = cleaned.upper() if cleaned else None
            else:
                updates[field] = _clean_str(raw, max_len)
        except ValueError as exc:
            errors[field] = str(exc)

    if "graduation_year" in data:
        raw = data["graduation_year"]
        if raw is None or raw == "":
            updates["graduation_year"] = None
        elif isinstance(raw, bool) or not isinstance(raw, int):
            errors["graduation_year"] = "graduation_year must be an integer"
        elif raw < 1950 or raw > 2040:
            errors["graduation_year"] = "graduation_year must be between 1950 and 2040"
        else:
            updates["graduation_year"] = raw

    for field, min_v, max_v, places in (
        ("cgpa", 0, 10, "0.01"),
        ("experience_years", 0, 60, "0.1"),
        ("expected_salary", 0, None, "0.01"),
    ):
        if field not in data:
            continue
        try:
            updates[field] = _to_decimal_range(data[field], field, min_v, max_v, places)
        except ValueError as exc:
            errors[field] = str(exc)

    for field in STRING_LIST_FIELDS:
        if field not in data:
            continue
        allowed = None
        if field == "work_mode":
            allowed = ALLOWED_WORK_MODES
        elif field == "employment_type":
            allowed = ALLOWED_EMPLOYMENT_TYPES
        try:
            updates[field] = _validate_string_list(data[field], field, allowed_upper=allowed)
        except ValueError as exc:
            errors[field] = str(exc)

    if "experience_details" in data:
        try:
            updates["experience_details"] = _validate_object_list(
                data["experience_details"], "experience_details", ALLOWED_EXPERIENCE_KEYS
            )
        except ValueError as exc:
            errors["experience_details"] = str(exc)

    if "projects" in data:
        try:
            updates["projects"] = _validate_object_list(
                data["projects"], "projects", ALLOWED_PROJECT_KEYS
            )
        except ValueError as exc:
            errors["projects"] = str(exc)

    return updates, errors


def _num_out(val):
    return float(val) if val is not None else None


def serialize_professional_profile(profile):
    """Serialize a ProfessionalProfile instance (or return an empty draft skeleton)."""
    if profile is None:
        return {
            "id": None,
            "full_name": None,
            "phone": None,
            "current_city": None,
            "current_state": None,
            "degree": None,
            "department": None,
            "college": None,
            "graduation_year": None,
            "cgpa": None,
            "technical_skills": [],
            "soft_skills": [],
            "experience_type": None,
            "experience_years": None,
            "experience_details": [],
            "projects": [],
            "preferred_role": None,
            "preferred_industry": None,
            "preferred_location": [],
            "work_mode": [],
            "employment_type": [],
            "expected_salary": None,
            "languages": [],
            "linkedin_url": None,
            "github_url": None,
            "portfolio_url": None,
            "profile_status": "DRAFT",
            "created_at": None,
            "updated_at": None,
        }

    return {
        "id": profile.id,
        "full_name": profile.full_name,
        "phone": profile.phone,
        "current_city": profile.current_city,
        "current_state": profile.current_state,
        "degree": profile.degree,
        "department": profile.department,
        "college": profile.college,
        "graduation_year": profile.graduation_year,
        "cgpa": _num_out(profile.cgpa),
        "technical_skills": profile.technical_skills or [],
        "soft_skills": profile.soft_skills or [],
        "experience_type": profile.experience_type,
        "experience_years": _num_out(profile.experience_years),
        "experience_details": profile.experience_details or [],
        "projects": profile.projects or [],
        "preferred_role": profile.preferred_role,
        "preferred_industry": profile.preferred_industry,
        "preferred_location": profile.preferred_location or [],
        "work_mode": profile.work_mode or [],
        "employment_type": profile.employment_type or [],
        "expected_salary": _num_out(profile.expected_salary),
        "languages": profile.languages or [],
        "linkedin_url": profile.linkedin_url,
        "github_url": profile.github_url,
        "portfolio_url": profile.portfolio_url,
        "profile_status": profile.profile_status,
        "created_at": profile.created_at.isoformat() if profile.created_at else None,
        "updated_at": profile.updated_at.isoformat() if profile.updated_at else None,
    }


def calculate_profile_completion(profile):
    """Calculate required-field completion percentage and list missing fields."""
    completed = []
    missing = []
    for field in REQUIRED_PROFILE_FIELDS:
        val = getattr(profile, field, None) if profile is not None else None
        is_filled = bool(val) if not isinstance(val, int) else val is not None
        if is_filled:
            completed.append(field)
        else:
            missing.append(field)

    total = len(REQUIRED_PROFILE_FIELDS)
    pct = round((len(completed) / total) * 100) if total else 0
    return {
        "completion_percentage": pct,
        "completed_fields": completed,
        "missing_fields": missing,
        "is_complete": len(missing) == 0,
    }
