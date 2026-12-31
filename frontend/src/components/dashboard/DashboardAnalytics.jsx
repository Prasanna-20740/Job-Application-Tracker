import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_META = {
  APPLIED: { label: 'Applied', color: '#3b82f6' },
  PHONE_SCREEN: { label: 'Phone Screen', color: '#8b5cf6' },
  INTERVIEW: { label: 'Interview', color: '#f59e0b' },
  OFFER: { label: 'Offer', color: '#10b981' },
  REJECTED: { label: 'Rejected', color: '#ef4444' },
};

export default function DashboardAnalytics({ applications = [] }) {
  const statusData = useMemo(() => {
    const counts = {};
    for (const app of applications) {
      const key = app.status || 'APPLIED';
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => ({
        key,
        name: STATUS_META[key]?.label || key.replaceAll('_', ' '),
        value,
        color: STATUS_META[key]?.color || '#64748b',
      }));
  }, [applications]);

  const activityData = useMemo(() => {
    const buckets = {};
    for (const app of applications) {
      const raw = app.applied_date;
      if (!raw) continue;
      const monthKey = String(raw).slice(0, 7);
      buckets[monthKey] = (buckets[monthKey] || 0) + 1;
    }
    return Object.entries(buckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, count]) => ({ month, applications: count }));
  }, [applications]);

  const total = applications.length;
  const responseRate = total
    ? Math.round((applications.filter((a) => a.status && a.status !== 'APPLIED').length / total) * 100)
    : 0;
  const interviewRate = total
    ? Math.round((applications.filter((a) => a.status === 'INTERVIEW').length / total) * 100)
    : 0;
  const offerRate = total
    ? Math.round((applications.filter((a) => a.status === 'OFFER').length / total) * 100)
    : 0;

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Response Rate', value: responseRate, bar: 'bg-blue-500' },
          { label: 'Interview Rate', value: interviewRate, bar: 'bg-amber-500' },
          { label: 'Offer Rate', value: offerRate, bar: 'bg-emerald-500' },
        ].map((metric) => (
          <div key={metric.label} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-muted-foreground">{metric.label}</span>
              <span className="font-bold tabular-nums text-foreground">{metric.value}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full transition-all duration-500 ${metric.bar}`}
                style={{ width: `${metric.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-base font-semibold text-foreground">
          Application Status Distribution
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Breakdown across every hiring stage.
        </p>
        <div className="mt-4 h-[230px] w-full">
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
              Add applications to see your status breakdown.
            </div>
          )}
        </div>
      </div>

      <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h2 className="text-base font-semibold text-foreground">
          Application Activity Over Time
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Monthly application submissions (latest 6 months).
        </p>
        <div className="mt-4 h-[230px] w-full">
          {activityData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="applications" name="Applications" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
              No dated application activity yet.
            </div>
          )}
        </div>
      </div>
      </div>
    </section>
  );
}
