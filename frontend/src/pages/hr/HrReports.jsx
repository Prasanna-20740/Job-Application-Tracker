import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function HrReports() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await api.get('/hr/applications');
        if (active) setApplications(res.data?.applications || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Unable to load recruitment reports.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="text-sm text-muted-foreground">Loading recruitment reports...</p>;
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  const statusCounts = applications.reduce((acc, item) => {
    const key = item.status || 'APPLIED';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Recruitment Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Status-wise breakdown computed from {applications.length} tracked applications.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Object.entries(statusCounts).map(([status, count]) => (
          <div key={status} className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase text-muted-foreground">
              {status.replaceAll('_', ' ')}
            </p>
            <p className="mt-2 text-2xl font-bold">{count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
