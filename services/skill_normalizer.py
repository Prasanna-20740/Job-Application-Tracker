SKILL_ALIASES = {
    "js": "JavaScript",
    "reactjs": "React",
    "node": "Node.js",
    "postgres": "PostgreSQL",
    "mongo": "MongoDB",
    "html5": "HTML",
    "css3": "CSS",
    "pytest": "Pytest",
}


def normalize_skill(skill):
    """Normalize a single skill name to its canonical display form."""
    if skill is None:
        return ""
    text = str(skill).strip()
    if not text:
        return ""
    return SKILL_ALIASES.get(text.lower(), text)


def normalize_skills(skills):
    """Normalize a list of skills, removing case-insensitive duplicates."""
    if not isinstance(skills, list):
        return []
    seen = set()
    result = []
    for item in skills:
        canonical = normalize_skill(item)
        if canonical and canonical.lower() not in seen:
            seen.add(canonical.lower())
            result.append(canonical)
    return result
