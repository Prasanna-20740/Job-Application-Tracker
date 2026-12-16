import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, BriefcaseBusiness } from 'lucide-react';
import api from '../services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchAdminStats() {
      try {
        const response = await api.get('/admin/dashboard');
        if (active) {
          setStats(response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error || 'Unable to load admin dashboard.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchAdminStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            System-wide overview and role-protected administration.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/hr/dashboard"
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            HR Dashboard
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
          >
            User Dashboard
          </Link>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading admin metrics...</p>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-muted-foreground">
                Access Level
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold">ADMIN</p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-muted-foreground">
                Total Users
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold">
              {stats?.total_users ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <BriefcaseBusiness className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-muted-foreground">
                Total Applications
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold">
              {stats?.total_applications ?? 0}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
