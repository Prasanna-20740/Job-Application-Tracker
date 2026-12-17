import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, FileText, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../services/api';

const STATUS_OPTIONS = ['ALL', 'APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED'];

const STATUS_BADGE = {
  APPLIED: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  PHONE_SCREEN: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  INTERVIEW: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  OFFER: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

export default function HrApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [hrNotes, setHrNotes] = useState('');
  const [candidateMessage, setCandidateMessage] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/hr/applications', {
        params: {
          page,
          per_page: 10,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        },
      });
      setApplications(res.data?.applications || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load applicants.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let active = true;
    async function fetchList() {
      try {
        const res = await api.get('/hr/applications', {
          params: {
            page,
            per_page: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          },
        });
        if (active) {
          setApplications(res.data?.applications || []);
          setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Failed to load applicants.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchList();
    return () => {
      active = false;
    };
  }, [page, search, statusFilter]);

  async function openCandidateDetail(appId) {
    setSelectedId(appId);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await api.get(`/hr/applications/${appId}`);
      const appData = res.data?.application || null;
      setDetail(appData);
      setHrNotes(appData?.hr_notes || '');
      setCandidateMessage(appData?.candidate_message || '');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load candidate details.');
      setSelectedId(null);
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleStatusUpdate(newStatus) {
    if (!selectedId) return;
    setUpdating(true);
    try {
      await api.patch(`/hr/applications/${selectedId}/status`, {
        status: newStatus,
        hr_notes: hrNotes,
        candidate_message: candidateMessage,
      });
      toast.success(`Application updated to ${newStatus}`);
      setDetail((prev) =>
        prev ? { ...prev, status: newStatus, hr_notes: hrNotes, candidate_message: candidateMessage } : prev
      );
      loadApplications();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update application.');
    } finally {
      setUpdating(false);
    }
  }

  async function handleSaveNotes() {
    if (!selectedId) return;
    setUpdating(true);
    try {
      await api.patch(`/hr/applications/${selectedId}/status`, { hr_notes: hrNotes });
      toast.success('Internal notes saved.');
      setDetail((prev) => (prev ? { ...prev, hr_notes: hrNotes } : prev));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save notes.');
    } finally {
      setUpdating(false);
    }
  }

  async function handleDownloadResume(appId, filename) {
    try {
      const res = await api.get(`/hr/applications/${appId}/resume`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename || 'resume.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Unable to download resume.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Applicants</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review candidates who applied to your job openings, inspect resumes, and update hiring status.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search candidate, email, or job title..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'ALL' ? 'All Statuses' : opt.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Loading applicants...
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No applicants found matching your criteria.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Job Title</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Resume</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{app.job_title}</td>
                  <td className="px-4 py-3">{app.candidate_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{app.candidate_email}</td>
                  <td className="px-4 py-3 text-muted-foreground">{app.applied_date || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[app.status] || 'bg-muted text-foreground'}`}>
                      {app.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {app.has_resume ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                        <FileText className="h-3.5 w-3.5" /> Available
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">None</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openCandidateDetail(app.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Candidate Details</h2>
                {detail && (
                  <p className="text-sm text-muted-foreground">
                    {detail.job_title} • Applied {detail.applied_date || '-'}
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
              <p className="text-sm text-muted-foreground">Loading candidate profile...</p>
            ) : (
              <>
                <div className="grid gap-3 rounded-xl border border-border bg-muted/20 p-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Candidate Name</p>
                    <p className="font-medium">{detail.candidate?.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="font-medium">{detail.candidate?.email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Current Status</p>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[detail.status] || 'bg-muted'}`}>
                      {detail.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Resume</p>
                    {detail.has_resume ? (
                      <button
                        type="button"
                        onClick={() => handleDownloadResume(detail.id, detail.resume_filename)}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
                      >
                        <Download className="h-3.5 w-3.5" /> {detail.resume_filename || 'Download Resume'}
                      </button>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">No resume attached</p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-border p-4 space-y-2">
                  <h3 className="text-sm font-semibold">Parsed Resume Skills</h3>
                  {detail.parsed_resume?.available ? (
                    <div className="flex flex-wrap gap-1.5">
                      {detail.parsed_resume.skills.map((skill) => (
                        <span key={skill} className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Parsed resume skills are unavailable for this application. You can download the original resume above.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold">Candidate-Visible Message</label>
                  <textarea
                    rows={2}
                    value={candidateMessage}
                    onChange={(e) => setCandidateMessage(e.target.value)}
                    placeholder="Message visible to the candidate in My Applications..."
                    className="w-full rounded-lg border border-border bg-background p-2.5 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold">Private Internal Notes (HR Only)</label>
                  <textarea
                    rows={3}
                    value={hrNotes}
                    onChange={(e) => setHrNotes(e.target.value)}
                    placeholder="Add private evaluation notes..."
                    className="w-full rounded-lg border border-border bg-background p-2.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={updating}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-50"
                  >
                    Save Notes
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('PHONE_SCREEN')}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    Shortlist
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('INTERVIEW')}
                    className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
                  >
                    Mark Interview
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('OFFER')}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Offer
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusUpdate('REJECTED')}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
