import { useEffect, useState } from 'react';
import { BriefcaseBusiness, UserCheck } from 'lucide-react';
import api from '../services/api';

export default function HrDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchHrStats() {
      try {
        const response = await api.get('/hr/dashboard');
        if (active) {
          setStats(response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error || 'Unable to load HR dashboard.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchHrStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">HR Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Candidate pipeline and recruitment overview.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading HR metrics...</p>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <UserCheck className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-muted-foreground">
                Access Level
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold">HR</p>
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
