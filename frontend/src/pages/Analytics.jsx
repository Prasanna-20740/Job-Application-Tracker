import { useCallback, useEffect, useState } from 'react';
import { getAnalytics } from '../services/analyticsService';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LabelList,
} from 'recharts';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ef4444'];

// Unga statuses: Applied, Phone Screen, Interview, Offer, Rejected
const STATUS_COLORS = {
  applied: '#3b82f6',
  phone_screen: '#a855f7',
  interview: '#f59e0b',
  offer: '#22c55e',
  rejected: '#ef4444',
};

// Average Days chart la pipeline order la kaata
const STATUS_ORDER = ['applied', 'phone_screen', 'interview', 'offer', 'rejected'];

const WEEKDAY_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// "phone_screen" -> "Phone Screen"
const formatLabel = (text = '') =>
  text
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const getStatusColor = (rawStatus, index = 0) =>
  STATUS_COLORS[rawStatus?.toLowerCase()] ?? COLORS[index % COLORS.length];

function EmptyChart({ message }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const data = await getAnalytics();
      setAnalytics(data);
    } catch (err) {
      console.error('Analytics fetch error:', err);
      setError(
        err?.response?.status === 401
          ? 'Session expired. Please log in again.'
          : 'Unable to load analytics. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const data = await getAnalytics();
        if (active) setAnalytics(data);
      } catch (err) {
        console.error('Analytics fetch error:', err);
        if (active) {
          setError(
            err?.response?.status === 401
              ? 'Session expired. Please log in again.'
              : 'Unable to load analytics. Please try again.'
          );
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

  // Loading Skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div>
          <div className="h-8 w-64 rounded bg-muted" />
          <div className="mt-3 h-4 w-80 max-w-full rounded bg-muted" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-28 rounded-xl border bg-muted/50" />
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-[380px] rounded-xl border bg-muted/50 p-5">
              <div className="mb-6 h-5 w-40 rounded bg-muted" />
              <div className="h-[300px] rounded-lg bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error Message
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
        <p className="font-medium text-destructive">{error}</p>
        <button
          onClick={fetchAnalytics}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Weekly Applications
  const weeklyData = (analytics?.weekly_application_counts ?? []).map((item) => ({
    week: new Date(`${item.week}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    }),
    applications: item.count,
  }));

  // Applications by Status
  const statusData = Object.entries(analytics?.status_distribution ?? {}).map(
    ([status, count]) => ({
      key: status,
      name: formatLabel(status),
      value: count,
    })
  );

  // Average Days per Status (pipeline order la sort panni)
  const averageDaysData = Object.entries(analytics?.average_days_per_status ?? {})
    .map(([status, days]) => ({
      key: status,
      status: formatLabel(status),
      days,
    }))
    .sort((a, b) => {
      const ai = STATUS_ORDER.indexOf(a.key.toLowerCase());
      const bi = STATUS_ORDER.indexOf(b.key.toLowerCase());
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });

  // Applications by Weekday
  const weekdayData = WEEKDAY_ORDER.map((day) => ({
    day,
    short: day.slice(0, 3),
    applications: analytics?.weekday_application_counts?.[day] ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your job application performance.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
        >
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">
            Total Applications
          </p>
          <h2 className="mt-3 text-3xl font-bold">
            {analytics?.total_applications ?? 0}
          </h2>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">
            Response Rate
          </p>
          <h2 className="mt-3 text-3xl font-bold">
            {analytics?.response_rate ?? 0}%
          </h2>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">
            Best Day to Apply
          </p>
          <h2 className="mt-3 text-3xl font-bold">
            {analytics?.best_day_to_apply ?? 'N/A'}
          </h2>
        </div>
      </div>

      {/* Charts */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        {/* Weekly Applications */}
        <div className="min-w-0 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold">Weekly Applications</h2>
          <div className="h-[320px] w-full">
            {weeklyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyData}
                  margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar
                    dataKey="applications"
                    name="Applications"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive
                    animationDuration={1000}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No weekly application data available." />
            )}
          </div>
        </div>

        {/* Status Pie Chart */}
        <div className="min-w-0 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold">Applications by Status</h2>
          <div className="h-[320px] w-full">
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius="70%"
                    label
                    isAnimationActive
                    animationDuration={1000}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={entry.key} fill={getStatusColor(entry.key, index)} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No status data available." />
            )}
          </div>
        </div>

        {/* Average Days per Status: HORIZONTAL colored bars + value labels */}
        <div className="min-w-0 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold">Average Days per Status</h2>
          <div className="h-[320px] w-full">
            {averageDaysData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={averageDaysData}
                  layout="vertical"
                  margin={{ top: 5, right: 45, left: 10, bottom: 5 }}
                  barCategoryGap="25%"
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    unit="d"
                  />
                  <YAxis
                    type="category"
                    dataKey="status"
                    width={95}
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                    formatter={(value) => [`${value} days`, 'Average']}
                  />
                  <Bar
                    dataKey="days"
                    name="Average Days"
                    radius={[0, 8, 8, 0]}
                    isAnimationActive
                    animationDuration={1000}
                  >
                    {averageDaysData.map((entry, index) => (
                      <Cell key={entry.key} fill={getStatusColor(entry.key, index)} />
                    ))}
                    <LabelList
                      dataKey="days"
                      position="right"
                      formatter={(value) => `${value}d`}
                      style={{ fontSize: 12, fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No average days data available." />
            )}
          </div>
        </div>

        {/* Applications by Weekday: smooth AREA chart with gradient */}
        <div className="min-w-0 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold">Applications by Weekday</h2>
          <div className="h-[320px] w-full">
            {weekdayData.some((item) => item.applications > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={weekdayData}
                  margin={{ top: 15, right: 15, left: -15, bottom: 5 }}
                >
                  <defs>
                    <linearGradient id="weekdayGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="short" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.day ?? ''}
                  />
                  <Area
                    type="monotone"
                    dataKey="applications"
                    name="Applications"
                    stroke="#22c55e"
                    strokeWidth={3}
                    fill="url(#weekdayGradient)"
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                    activeDot={{ r: 6 }}
                    isAnimationActive
                    animationDuration={1000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No weekday application data available." />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Analytics;