
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';

const SCORE_TONE = (score) => {
  if (score >= 75) return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  if (score >= 50) return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';
  return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300';
};

export default function RecommendedJobs() {
  const [status, setStatus] = useState('NONE');
  const [analysis, setAnalysis] = useState(null);
  const [resumeInfo, setResumeInfo] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  // Reload AI status and recommendations only.
  // Do not overwrite the newly uploaded resume path.
  const reloadAll = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [statusRes, recRes] = await Promise.all([
        api.get('/ai/resume/status'),
        api.get('/ai/recommended-jobs', {
          params: { page, per_page: 10 },
        }),
      ]);

      setStatus(statusRes.data?.status || 'NONE');
      setAnalysis(statusRes.data?.analysis || null);
      setRecommendations(recRes.data?.recommendations || []);
      setPagination(
        recRes.data?.pagination || { page: 1, pages: 1, total: 0 }
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Failed to load AI job recommendations.'
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  // Fetch resume information only once when the page initially loads.
  useEffect(() => {
    let active = true;

    async function loadResume() {
      try {
        const resumeRes = await api.get('/user/resume');

        if (active) {
          setResumeInfo(resumeRes.data?.resume || null);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error ||
            'Failed to load resume information.'
          );
        }
      }
    }

    loadResume();

    return () => {
      active = false;
    };
  }, []);

  // Load AI status and job recommendations whenever the page changes.
  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError('');

      try {
        const [statusRes, recRes] = await Promise.all([
          api.get('/ai/resume/status'),
          api.get('/ai/recommended-jobs', {
            params: { page, per_page: 10 },
          }),
        ]);

        if (active) {
          setStatus(statusRes.data?.status || 'NONE');
          setAnalysis(statusRes.data?.analysis || null);
          setRecommendations(recRes.data?.recommendations || []);
          setPagination(
            recRes.data?.pagination || { page: 1, pages: 1, total: 0 }
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error ||
            'Failed to load AI job recommendations.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [page]);

    // Poll resume analysis until it completes or fails.
  useEffect(() => {
    if (status !== 'PENDING' && status !== 'PROCESSING') {
      return undefined;
    }

    let active = true;
    let timer;
    let attempts = 0;

    async function pollAnalysis() {
      attempts += 1;

      try {
        const response = await api.get('/ai/resume/status');

        if (!active) return;

        const currentStatus = response.data?.status || 'PENDING';

        setStatus(currentStatus);
        setAnalysis(response.data?.analysis || null);

        if (
          currentStatus === 'COMPLETED' ||
          currentStatus === 'FAILED'
        ) {
          await reloadAll();
          return;
        }

        if (attempts >= 30) {
          setError(
            'Resume analysis is taking longer than expected. Please refresh to check its status.'
          );
          return;
        }

        timer = setTimeout(pollAnalysis, 2000);
      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.error ||
          'Unable to check resume analysis status.'
        );
      }
    }

    timer = setTimeout(pollAnalysis, 2000);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [status, reloadAll]);

  async function handleUploadResume(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await api.post('/user/resume', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Preserve the exact path returned by the upload API.
      setResumeInfo({
        has_resume: true,
        resume_path: res.data?.resume_path,
        resume_filename: res.data?.resume_filename,
      });

      setStatus('NONE');
      setAnalysis(null);

      toast.success(
        'Resume uploaded! Click Analyze Resume to generate matches.'
      );
    } catch (err) {
      toast.error(
        err.response?.data?.error ||
        'Failed to upload PDF resume.'
      );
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

      toast.success(
        'Resume analysis queued. Refreshing status...'
      );

      setStatus(response.data?.status || 'PENDING');


    } catch (err) {
      toast.error(
        err.response?.data?.error ||
        'Unable to queue resume analysis.'
      );
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-2xl border border-border bg-muted/40" />

        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-border bg-muted/40"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Sparkles className="h-5 w-5 text-blue-600" />
            AI Recommended Jobs
          </h1>

          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Active HR job openings ranked by deterministic relevance to your analyzed resume.
          </p>
        </div>

        <button
          type="button"
          onClick={reloadAll}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium hover:bg-accent sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Resume Analysis Status Card */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {status === 'COMPLETED' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )}

              {(status === 'PENDING' || status === 'PROCESSING') && (
                <Clock className="h-4 w-4 text-amber-600" />
              )}

              {status === 'FAILED' && (
                <XCircle className="h-4 w-4 text-rose-600" />
              )}

              <span>Resume Analysis Status: {status}</span>
            </div>

            {resumeInfo?.has_resume ? (
              <p className="text-xs text-muted-foreground">
                Active resume:{' '}
                <span className="font-medium text-foreground">
                  {resumeInfo.resume_filename}
                </span>
              </p>
            ) : (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                No uploaded resume found. Upload a PDF resume to generate AI job recommendations.
              </p>
            )}

            {analysis?.skills?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {analysis.skills.slice(0, 10).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium hover:bg-accent">
              <Upload className="h-3.5 w-3.5" />

              {uploading
                ? 'Uploading...'
                : resumeInfo?.has_resume
                  ? 'Replace PDF'
                  : 'Upload PDF'}

              <input
                type="file"
                accept=".pdf"
                onChange={handleUploadResume}
                disabled={uploading}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleAnalyzeResume}
              disabled={
                analyzing ||
                uploading ||
                !resumeInfo?.resume_path
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />

              {analyzing
                ? 'Queueing...'
                : status === 'FAILED'
                  ? 'Retry Analysis'
                  : 'Analyze Resume'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <span>{error}</span>

          <button
            type="button"
            onClick={reloadAll}
            className="rounded-lg bg-destructive px-3 py-1 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Recommended Jobs List */}
      {recommendations.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          <BriefcaseBusiness className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
          No AI job recommendations yet. Upload and analyze your resume to see ranked active openings.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map(({ job, match, already_applied }) => {
            const score = Math.round(match.score || 0);
            const matched = match.matched_skills || [];
            const missing = match.missing_skills || [];

            return (
              <div
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition hover:border-blue-500/30 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-foreground">
                        {job.title}
                      </h2>

                      <p className="text-sm font-medium text-muted-foreground">
                        {job.company_name}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {already_applied && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Applied
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold tabular-nums ${SCORE_TONE(score)}`}
                      >
                        {score}% Match
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location} ({job.work_mode})
                    </span>

                    <span>{job.experience_level}</span>
                    <span>{job.employment_type}</span>
                  </div>

                  {matched.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {matched.map((s) => (
                        <span
                          key={s}
                          className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                        >
                          ✓ {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {missing.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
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
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[11px] text-muted-foreground">
                    Skills {match.explanation?.skills_score ?? 0}% • Role{' '}
                    {match.explanation?.role_score ?? 0}% • Exp{' '}
                    {match.explanation?.experience_score ?? 0}%
                  </span>

                  {already_applied ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 opacity-80 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Already Applied
                    </button>
                  ) : (
                    <Link
                      to={`/jobs/${job.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#13203B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1e325c]"
                    >
                      View &amp; Apply
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
