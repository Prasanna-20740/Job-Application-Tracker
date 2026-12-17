import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../services/api';

const STATUS_BADGE = {
  DRAFT: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  PUBLISHED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  CLOSED: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  ARCHIVED: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
};

export default function HrJobs() {
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);

  const loadJobs = useCallback(async (targetPage = page, status = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: targetPage, per_page: 10 };
      if (status !== 'ALL') params.status = status;
      const res = await api.get('/hr/jobs', { params });
      setJobs(res.data?.jobs || []);
      setTotalPages(Math.max(1, res.data?.pagination?.total_pages || 1));
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load job openings.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadJobs(page, statusFilter);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadJobs, page, statusFilter]);

  async function handleStatusAction(jobId, action) {
    try {
      await api.post(`/hr/jobs/${jobId}/${action}`);
      toast.success(`Job ${action}d successfully`);
      loadJobs(page, statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.error || `Failed to ${action} job`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Job Openings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage drafts, published openings, and closed positions.
          </p>
        </div>

        <Link
          to="/hr/jobs/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[#13203B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e325c]"
        >
          <Plus className="h-4 w-4" />
          Add Job
        </Link>
      </div>

      <div className="flex items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">DRAFT</option>
          <option value="PUBLISHED">PUBLISHED</option>
          <option value="CLOSED">CLOSED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading job openings...</p>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No job openings found. Click &ldquo;Add Job&rdquo; to create one.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Job Title</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{job.title}</td>
                  <td className="px-4 py-3">{job.company_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{job.location}</td>
                  <td className="px-4 py-3">{job.employment_type}</td>
                  <td className="px-4 py-3 text-muted-foreground">{job.application_deadline}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[job.status] || ''}`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs hover:bg-muted"
                      >
                        <Eye className="h-3 w-3" /> View
                      </button>
                      <Link
                        to={`/hr/jobs/${job.id}/edit`}
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs hover:bg-muted"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </Link>
                      {job.status !== 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => handleStatusAction(job.id, 'publish')}
                          className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          Publish
                        </button>
                      )}
                      {job.status === 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => handleStatusAction(job.id, 'close')}
                          className="rounded bg-amber-600 px-2 py-1 text-xs font-medium text-white hover:bg-amber-700"
                        >
                          Close
                        </button>
                      )}
                      {job.status !== 'ARCHIVED' && (
                        <button
                          type="button"
                          onClick={() => handleStatusAction(job.id, 'archive')}
                          className="rounded bg-slate-600 px-2 py-1 text-xs font-medium text-white hover:bg-slate-700"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">{selectedJob.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {selectedJob.company_name} • {selectedJob.location} ({selectedJob.work_mode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="text-xs text-muted-foreground hover:underline"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <p><strong>Experience:</strong> {selectedJob.experience_level}</p>
              <p><strong>Employment Type:</strong> {selectedJob.employment_type}</p>
              <p><strong>Vacancies:</strong> {selectedJob.vacancies}</p>
              <p><strong>Deadline:</strong> {selectedJob.application_deadline}</p>
              <p><strong>Required Skills:</strong> {selectedJob.required_skills}</p>
              <p><strong>Description:</strong> {selectedJob.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
