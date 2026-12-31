import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  UserRound,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';
import { Button } from '@/components/ui/button';
import JobDetailsModal from '../components/jobs/JobDetailsModal';

const SCORE_STYLE = (score) => {
  if (score >= 75) {
    return {
      ring: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      label: 'Strong Match',
      dot: 'bg-emerald-500',
    };
  }
  if (score >= 50) {
    return {
      ring: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      label: 'Good Match',
      dot: 'bg-amber-500',
    };
  }
  return {
    ring: 'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    label: 'Partial Match',
    dot: 'bg-slate-400',
  };
};

const BREAKDOWN_ITEMS = [
  { key: 'skills_score', label: 'Skills', weight: '50%', bar: 'bg-blue-500' },
  { key: 'role_score', label: 'Role', weight: '20%', bar: 'bg-indigo-500' },
  { key: 'experience_score', label: 'Experience', weight: '15%', bar: 'bg-amber-500' },
  { key: 'location_score', label: 'Location', weight: '10%', bar: 'bg-emerald-500' },
  { key: 'education_score', label: 'Education', weight: '5%', bar: 'bg-violet-500' },
];

export default function RecommendedJobs() {
  const [status, setStatus] = useState('NONE');
  const [analysis, setAnalysis] = useState(null);
  const [resumeInfo, setResumeInfo] = useState(null);
  const [completion, setCompletion] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [matchFilter, setMatchFilter] = useState('ALL');
  const [workModeFilter, setWorkModeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('SCORE');
  const [selectedRec, setSelectedRec] = useState(null);

  const reloadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [statusRes, recRes, compRes] = await Promise.all([
        api.get('/ai/resume/status'),
        api.get('/ai/recommended-jobs', { params: { page, per_page: 10 } }),
        api.get('/user/professional-profile/completion').catch(() => ({ data: null })),
      ]);

      setStatus(statusRes.data?.status || 'NONE');
      setAnalysis(statusRes.data?.analysis || null);
      setRecommendations(recRes.data?.recommendations || []);
      setPagination(recRes.data?.pagination || { page: 1, pages: 1, total: 0 });
      if (compRes?.data) setCompletion(compRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load AI job recommendations.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page]);

  // Load resume metadata once on mount
  useEffect(() => {
    let active = true;
    async function loadResume() {
      try {
        const resumeRes = await api.get('/user/resume');
        if (active) setResumeInfo(resumeRes.data?.resume || null);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Failed to load resume information.');
        }
      }
    }
    loadResume();
    return () => {
      active = false;
    };
  }, []);

  // Load AI status, profile completion, and recommendations whenever page changes
  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [statusRes, recRes, compRes] = await Promise.all([
          api.get('/ai/resume/status'),
          api.get('/ai/recommended-jobs', { params: { page, per_page: 10 } }),
          api.get('/user/professional-profile/completion').catch(() => ({ data: null })),
        ]);
        if (!active) return;
        setStatus(statusRes.data?.status || 'NONE');
        setAnalysis(statusRes.data?.analysis || null);
        setRecommendations(recRes.data?.recommendations || []);
        setPagination(recRes.data?.pagination || { page: 1, pages: 1, total: 0 });
        if (compRes?.data) setCompletion(compRes.data);
        setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Failed to load AI job recommendations.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [page]);

  // Automatic polling while resume analysis is PENDING or PROCESSING
  useEffect(() => {
    if (status !== 'PENDING' && status !== 'PROCESSING') return undefined;
    const timer = setInterval(async () => {
      try {
        const [statusRes, recRes] = await Promise.all([
          api.get('/ai/resume/status'),
          api.get('/ai/recommended-jobs', { params: { page, per_page: 10 } }),
        ]);
        const nextStatus = statusRes.data?.status || 'NONE';
        setStatus(nextStatus);
        setAnalysis(statusRes.data?.analysis || null);
        setRecommendations(recRes.data?.recommendations || []);
        setPagination(recRes.data?.pagination || { page: 1, pages: 1, total: 0 });
        if (nextStatus === 'COMPLETED') {
          toast.success('Resume analysis complete! Recommendations updated.');
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [status, page]);

  async function handleUploadResume(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/user/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResumeInfo({
        has_resume: true,
        resume_path: res.data?.resume_path,
        resume_filename: res.data?.resume_filename,
      });
      setStatus('NONE');
      setAnalysis(null);
      toast.success('Resume uploaded! Click Analyze Resume to generate matches.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload PDF resume.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleAnalyzeResume() {
    if (!resumeInfo?.resume_path) {
      toast.error('Please upload a PDF resume first.');
      return;
    }
    setAnalyzing(true);
    try {
      const response = await api.post('/ai/resume/analyze', {
        resume_path: resumeInfo.resume_path,
      });
      setStatus(response.data?.status || 'PENDING');
      toast.success('Resume analysis queued. Matches will update automatically.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Unable to queue resume analysis.');
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-2xl bg-muted/50" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
      </div>
    );
  }

  const profilePct = completion?.completion_percentage ?? 0;
  const profileComplete = Boolean(completion?.is_complete);
  const isProcessing = status === 'PENDING' || status === 'PROCESSING';
  const topScore = recommendations.reduce(
    (max, item) => Math.max(max, Math.round(item.match?.score || 0)),
    0
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleRecommendations = recommendations
    .filter(({ job, match, already_applied }) => {
      const score = Math.round(match?.score || 0);
      if (matchFilter === 'HIGH' && score < 75) return false;
      if (matchFilter === 'MID' && score < 50) return false;
      if (matchFilter === 'UNAPPLIED' && already_applied) return false;
      if (workModeFilter !== 'ALL') {
        const mode = (job.work_mode || '').trim().toLowerCase().replace('-', '');
        if (mode !== workModeFilter.toLowerCase()) return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        job.title,
        job.company_name,
        job.location,
        ...(match?.matched_skills || []),
        ...(match?.missing_skills || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    })
    .sort((a, b) => {
      if (sortBy === 'SKILLS') {
        return (b.match?.matched_skills?.length || 0) - (a.match?.matched_skills?.length || 0);
      }
      if (sortBy === 'DEADLINE') {
        return String(a.job?.application_deadline || '9999').localeCompare(
          String(b.job?.application_deadline || '9999')
        );
      }
      return (b.match?.score || 0) - (a.match?.score || 0);
    });

  return (
    <div className="space-y-6">
      {/* 1. Simple, Clear Page Header */}
      <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
            <Sparkles className="h-3 w-3" />
            AI Job Matching
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Recommended Jobs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            See which active jobs best fit your skills, profile, and resume — ranked from highest to lowest match.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={reloadAll} className="self-start sm:self-auto">
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
          Refresh Matches
        </Button>
      </div>

      {/* 2. 3-Step Visual Guide */}
      <section aria-label="How matching works" className="grid gap-4 md:grid-cols-3">
        {/* Step 1: Profile */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Step 1 · Profile
              </span>
              {profileComplete ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <UserRound className="h-4 w-4 text-indigo-500" />
              )}
            </div>
            <p className="mt-2 text-lg font-bold tabular-nums text-foreground">{profilePct}% Complete</p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  profileComplete ? 'bg-emerald-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${profilePct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Add your skills, education &amp; preferred city.
            </p>
          </div>
          <Link
            to="/profile"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            {profileComplete ? 'Edit Profile' : 'Complete Profile'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Step 2: Resume */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Step 2 · PDF Resume
              </span>
              {status === 'COMPLETED' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              {isProcessing && <Clock className="h-4 w-4 animate-pulse text-amber-600" />}
              {status === 'FAILED' && <XCircle className="h-4 w-4 text-rose-600" />}
              {status === 'NONE' && <FileText className="h-4 w-4 text-blue-500" />}
            </div>
            <p className="mt-2 truncate text-sm font-bold text-foreground">
              {resumeInfo?.has_resume ? resumeInfo.resume_filename : 'No resume uploaded'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Status: <span className="font-semibold text-foreground">{status}</span>
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium hover:bg-accent">
              <Upload className="h-3 w-3" />
              {uploading ? 'Uploading...' : resumeInfo?.has_resume ? 'Replace' : 'Upload PDF'}
              <input
                type="file"
                accept=".pdf"
                onChange={handleUploadResume}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <Button
              type="button"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={handleAnalyzeResume}
              disabled={analyzing || uploading || isProcessing || !resumeInfo?.resume_path}
            >
              <Sparkles className="mr-1 h-3 w-3" />
              {analyzing ? 'Queueing...' : isProcessing ? 'Analyzing...' : status === 'FAILED' ? 'Retry' : 'Analyze'}
            </Button>
          </div>
        </div>

        {/* Step 3: Results */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Step 3 · Your Matches
              </span>
              <BriefcaseBusiness className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <p className="text-lg font-bold tabular-nums text-foreground">
                {pagination.total} {pagination.total === 1 ? 'Job' : 'Jobs'}
              </p>
              {topScore > 0 && (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Top: {topScore}%
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Click <strong>View &amp; Apply</strong> on any job below to read full details and apply.
            </p>
          </div>
          <Link
            to="/job-openings"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Browse All Openings
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <span>{error}</span>
          <Button type="button" size="sm" variant="destructive" onClick={reloadAll}>
            Retry
          </Button>
        </div>
      )}

      {/* 3. Main Workspace: Sidebar Filters + Ranked Job Feed */}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Left Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Filter className="h-3.5 w-3.5" />
              Filter Matches
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, company, skill..."
                className="w-full rounded-xl border border-input bg-background py-2 pl-8 pr-3 text-xs outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 lg:flex-col">
              {[
                { id: 'ALL', label: 'All Recommendations' },
                { id: 'HIGH', label: 'Strong Match (75%+)' },
                { id: 'MID', label: 'Good Match (50%+)' },
                { id: 'UNAPPLIED', label: 'Not Applied Yet' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setMatchFilter(chip.id)}
                  className={`rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                    matchFilter === chip.id
                      ? 'bg-[#13203B] text-white dark:bg-[#FFC845] dark:text-[#13203B]'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="border-t border-border pt-3">
              <p className="mb-2 text-[11px] font-semibold text-muted-foreground">Work Mode</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'remote', label: 'Remote' },
                  { id: 'hybrid', label: 'Hybrid' },
                  { id: 'onsite', label: 'Onsite' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setWorkModeFilter(m.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      workModeFilter === m.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-border bg-background text-muted-foreground hover:bg-accent'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {analysis?.skills?.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Your Resume Skills
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {analysis.skills.slice(0, 12).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right Column: Ranked Job Feed */}
        <div className="min-w-0 space-y-4">
          {recommendations.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                Showing <strong className="text-foreground">{visibleRecommendations.length}</strong> of{' '}
                <strong className="text-foreground">{recommendations.length}</strong> matches on this page
              </span>
              <div className="flex items-center gap-2">
                <label htmlFor="rec-sort" className="text-xs font-medium">Sort:</label>
                <select
                  id="rec-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-input bg-card px-2.5 py-1 text-xs text-foreground outline-none focus:border-ring"
                >
                  <option value="SCORE">Highest Match</option>
                  <option value="SKILLS">Most Skills Matched</option>
                  <option value="DEADLINE">Earliest Deadline</option>
                </select>
              </div>
            </div>
          )}

          {recommendations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
              <BriefcaseBusiness className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
              <h2 className="text-base font-semibold text-foreground">
                {isProcessing ? 'Analyzing your resume...' : 'No job recommendations yet'}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                {isProcessing
                  ? 'Matches will appear here automatically in a few moments.'
                  : 'Complete Step 1 (Professional Profile) or Step 2 (Upload & Analyze PDF Resume) above to see personalized job matches.'}
              </p>
            </div>
          ) : visibleRecommendations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <p className="text-sm font-semibold text-foreground">No jobs match your current filters</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setSearchQuery('');
                  setMatchFilter('ALL');
                  setWorkModeFilter('ALL');
                }}
              >
                Clear filters
              </Button>
            </div>
          ) : (
            visibleRecommendations.map(({ job, match, already_applied }) => {
              const score = Math.round(match?.score || 0);
              const style = SCORE_STYLE(score);
              const matched = match?.matched_skills || [];
              const missing = match?.missing_skills || [];
              const explanation = match?.explanation || {};

              return (
                <article
                  key={job.id}
                  className="rounded-2xl border border-border bg-card p-5 shadow-xs transition hover:border-blue-500/35 hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    {/* Match Score Badge */}
                    <div
                      className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border ${style.ring}`}
                    >
                      <span className="text-lg font-extrabold leading-none tabular-nums">{score}%</span>
                      <span className="mt-1 text-[9px] font-semibold uppercase tracking-wide">Match</span>
                    </div>

                    {/* Job Details */}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-base font-bold text-foreground">{job.title}</h2>
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                              <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                              {style.label}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm font-medium text-muted-foreground">{job.company_name}</p>
                        </div>

                        {already_applied ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 opacity-85 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Already Applied
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedRec({ job, match, already_applied })}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#13203B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e325c] dark:bg-[#FFC845] dark:text-[#13203B] dark:hover:bg-[#ffd66e]"
                          >
                            View &amp; Apply
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {job.location} ({job.work_mode})
                        </span>
                        {job.experience_level && <span>{job.experience_level}</span>}
                        {job.employment_type && <span>{job.employment_type}</span>}
                        {(job.min_salary || job.max_salary) && (
                          <span>
                            {job.min_salary ? `₹${job.min_salary}` : ''}
                            {job.min_salary && job.max_salary ? '–' : ''}
                            {job.max_salary ? `₹${job.max_salary}` : ''}
                          </span>
                        )}
                      </div>

                      {/* Plain-English Match Summary */}
                      <p className="text-xs text-muted-foreground">
                        {matched.length + missing.length > 0
                          ? `You match ${matched.length} of ${matched.length + missing.length} listed required skills`
                          : 'No specific required skills listed'}
                        {job.work_mode ? ` · ${job.work_mode} opportunity` : ''}
                        {job.application_deadline ? ` · Apply by ${job.application_deadline}` : ''}
                      </p>

                      {/* Matched & Missing Skills */}
                      {(matched.length > 0 || missing.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {matched.map((s) => (
                            <span
                              key={s}
                              className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                            >
                              ✓ {s}
                            </span>
                          ))}
                          {missing.slice(0, 5).map((s) => (
                            <span
                              key={s}
                              className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
                            >
                              + {s}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Why this matches (Compact Breakdown) */}
                      <div className="grid grid-cols-5 gap-2 border-t border-border pt-3">
                        {BREAKDOWN_ITEMS.map(({ key, label, weight, bar }) => {
                          const val = Math.round(explanation[key] ?? 0);
                          return (
                            <div key={key} title={`${label} (${weight}): ${val}%`}>
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="truncate text-muted-foreground">{label}</span>
                                <span className="font-semibold tabular-nums text-foreground">{val}%</span>
                              </div>
                              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                <div className={`h-full rounded-full ${bar}`} style={{ width: `${val}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between pt-2 text-sm">
              <span className="text-muted-foreground">
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <JobDetailsModal
        open={Boolean(selectedRec)}
        jobId={selectedRec?.job?.id}
        initialJob={selectedRec?.job || null}
        match={selectedRec?.match || null}
        alreadyApplied={Boolean(selectedRec?.already_applied)}
        onClose={() => setSelectedRec(null)}
        onApplied={(appliedJobId) => {
          setRecommendations((prev) =>
            prev.map((item) =>
              item.job?.id === appliedJobId
                ? { ...item, already_applied: true }
                : item
            )
          );
          setSelectedRec((prev) =>
            prev && prev.job?.id === appliedJobId
              ? { ...prev, already_applied: true }
              : prev
          );
          reloadAll({ silent: true });
        }}
      />
    </div>
  );
}
