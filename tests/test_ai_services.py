from datetime import date, timedelta

from app import Job, JobAnalysis, JobMatch, Role, UserResumeAnalysis
from services.ai_job_analyzer import analyze_and_store_job, analyze_job, parse_experience_range
from services.ai_resume_analyzer import analyze_and_store_resume, analyze_resume_text, redact_pii
from services.job_matching_service import compute_and_store_match, compute_job_match


def test_redact_pii_and_fallback_resume_analyzer():
    raw = "Contact: alice@example.com or +91 9876543210. Skills: Python, Flask, React. 2 years experience. B.Tech"
    cleaned = redact_pii(raw)
    assert "alice@example.com" not in cleaned
    assert "9876543210" not in cleaned

    result = analyze_resume_text(raw, api_key="")
    assert result["provider"] == "fallback"
    assert "Python" in result["technical_skills"]
    assert "Flask" in result["technical_skills"]
    assert result["experience"]["estimated_years"] == 2.0
    assert "B.Tech" in result["education"]


def test_parse_experience_range_and_job_analyzer():
    assert parse_experience_range("Fresher") == (0.0, 1.0)
    assert parse_experience_range("1-3 years") == (1.0, 3.0)
    assert parse_experience_range("5+ years") == (5.0, None)


def test_end_to_end_services_and_matching(db, factories):
    user = factories["user"].create(role=Role.USER)
    hr_user = factories["user"].create(role=Role.HR, approval_status="APPROVED")
    db.session.flush()

    job = Job(
        hr_user_id=hr_user.id,
        company_name="TechCo",
        title="Python Backend Developer",
        description="Build Flask APIs with Redis and Docker.",
        required_skills="Python, Flask, PostgreSQL",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Remote",
        location="Chennai",
        vacancies=2,
        application_deadline=date.today() + timedelta(days=10),
        status="PUBLISHED",
        qualification="B.Tech",
    )
    db.session.add(job)
    db.session.flush()

    ra = analyze_and_store_resume(
        db=db,
        UserResumeAnalysis=UserResumeAnalysis,
        user_id=user.id,
        resume_path=f"uploads/u{user.id}_cv.pdf",
        resume_hash="b" * 64,
        resume_text="Python Backend Developer with 2 years experience in Python, Flask, Docker. B.Tech CSE.",
    )
    assert ra.status == "COMPLETED"

    ja = analyze_and_store_job(db, JobAnalysis, job)
    assert ja.status == "COMPLETED"
    assert "Python" in ja.required_skills_json
    assert "Docker" in ja.preferred_skills_json

    match = compute_and_store_match(db, JobMatch, user.id, job, ra, ja)
    assert 0 <= match.score <= 100
    assert "Python" in match.matched_skills_json
    assert "Flask" in match.matched_skills_json
    assert "PostgreSQL" in match.missing_skills_json
    assert "weights" in match.explanation_json

    # Idempotency check
    match2 = compute_and_store_match(db, JobMatch, user.id, job, ra, ja)
    assert match2.id == match.id


def _make_resume_ns(skills=None, summary="", years=0.0, education=None):
    from types import SimpleNamespace

    return SimpleNamespace(
        skills_json=skills if skills is not None else [],
        summary=summary,
        experience_json={"estimated_years": years},
        education_json=education if education is not None else [],
    )


def _make_job_ns(title="Python Developer", work_mode="Onsite", location="Chennai"):
    from types import SimpleNamespace

    return SimpleNamespace(title=title, work_mode=work_mode, location=location)


def _make_job_analysis_ns(required_skills=None, min_exp=0.0, qualifications=None):
    from types import SimpleNamespace

    return SimpleNamespace(
        required_skills_json=required_skills if required_skills is not None else [],
        min_experience_years=min_exp,
        qualification_json=qualifications if qualifications is not None else [],
    )


def test_match_all_required_skills_and_remote_scoring():
    ra = _make_resume_ns(skills=["Python", "Flask"], summary="Python Developer", years=3.0, education=["B.Tech"])
    ja = _make_job_analysis_ns(required_skills=["python", "flask"], min_exp=2.0, qualifications=["B.Tech"])
    job = _make_job_ns(title="Python Developer", work_mode="Remote", location="Bengaluru")

    res = compute_job_match(ra, ja, job, preferred_location="Chennai")
    assert res["matched_skills"] == ["python", "flask"]
    assert res["missing_skills"] == []
    assert res["explanation"]["skills_score"] == 100.0
    assert res["explanation"]["role_score"] == 100.0
    assert res["explanation"]["experience_score"] == 100.0
    assert res["explanation"]["location_score"] == 100.0
    assert res["explanation"]["education_score"] == 100.0
    assert res["score"] == 100.0


def test_match_no_required_skills_and_no_skills_matched():
    ra_empty = _make_resume_ns(skills=[], summary="Developer", years=1.0, education=["B.Tech"])
    ja_none = _make_job_analysis_ns(required_skills=[], min_exp=0.0, qualifications=[])
    job = _make_job_ns(title="Developer", work_mode="Remote", location="Remote")

    res_none = compute_job_match(ra_empty, ja_none, job)
    assert res_none["explanation"]["skills_score"] == 100.0
    assert 0.0 <= res_none["score"] <= 100.0

    ja_req = _make_job_analysis_ns(required_skills=["Java", "Spring"], min_exp=2.0, qualifications=["MCA"])
    res_miss = compute_job_match(ra_empty, ja_req, job)
    assert res_miss["matched_skills"] == []
    assert res_miss["missing_skills"] == ["Java", "Spring"]
    assert res_miss["explanation"]["skills_score"] == 0.0
    assert res_miss["explanation"]["education_score"] == 0.0
    assert 0.0 <= res_miss["score"] <= 100.0


def test_match_preferred_location_match_and_mismatch():
    ra = _make_resume_ns(skills=["Python"], summary="Backend", years=2.0, education=[])
    ja = _make_job_analysis_ns(required_skills=["Python"], min_exp=1.0, qualifications=["B.Tech"])
    job = _make_job_ns(title="Backend Engineer", work_mode="Onsite", location="Chennai, India")

    matched = compute_job_match(ra, ja, job, preferred_location="Chennai")
    assert matched["explanation"]["location_score"] == 100.0
    assert matched["explanation"]["education_score"] == 50.0  # missing education data is neutral (0.5)

    mismatched = compute_job_match(ra, ja, job, preferred_location="Mumbai")
    assert mismatched["explanation"]["location_score"] == 50.0
    assert matched["score"] > mismatched["score"]


def test_match_fresher_vs_experienced_job_and_score_bounds():
    ra = _make_resume_ns(skills=["Python"], summary="Python", years=0.0, education=["B.Sc"])
    ja = _make_job_analysis_ns(required_skills=["Python"], min_exp=4.0, qualifications=["B.Sc"])
    job = _make_job_ns(title="Senior Python", work_mode="Onsite", location="Delhi")

    res = compute_job_match(ra, ja, job, preferred_location="Delhi")
    assert res["explanation"]["experience_score"] == 0.0
    assert res["explanation"]["location_score"] == 100.0
    assert res["explanation"]["education_score"] == 100.0
    assert 0.0 <= res["score"] <= 100.0


def test_skill_normalizer_aliases_duplicates_and_unknowns():
    from services.skill_normalizer import normalize_skill, normalize_skills

    assert normalize_skill("js") == "JavaScript"
    assert normalize_skill("JS") == "JavaScript"
    assert normalize_skill("ReactJS") == "React"
    assert normalize_skill("reactjs") == "React"
    assert normalize_skill("Node") == "Node.js"
    assert normalize_skill("Postgres") == "PostgreSQL"
    assert normalize_skill("Mongo") == "MongoDB"
    assert normalize_skill("HTML5") == "HTML"
    assert normalize_skill("CSS3") == "CSS"
    assert normalize_skill("PyTest") == "Pytest"
    assert normalize_skill("pytest") == "Pytest"
    assert normalize_skill("  CustomTool  ") == "CustomTool"

    deduped = normalize_skills(["JS", "JavaScript", "ReactJS", "React", "  Rust  ", "mongo", "MongoDB"])
    assert deduped == ["JavaScript", "React", "Rust", "MongoDB"]


def test_match_alias_skills_js_and_reactjs():
    ra = _make_resume_ns(skills=["JS", "ReactJS"], summary="Frontend Developer", years=2.0, education=["B.Tech"])
    ja = _make_job_analysis_ns(required_skills=["JavaScript", "React"], min_exp=1.0, qualifications=["B.Tech"])
    job = _make_job_ns(title="Frontend Developer", work_mode="Remote", location="Chennai")

    res = compute_job_match(ra, ja, job)
    assert res["matched_skills"] == ["JavaScript", "React"]
    assert res["missing_skills"] == []
    assert res["explanation"]["skills_score"] == 100.0
    assert res["score"] == 100.0


def test_role_relevance_scoring_and_generic_titles():
    # React Developer vs React skills and frontend summary
    ra_react = _make_resume_ns(skills=["React", "JavaScript"], summary="Frontend developer building SPAs", years=2.0, education=["B.Tech"])
    ja_react = _make_job_analysis_ns(required_skills=["React"], min_exp=1.0, qualifications=["B.Tech"])
    res_react = compute_job_match(ra_react, ja_react, _make_job_ns(title="React Developer", work_mode="Remote"))
    assert res_react["explanation"]["role_score"] == 100.0
    assert 0.0 <= res_react["score"] <= 100.0

    # Python Backend Developer vs Python/Flask skills
    ra_py = _make_resume_ns(skills=["Python", "Flask"], summary="Backend APIs", years=2.0, education=["B.Tech"])
    ja_py = _make_job_analysis_ns(required_skills=["Python"], min_exp=1.0, qualifications=["B.Tech"])
    res_py = compute_job_match(ra_py, ja_py, _make_job_ns(title="Python Backend Developer", work_mode="Remote"))
    assert res_py["explanation"]["role_score"] == 100.0

    # Unrelated role: Data Scientist vs React-only resume
    res_unrelated = compute_job_match(ra_react, ja_react, _make_job_ns(title="Data Scientist", work_mode="Remote"))
    assert res_unrelated["explanation"]["role_score"] == 0.0

    # Generic-only title: Senior Developer -> neutral 50.0
    res_generic = compute_job_match(ra_react, ja_react, _make_job_ns(title="Senior Developer", work_mode="Remote"))
    assert res_generic["explanation"]["role_score"] == 50.0

    # Empty title -> neutral 50.0
    res_empty = compute_job_match(ra_react, ja_react, _make_job_ns(title="", work_mode="Remote"))
    assert res_empty["explanation"]["role_score"] == 50.0
    assert 0.0 <= res_empty["score"] <= 100.0


def test_experience_scoring_fresher_and_ranges():
    job = _make_job_ns(title="Python Developer", work_mode="Remote")

    # Fresher candidate applying to fresher job (0-1 years)
    ra_fresher = _make_resume_ns(skills=["Python"], summary="Python", years=0.0, education=["B.Tech"])
    ja_fresher = _make_job_analysis_ns(required_skills=["Python"], min_exp=0.0, qualifications=["B.Tech"])
    res_fresher = compute_job_match(ra_fresher, ja_fresher, job)
    assert res_fresher["explanation"]["experience_score"] == 100.0
    assert 0.0 <= res_fresher["score"] <= 100.0

    # Fresher applying to 1-3 years job (explicit zero years)
    ja_mid = _make_job_analysis_ns(required_skills=["Python"], min_exp=2.0, qualifications=["B.Tech"])
    res_explicit_zero = compute_job_match(ra_fresher, ja_mid, job)
    assert res_explicit_zero["explanation"]["experience_score"] == 0.0

    # Candidate below positive minimum gets proportional score
    ra_one = _make_resume_ns(skills=["Python"], summary="Python", years=1.0, education=["B.Tech"])
    res_partial = compute_job_match(ra_one, ja_mid, job)
    assert res_partial["explanation"]["experience_score"] == 50.0

    # Candidate meeting minimum experience
    ra_two = _make_resume_ns(skills=["Python"], summary="Python", years=2.0, education=["B.Tech"])
    res_exact = compute_job_match(ra_two, ja_mid, job)
    assert res_exact["explanation"]["experience_score"] == 100.0

    # Candidate exceeding maximum experience range is not penalized
    ra_senior = _make_resume_ns(skills=["Python"], summary="Python", years=8.0, education=["B.Tech"])
    res_over = compute_job_match(ra_senior, ja_mid, job)
    assert res_over["explanation"]["experience_score"] == 100.0
    assert 0.0 <= res_over["score"] <= 100.0


def test_experience_scoring_missing_and_invalid_values():
    from types import SimpleNamespace

    job = _make_job_ns(title="Python Developer", work_mode="Remote")
    ja = _make_job_analysis_ns(required_skills=["Python"], min_exp=2.0, qualifications=["B.Tech"])

    # Missing experience information -> neutral 50.0
    for missing_exp in (None, {}, {"estimated_years": None}):
        ra_missing = SimpleNamespace(
            skills_json=["Python"],
            summary="Python",
            experience_json=missing_exp,
            education_json=["B.Tech"],
        )
        res = compute_job_match(ra_missing, ja, job)
        assert res["explanation"]["experience_score"] == 50.0
        assert 0.0 <= res["score"] <= 100.0

    # Invalid / negative experience values -> safe neutral 50.0
    for invalid_exp in ({"estimated_years": -3}, {"estimated_years": "abc"}, {"estimated_years": True}):
        ra_invalid = SimpleNamespace(
            skills_json=["Python"],
            summary="Python",
            experience_json=invalid_exp,
            education_json=["B.Tech"],
        )
        res = compute_job_match(ra_invalid, ja, job)
        assert res["explanation"]["experience_score"] == 50.0
        assert 0.0 <= res["score"] <= 100.0

    # Invalid or missing min_experience_years on job -> safe neutral 50.0
    ra_valid = _make_resume_ns(skills=["Python"], summary="Python", years=2.0, education=["B.Tech"])
    for invalid_min in (None, -1.0, "bad"):
        ja_invalid = _make_job_analysis_ns(required_skills=["Python"], min_exp=invalid_min, qualifications=["B.Tech"])
        res = compute_job_match(ra_valid, ja_invalid, job)
        assert res["explanation"]["experience_score"] == 50.0
        assert 0.0 <= res["score"] <= 100.0


def test_location_matcher_normalization_and_relevance():
    from services.location_matcher import compute_location_relevance, normalize_location

    assert normalize_location("  Bangalore ,  India  ") == "bengaluru, india"
    assert normalize_location("Bombay") == "mumbai"
    assert normalize_location("Madras") == "chennai"
    assert normalize_location("NYC") == "new york"
    assert normalize_location(None) == ""

    # Exact & case-insensitive match
    assert compute_location_relevance("Chennai, India", "Onsite", "Chennai") == 1.0
    assert compute_location_relevance("  chennai , india ", "Onsite", "  CHENNAI ") == 1.0

    # Multiple preferred cities
    assert compute_location_relevance("Hyderabad, India", "Onsite", ["Chennai", "Hyderabad"]) == 1.0
    assert compute_location_relevance("Pune, India", "Onsite", ["Chennai", "Hyderabad"]) == 0.5

    # City aliases
    assert compute_location_relevance("Bengaluru, India", "Onsite", "Bangalore") == 1.0
    assert compute_location_relevance("Mumbai", "Hybrid", "Bombay") == 1.0
    assert compute_location_relevance("Chennai", "Onsite", "Madras") == 1.0

    # Different cities
    assert compute_location_relevance("Chennai, India", "Onsite", "Mumbai") == 0.5

    # Remote jobs are location-independent (even with missing job location or different preferred city)
    assert compute_location_relevance("Bengaluru", "Remote", "Chennai") == 1.0
    assert compute_location_relevance("", "Remote", "Chennai") == 1.0
    assert compute_location_relevance(None, "remote", None) == 1.0

    # Hybrid & On-site jobs use actual job location
    assert compute_location_relevance("Pune", "Hybrid", "Pune") == 1.0
    assert compute_location_relevance("Pune", "Hybrid", "Delhi") == 0.5
    assert compute_location_relevance("Delhi", "On-site", "Delhi") == 1.0
    assert compute_location_relevance("Delhi", "On-site", "Kolkata") == 0.5

    # Missing preferred location -> neutral 0.7
    assert compute_location_relevance("Chennai", "Onsite", None) == 0.7
    assert compute_location_relevance("Chennai", "Onsite", "") == 0.7
    assert compute_location_relevance("Chennai", "Onsite", []) == 0.7

    # Missing job location (non-Remote) -> neutral 0.7
    assert compute_location_relevance(None, "Onsite", "Chennai") == 0.7
    assert compute_location_relevance("", "Hybrid", "Chennai") == 0.7

    # Partial-name false positives must not match
    assert compute_location_relevance("New York", "Onsite", "York") == 0.5
    assert compute_location_relevance("Chennai", "Onsite", "Chen") == 0.5
    assert compute_location_relevance("Jaipur", "Onsite", "Puri") == 0.5
    assert compute_location_relevance("Hyderabad", "Onsite", "bad") == 0.5


def test_education_matcher_aliases_specializations_and_edge_cases():
    from services.education_matcher import compute_education_relevance, normalize_qualification

    # Normalization of common degree aliases
    assert normalize_qualification("B.Tech") == "btech"
    assert normalize_qualification("BTech") == "btech"
    assert normalize_qualification("B.E.") == "be"
    assert normalize_qualification("BE") == "be"
    assert normalize_qualification("B.Sc") == "bsc"
    assert normalize_qualification("BSc") == "bsc"
    assert normalize_qualification("BCA") == "bca"
    assert normalize_qualification("MCA") == "mca"
    assert normalize_qualification("M.Tech") == "mtech"
    assert normalize_qualification("MTech") == "mtech"
    assert normalize_qualification("M.E.") == "me"
    assert normalize_qualification("ME") == "me"
    assert normalize_qualification("M.Sc") == "msc"
    assert normalize_qualification("MSc") == "msc"
    assert normalize_qualification("MBA") == "mba"

    # Exact degree match
    assert compute_education_relevance(["B.Tech"], ["B.Tech"]) == 1.0
    assert compute_education_relevance(["MCA"], ["MCA"]) == 1.0

    # Degree aliases
    assert compute_education_relevance(["B.Tech"], ["BTech"]) == 1.0
    assert compute_education_relevance(["B.Sc"], ["BSc"]) == 1.0
    assert compute_education_relevance(["M.Tech"], ["MTech"]) == 1.0

    # Equivalent degree descriptions (conservative)
    assert compute_education_relevance(["Bachelor of Technology"], ["B.E."]) == 1.0
    assert compute_education_relevance(["M.Tech"], ["Master of Engineering"]) == 1.0

    # Relevant specialization match
    assert compute_education_relevance(["B.Tech in Computer Science"], ["BTech CSE"]) == 1.0
    assert compute_education_relevance(["B.Tech"], ["B.Tech CSE"]) == 1.0

    # Unrelated specialization must not match
    assert compute_education_relevance(["B.Tech in Computer Science"], ["B.Tech Mechanical"]) == 0.0
    assert compute_education_relevance(["B.Tech CSE"], ["B.Tech"]) == 0.0

    # Different qualification levels must not match
    assert compute_education_relevance(["M.Tech"], ["B.Tech"]) == 0.0
    assert compute_education_relevance(["MBA"], ["BCA"]) == 0.0

    # Missing candidate education -> neutral 0.5
    assert compute_education_relevance(["B.Tech"], []) == 0.5
    assert compute_education_relevance(["B.Tech"], None) == 0.5

    # Missing required qualification -> 1.0
    assert compute_education_relevance([], ["B.Tech"]) == 1.0
    assert compute_education_relevance(None, []) == 1.0

    # Empty, string, and invalid values handled safely
    assert compute_education_relevance("B.Tech", "BTech") == 1.0
    assert compute_education_relevance("", "B.Tech") == 1.0
    assert compute_education_relevance([123, None, ""], ["B.Tech"]) == 1.0
    assert compute_education_relevance(["B.Tech"], [123, True, ""]) == 0.5


def test_unified_candidate_matching_manual_resume_and_combined():
    from types import SimpleNamespace
    from services.job_matching_service import (
        build_candidate_profile,
        compute_job_match_for_candidate,
        generate_candidate_version,
    )

    job = _make_job_ns(title="Python Backend Developer", work_mode="Onsite", location="Chennai, India")
    ja = _make_job_analysis_ns(required_skills=["Python", "Flask", "React"], min_exp=2.0, qualifications=["B.Tech"])

    # Manual profile only
    pp = SimpleNamespace(
        id=10,
        technical_skills=["JS", "ReactJS", "React"],
        degree="B.Tech",
        department="Computer Science",
        experience_years=2.0,
        preferred_role="Python Backend Developer",
        preferred_location=["Chennai"],
        work_mode=["Onsite"],
    )
    manual = build_candidate_profile(professional_profile=pp)
    assert manual["skills"] == ["JavaScript", "React"]
    assert manual["experience_years"] == 2.0
    assert manual["resume_analysis_id"] is None
    assert manual["professional_profile_id"] == 10
    manual_res = compute_job_match_for_candidate(manual, ja, job)
    assert "React" in manual_res["matched_skills"]
    assert "Python" in manual_res["missing_skills"]
    assert manual_res["explanation"]["location_score"] == 100.0
    assert len(manual_res["candidate_version"]) == 64

    # Resume analysis only
    ra = _make_resume_ns(skills=["Python", "Flask", "react"], summary="Backend APIs", years=3.0, education=["BTech"])
    ra.id = 20
    ra.certifications_json = ["AWS CCP"]
    resume_only = build_candidate_profile(resume_analysis=ra)
    assert resume_only["resume_analysis_id"] == 20
    assert resume_only["professional_profile_id"] is None
    resume_res = compute_job_match_for_candidate(resume_only, ja, job)
    assert resume_res["explanation"]["skills_score"] == 100.0

    # Combined profile + resume (deduplicates React across both)
    combined = build_candidate_profile(resume_analysis=ra, professional_profile=pp)
    assert [s.lower() for s in combined["skills"]].count("react") == 1
    assert combined["resume_analysis_id"] == 20
    assert combined["professional_profile_id"] == 10
    combined_res = compute_job_match_for_candidate(combined, ja, job)
    assert combined_res["explanation"]["skills_score"] == 100.0
    assert combined_res["score"] == 100.0

    # Missing education / experience stay neutral (not zero)
    sparse_pp = SimpleNamespace(
        id=11,
        technical_skills=["Python"],
        degree=None,
        department=None,
        experience_years=None,
        preferred_role=None,
        preferred_location=[],
        work_mode=[],
    )
    sparse = build_candidate_profile(professional_profile=sparse_pp)
    assert sparse["experience_years"] is None
    sparse_res = compute_job_match_for_candidate(sparse, ja, job)
    assert sparse_res["explanation"]["experience_score"] == 50.0
    assert sparse_res["explanation"]["education_score"] == 50.0

    # Identical normalized input -> identical candidate_version; changed -> new version
    v1 = generate_candidate_version(build_candidate_profile(professional_profile=pp))
    v2 = generate_candidate_version(build_candidate_profile(professional_profile=pp))
    assert v1 == v2

    pp_changed = SimpleNamespace(**{**pp.__dict__, "technical_skills": ["Python", "React"]})
    v3 = generate_candidate_version(build_candidate_profile(professional_profile=pp_changed))
    assert v3 != v1
