import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CalendarDays, MapPin, Search } from 'lucide-react';
import api from '../services/api';

const EXPERIENCE_OPTIONS = ['', 'Fresher', '0-1 years', '1-3 years', '3-5 years', '5+ years'];
const EMPLOYMENT_OPTIONS = ['', 'Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODE_OPTIONS = ['', 'Onsite', 'Remote', 'Hybrid'];

export default function JobOpenings() {
  const [jobs, setJobs] = useState([]);
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, per_page: 9 };
      if (q.trim()) params.q = q.trim();
      if (location.trim()) params.location = location.trim();
      if (experience) params.experience_level = experience;
      if (employmentType) params.employment_type = employmentType;
      if (workMode) params.work_mode = workMode;

      const res = await api.get('/jobs', { params });
      setJobs(res.data?.jobs || []);
      setTotalPages(Math.max(1, res.data?.pagination?.total_pages || 1));
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load job openings.');
    } finally {
      setLoading(false);
    }
  }, [page, q, location, experience, employmentType, workMode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadJobs();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadJobs]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Job Openings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse active roles published by verified companies and apply directly.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, company, or skills..."
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <input
          type="text"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by location..."
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />

        <select
          value={experience}
          onChange={(e) => {
            setExperience(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">All Experience</option>
          {EXPERIENCE_OPTIONS.filter(Boolean).map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={employmentType}
            onChange={(e) => {
              setEmploymentType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-input bg-background px-2 py-2 text-sm"
          >
            <option value="">All Types</option>
            {EMPLOYMENT_OPTIONS.filter(Boolean).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>

          <select
            value={workMode}
            onChange={(e) => {
              setWorkMode(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-input bg-background px-2 py-2 text-sm"
          >
            <option value="">All Modes</option>
            {WORK_MODE_OPTIONS.filter(Boolean).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-xl border border-border bg-muted/40" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No active job openings match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{job.title}</h2>
                    <p className="mt-0.5 text-sm font-medium text-muted-foreground">
                      {job.company_name}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFC845]/20 px-2.5 py-0.5 text-xs font-semibold text-[#13203B] dark:text-[#FFC845]">
                    {job.work_mode}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {job.location}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5" /> {job.experience_level} • {job.employment_type}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" /> Deadline: {job.application_deadline}
                  </p>
                  {(job.min_salary || job.max_salary) && (
                    <p className="font-medium text-foreground">
                      Salary: {job.min_salary ?? '—'} – {job.max_salary ?? '—'}
                    </p>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                  <strong>Skills:</strong> {job.required_skills}
                </p>
              </div>

              <div className="mt-4 border-t border-border pt-3">
                <Link
                  to={`/jobs/${job.id}`}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-[#13203B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1e325c]"
                >
                  View & Apply
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
