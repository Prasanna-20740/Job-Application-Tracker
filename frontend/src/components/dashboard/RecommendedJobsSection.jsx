import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  MapPin,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import JobDetailsModal from '../jobs/JobDetailsModal';

const SCORE_TONE = (score) => {
  if (score >= 75) return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  if (score >= 50) return 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';
  return 'border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300';
};

export default function RecommendedJobsSection() {
  const [recommendations, setRecommendations] = useState([]);
  const [completion, setCompletion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [selectedRec, setSelectedRec] = useState(null);

  const fetchData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [recRes, compRes] = await Promise.all([
        api.get('/ai/recommended-jobs', { params: { page, per_page: 4 } }),
        api.get('/user/professional-profile/completion').catch(() => ({ data: null })),
      ]);
      setRecommendations(recRes.data?.recommendations || []);
      setPagination(recRes.data?.pagination || { page: 1, pages: 1, total: 0 });
      if (compRes?.data) setCompletion(compRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load recommended jobs.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [recRes, compRes] = await Promise.all([
          api.get('/ai/recommended-jobs', { params: { page, per_page: 4 } }),
          api.get('/user/professional-profile/completion').catch(() => ({ data: null })),
        ]);
        if (!active) return;
        setRecommendations(recRes.data?.recommendations || []);
        setPagination(recRes.data?.pagination || { page: 1, pages: 1, total: 0 });
        if (compRes?.data) setCompletion(compRes.data);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.error || 'Unable to load recommended jobs.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <Sparkles className="h-5 w-5 text-blue-600" />
            Recommended Jobs For You
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Personalized matches ranked from your Professional Profile and analyzed resume.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" render={<Link to="/recommended-jobs" />}>
            View All
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {completion && !completion.is_complete && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Your Professional Profile is {completion.completion_percentage}% complete
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Complete your profile to improve recommendation accuracy.
            </p>
          </div>
          <Button size="sm" render={<Link to="/profile" />}>
            Complete Profile
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-center">
          <p className="text-sm font-medium text-destructive">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={fetchData}>
            Retry
          </Button>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <BriefcaseBusiness className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <p className="mt-2 text-sm font-medium text-foreground">No personalized recommendations yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Complete your Professional Profile or upload and analyze your PDF resume.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map(({ job, match, already_applied }) => {
            const score = Math.round(match?.score || 0);
            const matched = match?.matched_skills || [];
            const missing = match?.missing_skills || [];

            return (
              <div
                key={job.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition hover:border-blue-500/30 hover:shadow-md"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-foreground">{job.title}</h3>
                      <p className="text-xs font-medium text-muted-foreground">{job.company_name}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {already_applied && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Applied
                        </span>
                      )}
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${SCORE_TONE(score)}`}>
                        {score}%
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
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

                  {matched.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {matched.slice(0, 5).map((s) => (
                        <span key={s} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          ✓ {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {missing.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {missing.slice(0, 4).map((s) => (
                        <span key={s} className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          + {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[11px] text-muted-foreground">
                    Skills {match?.explanation?.skills_score ?? 0}% • Role {match?.explanation?.role_score ?? 0}% • Exp {match?.explanation?.experience_score ?? 0}%
                  </span>
                  {already_applied ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 opacity-80 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Applied
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedRec({ job, match, already_applied })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#13203B] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1e325c]"
                    >
                      View &amp; Apply
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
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
          fetchData({ silent: true });
        }}
      />
    </section>
  );
}
