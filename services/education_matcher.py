import re

DEGREE_PATTERNS = [
    (re.compile(r"\bbachelor\s+of\s+technology\b"), "btech"),
    (re.compile(r"\bb\.?\s*tech\.?\b"), "btech"),
    (re.compile(r"\bbachelor\s+of\s+engineering\b"), "be"),
    (re.compile(r"\bb\.?\s*e\.?(?=\s|$|[,/()-])"), "be"),
    (re.compile(r"\bbachelor\s+of\s+science\b"), "bsc"),
    (re.compile(r"\bb\.?\s*sc\.?\b"), "bsc"),
    (re.compile(r"\bbachelor\s+of\s+computer\s+applications?\b"), "bca"),
    (re.compile(r"\bb\.?\s*c\.?\s*a\.?\b"), "bca"),
    (re.compile(r"\bmaster\s+of\s+computer\s+applications?\b"), "mca"),
    (re.compile(r"\bm\.?\s*c\.?\s*a\.?\b"), "mca"),
    (re.compile(r"\bmaster\s+of\s+technology\b"), "mtech"),
    (re.compile(r"\bm\.?\s*tech\.?\b"), "mtech"),
    (re.compile(r"\bmaster\s+of\s+engineering\b"), "me"),
    (re.compile(r"\bm\.?\s*e\.?(?=\s|$|[,/()-])"), "me"),
    (re.compile(r"\bmaster\s+of\s+science\b"), "msc"),
    (re.compile(r"\bm\.?\s*sc\.?\b"), "msc"),
    (re.compile(r"\bmaster\s+of\s+business\s+administration\b"), "mba"),
    (re.compile(r"\bm\.?\s*b\.?\s*a\.?\b"), "mba"),
]

EQUIVALENT_DEGREES = {
    "btech": {"btech", "be"},
    "be": {"btech", "be"},
    "mtech": {"mtech", "me"},
    "me": {"mtech", "me"},
}

SPECIALIZATION_ALIASES = [
    (re.compile(r"\bcomputer\s+science\s+(?:and|&)\s+engineering\b"), "computer science"),
    (re.compile(r"\bcomputer\s+science\b"), "computer science"),
    (re.compile(r"\bcse\b"), "computer science"),
    (re.compile(r"\bcs\b"), "computer science"),
    (re.compile(r"\binformation\s+technology\b"), "information technology"),
    (re.compile(r"\bit\b"), "information technology"),
    (re.compile(r"\belectronics\s+(?:and|&)\s+communication(?:\s+engineering)?\b"), "electronics"),
    (re.compile(r"\bece\b"), "electronics"),
    (re.compile(r"\belectrical\s+(?:and|&)\s+electronics(?:\s+engineering)?\b"), "electrical"),
    (re.compile(r"\belectrical(?:\s+engineering)?\b"), "electrical"),
    (re.compile(r"\beee\b"), "electrical"),
    (re.compile(r"\bmechanical(?:\s+engineering)?\b"), "mechanical"),
    (re.compile(r"\bmech\b"), "mechanical"),
    (re.compile(r"\bcivil(?:\s+engineering)?\b"), "civil"),
    (re.compile(r"\bdata\s+science\b"), "data science"),
    (re.compile(r"\bartificial\s+intelligence\b"), "artificial intelligence"),
    (re.compile(r"\bfinance\b"), "finance"),
    (re.compile(r"\bmarketing\b"), "marketing"),
]


def _clean_text(value):
    if value is None or isinstance(value, bool):
        return ""
    if not isinstance(value, str):
        return ""
    return re.sub(r"\s+", " ", value).strip().lower()


def _to_item_list(value):
    if value is None or isinstance(value, bool):
        return []
    if isinstance(value, str):
        cleaned = _clean_text(value)
        return [cleaned] if cleaned else []
    if isinstance(value, (list, tuple, set)):
        items = []
        for entry in value:
            cleaned = _clean_text(entry)
            if cleaned:
                items.append(cleaned)
        return items
    return []


def _parse_qualification(value):
    """Extract canonical degree code and optional specialization from a qualification string."""
    cleaned = _clean_text(value)
    if not cleaned:
        return None, ""

    degree = None
    remainder = cleaned
    for pattern, canonical in DEGREE_PATTERNS:
        match = pattern.search(cleaned)
        if match:
            degree = canonical
            remainder = (cleaned[: match.start()] + " " + cleaned[match.end() :]).strip()
            break

    remainder = re.sub(r"[()\-:,/]", " ", remainder)
    remainder = re.sub(r"\b(in|of|with|and|honors|hons|degree)\b", " ", remainder)
    remainder = re.sub(r"\s+", " ", remainder).strip()

    specialization = ""
    if remainder:
        for pattern, canonical in SPECIALIZATION_ALIASES:
            if pattern.search(remainder):
                specialization = canonical
                break
        if not specialization:
            specialization = remainder

    return degree, specialization


def normalize_qualification(value):
    """Normalize a degree/qualification string to a canonical readable representation."""
    degree, specialization = _parse_qualification(value)
    if degree and specialization:
        return f"{degree} {specialization}"
    if degree:
        return degree
    return specialization


def _degrees_match(req_degree, cand_degree):
    if not req_degree or not cand_degree:
        return False
    if req_degree == cand_degree:
        return True
    return cand_degree in EQUIVALENT_DEGREES.get(req_degree, set())


def _entry_matches(req_entry, cand_entry):
    req_degree, req_spec = _parse_qualification(req_entry)
    cand_degree, cand_spec = _parse_qualification(cand_entry)

    if req_degree and cand_degree:
        if not _degrees_match(req_degree, cand_degree):
            return False
        if req_spec:
            return req_spec == cand_spec
        return True

    req_norm = normalize_qualification(req_entry)
    cand_norm = normalize_qualification(cand_entry)
    return bool(req_norm and cand_norm and req_norm == cand_norm)


def compute_education_relevance(required_qualifications, candidate_education):
    """Score candidate education against required qualifications (0.0 to 1.0)."""
    req_items = _to_item_list(required_qualifications)
    if not req_items:
        return 1.0

    cand_items = _to_item_list(candidate_education)
    if not cand_items:
        return 0.5

    for req_entry in req_items:
        for cand_entry in cand_items:
            if _entry_matches(req_entry, cand_entry):
                return 1.0

    return 0.0
