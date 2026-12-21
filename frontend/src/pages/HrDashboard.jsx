import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { formatEnumLabel, getStatusBadgeClass, getStatusDotClass } from '../utils/formatEnum';

const PIPELINE_COLORS = {
  APPLIED: '#2563eb',
  PHONE_SCREEN: '#f59e0b',
  INTERVIEW: '#8b5cf6',
  OFFER: '#10b981',
  REJECTED: '#ef4444',
};

const PIPELINE_ORDER = ['APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED'];

export default function HrDashboard() {
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, jobsRes, appsRes] = await Promise.all([
        api.get('/hr/dashboard'),
        api.get('/hr/jobs', { params: { page: 1, per_page: 50 } }),
        api.get('/hr/applications', { params: { page: 1, per_page: 50 } }),
      ]);
      setStats(dashRes.data || null);
      setJobs(jobsRes.data?.jobs || []);
      setApplications(appsRes.data?.applications || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load HR dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [dashRes, jobsRes, appsRes] = await Promise.all([
          api.get('/hr/dashboard'),
          api.get('/hr/jobs', { params: { page: 1, per_page: 50 } }),
          api.get('/hr/applications', { params: { page: 1, per_page: 50 } }),
        ]);
        if (active) {
          setStats(dashRes.data || null);
          setJobs(jobsRes.data?.jobs || []);
          setApplications(appsRes.data?.applications || []);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Unable to load HR dashboard.');
        }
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
        <div className="h-24 animate-pulse rounded-2xl border border-border bg-muted/40" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-muted/40" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-muted/40 lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-2xl border border-border bg-muted/40 lg:col-span-5" />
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
          onClick={loadData}
          className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const publishedJobs = jobs.filter((j) => j.status === 'PUBLISHED').length;
  const interviewCount = applications.filter((a) => a.status === 'INTERVIEW').length;

  const statusCounts = applications.reduce((acc, app) => {
    const key = app.status || 'APPLIED';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const pipelineData = PIPELINE_ORDER.map((status) => ({
    status,
    label: formatEnumLabel(status),
    count: statusCounts[status] || 0,
  }));

  const recentApplicants = applications.slice(0, 5);

  const kpiCards = [
    {
      label: 'Total Job Openings',
      value: jobs.length,
      sub: 'All created positions',
      icon: BriefcaseBusiness,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      to: '/hr/jobs',
    },
    {
      label: 'Published Jobs',
      value: publishedJobs,
      sub: 'Currently accepting applicants',
      icon: CheckCircle2,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      to: '/hr/jobs',
    },
    {
      label: 'Total Applicants',
      value: applications.length,
      sub: 'Candidates for your jobs',
      icon: Users,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      to: '/hr/applications',
    },
    {
      label: 'In Interview',
      value: interviewCount,
      sub: 'Scheduled interview stage',
      icon: CalendarClock,
      color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      to: '/hr/applications?status=INTERVIEW',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {stats?.company_name ? `${stats.company_name} Recruitment` : 'HR Dashboard'}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Manage your job openings, review applicants, and track hiring stages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/hr/jobs/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Job
          </Link>
          <Link
            to="/hr/applications"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium transition hover:bg-accent"
          >
            <Users className="h-3.5 w-3.5" /> Applicants
          </Link>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium transition hover:bg-accent"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.to} className="block h-full">
              <div className="group flex h-full items-center justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500/30 hover:shadow-md">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-muted-foreground">{card.label}</p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">{card.value}</p>
                  <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                    {card.sub}
                    <ArrowUpRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </p>
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Pipeline Chart & Recent Applicants */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-7">
          <div className="mb-3">
            <h2 className="text-sm font-semibold">Candidate Pipeline</h2>
            <p className="text-xs text-muted-foreground">Applicants grouped by current hiring stage</p>
          </div>
          {applications.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">
              No candidates have applied to your job openings yet.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pipelineData} margin={{ top: 18, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(13, 148, 136, 0.06)' }} />
                  <Bar dataKey="count" name="Candidates" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {pipelineData.map((entry) => (
                      <Cell key={entry.status} fill={PIPELINE_COLORS[entry.status] || '#0d9488'} />
                    ))}
                    <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 600 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Recent Applicants</h2>
              <p className="text-xs text-muted-foreground">Latest submissions to your openings</p>
            </div>
            <Link to="/hr/applications" className="text-xs font-medium text-teal-600 hover:underline">
              View all
            </Link>
          </div>
          {recentApplicants.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">
              No recent applicants yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentApplicants.map((app) => (
                <div key={app.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{app.candidate_name || 'Candidate'}</p>
                    <p className="truncate text-xs text-muted-foreground">{app.job_title}</p>
                  </div>
                  <span className={getStatusBadgeClass(app.status)}>
                    <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(app.status)}`} />
                    {formatEnumLabel(app.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
