import { useEffect, useState } from 'react';
import { CalendarDays, FileText, MessageSquare, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '../services/api';

const STATUS_BADGE = {
  APPLIED: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  PHONE_SCREEN: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  INTERVIEW: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  OFFER: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMyApps() {
      try {
        const res = await api.get('/my-applications');
        if (active) setApplications(res.data?.applications || []);
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Failed to load your applications.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMyApps();
    return () => {
      active = false;
    };
  }, []);

  async function openDetail(appId) {
    setSelectedId(appId);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await api.get(`/my-applications/${appId}`);
      setDetail(res.data?.application || null);
    } catch {
      toast.error('Failed to load application details.');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track jobs you applied to, view HR updates, and follow your application timeline.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Loading your applications...
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          You have not applied to any job openings yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {applications.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => openDetail(app.id)}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 text-left shadow-sm transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-foreground">{app.job_title}</h2>
                    <p className="text-sm text-muted-foreground">{app.company}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[app.status] || 'bg-muted'}`}>
                    {app.status}
                  </span>
                </div>

                {app.candidate_message && (
                  <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-2.5 text-xs text-foreground">
                    <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="line-clamp-2">{app.candidate_message}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" /> Applied: {app.applied_date || '-'}
                </span>
                <span>Updated: {app.updated_at ? app.updated_at.slice(0, 10) : '-'}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">{detail?.job_title || 'Application Details'}</h2>
                {detail && (
                  <p className="text-sm text-muted-foreground">
                    {detail.company} • Applied {detail.applied_date || '-'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading || !detail ? (
              <p className="text-sm text-muted-foreground">Loading application details...</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-4 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Current Status</p>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[detail.status] || 'bg-muted'}`}>
                      {detail.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Submitted Resume</p>
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium">
                      <FileText className="h-3.5 w-3.5" />
                      {detail.resume_filename || 'No resume attached'}
                    </p>
                  </div>
                </div>

                {detail.candidate_message && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
                    <p className="text-xs font-semibold text-primary">Latest HR Message</p>
                    <p className="mt-1 text-foreground">{detail.candidate_message}</p>
                  </div>
                )}

                <div className="space-y-2 text-sm">
                  <h3 className="font-semibold">Job Description & Requirements</h3>
                  <p className="whitespace-pre-line text-muted-foreground">{detail.description || 'No description provided.'}</p>
                  {detail.required_skills && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">Required Skills:</span> {detail.required_skills}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Status Timeline</h3>
                  {detail.timeline?.length ? (
                    <div className="space-y-2 border-l-2 border-border pl-4">
                      {detail.timeline.map((item) => (
                        <div key={item.id} className="text-xs space-y-0.5">
                          <p className="font-semibold text-foreground">
                            {item.previous_status ? `${item.previous_status} → ${item.status}` : item.status}
                          </p>
                          {item.candidate_message && (
                            <p className="text-muted-foreground">{item.candidate_message}</p>
                          )}
                          <p className="text-[11px] text-muted-foreground">
                            {item.updated_at ? item.updated_at.replace('T', ' ').slice(0, 16) : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Application submitted on {detail.applied_date || '-'}. Awaiting HR review.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
