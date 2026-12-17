import { useCallback, useEffect, useState } from 'react';
import { Briefcase, CalendarDays, MapPin, RefreshCw, Search, Users } from 'lucide-react';
import api from '../../services/api';
import { formatEnumLabel, getStatusBadgeClass, getStatusDotClass } from '../../utils/formatEnum';

const JOB_STATUSES = ['ALL', 'PUBLISHED', 'DRAFT', 'CLOSED', 'ARCHIVED'];

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const reloadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/jobs', {
        params: {
          page,
          per_page: 10,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        },
      });
      setJobs(res.data?.jobs || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load job postings.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let active = true;
    async function fetchJobs() {
      try {
        const res = await api.get('/admin/jobs', {
          params: {
            page,
            per_page: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          },
        });
        if (active) {
          setJobs(res.data?.jobs || []);
          setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Failed to load job postings.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchJobs();
    return () => {
      active = false;
    };
  }, [page, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Job Management</h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Overview of all job openings posted across HR accounts ({pagination.total} total).
          </p>
        </div>
        <button
          type="button"
          onClick={reloadJobs}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium hover:bg-accent sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search job title, company, location, or HR..."
            className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
        >
          {JOB_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st === 'ALL' ? 'All Statuses' : formatEnumLabel(st)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <span>{error}</span>
          <button type="button" onClick={reloadJobs} className="rounded-lg bg-destructive px-3 py-1 text-xs font-semibold text-white">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl border border-border bg-muted/40" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          <Briefcase className="mx-auto mb-2 h-8 w-8 text-muted-foreground/60" />
          No job postings match the selected filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Job Title</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Posted By HR</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Applicants</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {jobs.map((job) => (
                <tr key={job.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">
                    <div>{job.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {job.employment_type} • {job.work_mode}
                    </div>
                  </td>
                  <td className="px-4 py-3">{job.company_name}</td>
                  <td className="px-4 py-3">
                    <div>{job.hr_name}</div>
                    <div className="text-xs text-muted-foreground">{job.hr_email}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.location}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" /> {job.application_deadline || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                      <Users className="h-3 w-3" /> {job.applicants_count}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={getStatusBadgeClass(job.status)}>
                      <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(job.status)}`} />
                      {formatEnumLabel(job.status)}
                    </span>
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
