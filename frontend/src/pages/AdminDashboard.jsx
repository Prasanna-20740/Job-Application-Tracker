import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  FileCheck,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { formatEnumLabel } from '../utils/formatEnum';

const CHART_PALETTE = ['#2563eb', '#0d9488', '#4f46e5', '#10b981', '#f59e0b'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data || null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await api.get('/admin/dashboard');
        if (active) setData(res.data || null);
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Failed to load admin dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-2xl border border-border bg-muted/40" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-muted/40" />
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-muted/40" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
        <p>{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const recentActivity = data?.recent_activity || [];

  const usersByRole = (charts.user_registrations || []).map((item) => ({
    ...item,
    label: formatEnumLabel(item.date),
  }));
  const jobsByStatus = (charts.job_postings_by_status || []).map((item) => ({
    ...item,
    label: formatEnumLabel(item.status),
  }));
  const appsByStatus = (charts.application_status_distribution || []).map((item) => ({
    ...item,
    label: formatEnumLabel(item.status),
  }));
  const hrByStatus = (charts.hr_approval_status || []).map((item) => ({
    ...item,
    label: formatEnumLabel(item.status),
  }));

  const kpiCards = [
    {
      label: 'Total Users',
      value: kpis.total_registered_users ?? data?.total_users ?? 0,
      sub: 'Registered platform accounts',
      icon: Users,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      to: '/admin/users',
    },
    {
      label: 'Total HR Accounts',
      value: kpis.total_hr_accounts ?? 0,
      sub: 'Company recruiter profiles',
      icon: UserCheck,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      to: '/admin/users?role=HR',
    },
    {
      label: 'Pending HR Approvals',
      value: kpis.pending_hr_approvals ?? 0,
      sub: 'Awaiting admin review',
      icon: Clock,
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      to: '/admin/hr-verification',
    },
    {
      label: 'Approved HR Accounts',
      value: kpis.approved_hr_accounts ?? 0,
      sub: 'Verified company recruiters',
      icon: ShieldCheck,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      to: '/admin/hr-verification',
    },
    {
      label: 'Total Job Postings',
      value: kpis.total_job_postings ?? 0,
      sub: 'All created openings',
      icon: Briefcase,
      color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
      to: '/admin/jobs',
    },
    {
      label: 'Published Jobs',
      value: kpis.published_jobs ?? 0,
      sub: 'Visible to job seekers',
      icon: CheckCircle2,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      to: '/admin/jobs',
    },
    {
      label: 'Total Applications',
      value: kpis.total_applications ?? data?.total_applications ?? 0,
      sub: 'All submitted records',
      icon: FileCheck,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      to: '/admin/applications',
    },
    {
      label: 'Active Applications',
      value: kpis.active_applications ?? 0,
      sub: 'Open hiring pipeline',
      icon: Activity,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      to: '/admin/applications',
    },
        {
      label: 'Total API Calls',
      value: kpis.total_api_calls ?? data?.total_api_calls ?? 0,
      sub: 'Since metrics tracking enabled',
      icon: Activity,
      color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
      to: null,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Intro Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Admin Dashboard</h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Platform overview and management.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/hr-verification"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            HR Approvals ({kpis.pending_hr_approvals ?? 0})
          </Link>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const content = (
            <div className="group flex h-full items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/30 hover:shadow-md">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-muted-foreground">{card.label}</p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">{card.value}</p>
                <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                  {card.sub}
                  {card.to && (
                    <ArrowUpRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  )}
                </p>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
          return card.to ? (
            <Link key={card.label} to={card.to} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              {content}
            </Link>
          ) : (
            <div key={card.label} className="h-full">
              {content}
            </div>
          );
        })}
      </div>

      {/* 4 Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Users by Role */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-sm font-semibold">Users by Role</h3>
            <p className="text-xs text-muted-foreground">Registered accounts per platform role</p>
          </div>
          {usersByRole.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">No user account data available.</p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={usersByRole} margin={{ top: 18, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }} />
                    <Bar dataKey="count" name="Users" radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {usersByRole.map((entry, idx) => (
                        <Cell key={entry.label} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                      ))}
                      <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {usersByRole.map((entry, idx) => (
                  <span key={entry.label} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-2.5 py-0.5 text-[11px] font-medium">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
                    {entry.label}: {entry.count}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 2. Job Postings by Status */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-sm font-semibold">Job Postings by Status</h3>
            <p className="text-xs text-muted-foreground">Job openings grouped by publication status</p>
          </div>
          {jobsByStatus.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">No job postings recorded yet.</p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={jobsByStatus} margin={{ top: 18, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(13, 148, 136, 0.06)' }} />
                    <Bar dataKey="count" name="Jobs" radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {jobsByStatus.map((entry, idx) => (
                        <Cell key={entry.status} fill={CHART_PALETTE[(idx + 1) % CHART_PALETTE.length]} />
                      ))}
                      <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {jobsByStatus.map((entry, idx) => (
                  <span key={entry.status} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-2.5 py-0.5 text-[11px] font-medium">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_PALETTE[(idx + 1) % CHART_PALETTE.length] }} />
                    {entry.label}: {entry.count}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 3. Application Status Distribution */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-sm font-semibold">Application Status Distribution</h3>
            <p className="text-xs text-muted-foreground">Submitted applications by hiring stage</p>
          </div>
          {appsByStatus.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">No applications recorded yet.</p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={appsByStatus} dataKey="count" nameKey="label" cx="50%" cy="50%" innerRadius={48} outerRadius={80}>
                      {appsByStatus.map((entry, idx) => (
                        <Cell key={entry.status} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {appsByStatus.map((entry, idx) => (
                  <span key={entry.status} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-2.5 py-0.5 text-[11px] font-medium">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
                    {entry.label}: {entry.count}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 4. HR Approval Status */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-sm font-semibold">HR Approval Status</h3>
            <p className="text-xs text-muted-foreground">Company recruiter verification breakdown</p>
          </div>
          {hrByStatus.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">No HR registration requests yet.</p>
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hrByStatus} margin={{ top: 18, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(16, 185, 129, 0.06)' }} />
                    <Bar dataKey="count" name="HR Requests" radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {hrByStatus.map((entry) => {
                        const fill =
                          entry.status === 'APPROVED'
                            ? '#10b981'
                            : entry.status === 'REJECTED'
                              ? '#ef4444'
                              : '#f59e0b';
                        return <Cell key={entry.status} fill={fill} />;
                      })}
                      <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {hrByStatus.map((entry) => {
                  const fill =
                    entry.status === 'APPROVED'
                      ? '#10b981'
                      : entry.status === 'REJECTED'
                        ? '#ef4444'
                        : '#f59e0b';
                  return (
                    <span key={entry.status} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-2.5 py-0.5 text-[11px] font-medium">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: fill }} />
                      {entry.label}: {entry.count}
                    </span>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Platform Activity */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Recent Platform Activity</h3>
            <p className="text-xs text-muted-foreground">Latest recorded system audit events</p>
          </div>
          <Link to="/admin/activity" className="text-xs font-medium text-blue-600 hover:underline">
            View all
          </Link>
        </div>
        {recentActivity.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">No recent activity recorded.</p>
        ) : (
          <div className="divide-y divide-border">
            {recentActivity.map((item) => (
              <div key={item.id} className="flex flex-col gap-1 rounded-lg px-2 py-2.5 text-sm transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-center gap-2.5 font-medium text-foreground">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-600">
                    <Activity className="h-3.5 w-3.5" />
                  </span>
                  {formatEnumLabel(item.action)}
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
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
