import { useEffect, useState } from 'react';
import { Activity, Briefcase, Clock, FileCheck, RefreshCw, Search, UserCheck, Users } from 'lucide-react';
import api from '../../services/api';
import { formatEnumLabel } from '../../utils/formatEnum';

export default function AdminActivity() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  async function refreshActivity() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setStats(res.data || null);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load system activity.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get('/admin/dashboard');
        if (active) setStats(res.data || null);
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Unable to load system activity.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-muted/40" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
        <p>{error}</p>
        <button
          type="button"
          onClick={refreshActivity}
          className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const kpis = stats?.kpis || {};
  const logs = (stats?.recent_activity || []).filter((item) =>
    !search.trim() ? true : String(item.action || '').toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Activity Logs</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Live platform totals and recent audit trail events.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshActivity}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium shadow-xs hover:bg-accent"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Users</p>
            <p className="mt-2 text-2xl font-bold">{kpis.total_registered_users ?? stats?.total_users ?? 0}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
            <Users className="h-5 w-5" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-muted-foreground">HR Accounts</p>
            <p className="mt-2 text-2xl font-bold">{kpis.total_hr_accounts ?? 0}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Published Jobs</p>
            <p className="mt-2 text-2xl font-bold">{kpis.published_jobs ?? 0}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
            <Briefcase className="h-5 w-5" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Applications</p>
            <p className="mt-2 text-2xl font-bold">{kpis.total_applications ?? stats?.total_applications ?? 0}</p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600">
            <FileCheck className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-semibold">Recent Audit Events</h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter activity..."
              className="w-full rounded-xl border border-border bg-background py-1.5 pl-9 pr-3 text-xs"
            />
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">
            No matching audit events found.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {logs.map((item) => (
              <div key={item.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                  <span className="text-sm font-medium text-foreground">{formatEnumLabel(item.action)}</span>
                </div>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {item.created_at ? item.created_at.replace('T', ' ').slice(0, 16) : '-'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
