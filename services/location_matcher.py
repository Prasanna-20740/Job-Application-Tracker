import re

CITY_ALIASES = {
    "bangalore": "bengaluru",
    "blr": "bengaluru",
    "bengaluru": "bengaluru",
    "bombay": "mumbai",
    "mumbai": "mumbai",
    "madras": "chennai",
    "chennai": "chennai",
    "calcutta": "kolkata",
    "kolkata": "kolkata",
    "gurgaon": "gurugram",
    "gurugram": "gurugram",
    "hyd": "hyderabad",
    "hyderabad": "hyderabad",
    "new delhi": "delhi",
    "del": "delhi",
    "delhi": "delhi",
    "nyc": "new york",
    "new york city": "new york",
    "new york": "new york",
    "sf": "san francisco",
    "san francisco": "san francisco",
}


def _clean_text(value):
    if value is None or isinstance(value, bool):
        return ""
    return re.sub(r"\s+", " ", str(value)).strip().lower()


def _normalize_segment(segment):
    cleaned = _clean_text(segment)
    if not cleaned:
        return ""
    return CITY_ALIASES.get(cleaned, cleaned)


def normalize_location(location):
    """Normalize a location string with whitespace cleanup and conservative city aliases."""
    cleaned = _clean_text(location)
    if not cleaned:
        return ""
    parts = [p for p in re.split(r"[,/|]", cleaned) if p.strip()]
    if not parts:
        return ""
    normalized_parts = [_normalize_segment(p) for p in parts]
    return ", ".join(p for p in normalized_parts if p)


def _location_tokens(location):
    normalized = normalize_location(location)
    if not normalized:
        return set()
    tokens = {part.strip() for part in normalized.split(",") if part.strip()}
    tokens.add(normalized)
    return tokens


def compute_location_relevance(job_location, work_mode, preferred_location=None):
    """Score job location relevance against preferred location(s) (0.0 to 1.0)."""
    if _clean_text(work_mode) == "remote":
        return 1.0

    if isinstance(preferred_location, (list, tuple, set)):
        preferred_items = [item for item in preferred_location if _clean_text(item)]
    elif preferred_location is not None and _clean_text(preferred_location):
        preferred_items = [preferred_location]
    else:
        preferred_items = []

    if not preferred_items:
        return 0.7

    job_tokens = _location_tokens(job_location)
    if not job_tokens:
        return 0.7

    for pref in preferred_items:
        pref_tokens = _location_tokens(pref)
        if pref_tokens and (pref_tokens & job_tokens):
            return 1.0

    return 0.5
