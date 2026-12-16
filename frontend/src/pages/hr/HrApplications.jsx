import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';

export default function HrApplications() {
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const res = await api.get('/hr/applications');
        if (active) setApplications(res.data?.applications || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Unable to load applications.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadApplications();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="text-sm text-muted-foreground">Loading candidate applications...</p>;
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  const visibleApplications = statusFilter
    ? applications.filter((item) => item.status === statusFilter)
    : applications;

  const heading =
    statusFilter === 'INTERVIEW' ? 'Interview Tracking' : 'Candidate Applications';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Recruitment pipeline and interview tracking ({visibleApplications.length} records).
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Applied Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleApplications.map((item) => (
              <tr key={item.id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{item.id}</td>
                <td className="px-4 py-3">{item.company}</td>
                <td className="px-4 py-3">{item.role}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-teal-500/10 px-2.5 py-0.5 text-xs font-semibold text-teal-600 dark:text-teal-400">
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {item.applied_date || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
