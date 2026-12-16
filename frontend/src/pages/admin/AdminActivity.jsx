import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminActivity() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await api.get('/admin/dashboard');
        if (active) setStats(res.data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Unable to load system activity.');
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

  if (loading) return <p className="text-sm text-muted-foreground">Loading system activity...</p>;
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Activity & Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live platform totals from the backend database.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Registered Users</p>
          <p className="mt-2 text-3xl font-bold">{stats?.total_users ?? 0}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Tracked Applications</p>
          <p className="mt-2 text-3xl font-bold">{stats?.total_applications ?? 0}</p>
        </div>
      </div>
    </div>
  );
}
