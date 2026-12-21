import re

GENERIC_TITLE_WORDS = {
    "developer",
    "engineer",
    "senior",
    "junior",
    "lead",
    "software",
    "job",
    "role",
}


def extract_role_keywords(title):
    """Extract meaningful non-generic keywords from a job title."""
    if not title:
        return set()
    tokens = re.findall(r"[a-zA-Z0-9]+", str(title).lower())
    return {t for t in tokens if len(t) > 1 and t not in GENERIC_TITLE_WORDS}


def compute_role_relevance(job_title, summary, normalized_skills):
    """Conservatively score role relevance (0.0 to 1.0) using non-generic title keywords."""
    keywords = extract_role_keywords(job_title)
    if not keywords:
        return 0.5

    profile_text = f"{summary or ''} {' '.join(normalized_skills or [])}".lower()
    if not profile_text.strip():
        return 0.0

    hits = sum(
        1 for kw in keywords if re.search(r"(?<!\w)" + re.escape(kw) + r"(?!\w)", profile_text)
    )
    return min(1.0, hits / len(keywords))
