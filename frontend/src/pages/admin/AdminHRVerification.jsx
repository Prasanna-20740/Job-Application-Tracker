import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, XCircle, Building2, Eye } from 'lucide-react';
import api from '../../services/api';
import { formatEnumLabel, getStatusBadgeClass, getStatusDotClass } from '../../utils/formatEnum';

export default function AdminHRVerification() {
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/hr-requests');
      setRequests(res.data?.requests || []);
      setSummary(res.data?.summary || { total: 0, pending: 0, approved: 0, rejected: 0 });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load HR verification requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await api.get('/admin/hr-requests');
        if (active) {
          setRequests(res.data?.requests || []);
          setSummary(res.data?.summary || { total: 0, pending: 0, approved: 0, rejected: 0 });
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Failed to load HR verification requests.');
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

  async function handleApprove(req) {
    if (!window.confirm(`Approve HR registration for ${req.company_name} (${req.hr_email})?`)) {
      return;
    }
    setActionLoading(true);
    try {
      await api.post(`/admin/hr-requests/${req.id}/approve`);
      setSelected(null);
      await loadRequests();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve request.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(req) {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setError('Rejection reason is required.');
      return;
    }
    if (!window.confirm(`Reject HR registration for ${req.company_name}?`)) {
      return;
    }
    setActionLoading(true);
    try {
      await api.post(`/admin/hr-requests/${req.id}/reject`, {
        rejection_reason: trimmed,
      });
      setRejectReason('');
      setSelected(null);
      await loadRequests();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject request.');
    } finally {
      setActionLoading(false);
    }
  }

  const filtered = requests.filter((r) => {
    if (statusFilter !== 'ALL' && r.approval_status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (r.company_name || '').toLowerCase().includes(q) ||
      (r.hr_name || '').toLowerCase().includes(q) ||
      (r.hr_email || '').toLowerCase().includes(q) ||
      (r.cin_number || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">HR Verification</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review, approve, or reject company HR registration requests.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="h-4 w-4 text-primary" /> Total HR Requests
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4 text-amber-500" /> Pending Requests
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.pending}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Approved HR
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.approved}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <XCircle className="h-4 w-4 text-rose-500" /> Rejected HR
          </div>
          <p className="mt-2 text-2xl font-bold">{summary.rejected}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, HR name, email, or CIN..."
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm sm:max-w-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading HR requests...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No HR registration requests found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Company Name</th>
                <th className="px-4 py-3">HR Name</th>
                <th className="px-4 py-3">HR Email</th>
                <th className="px-4 py-3">CIN</th>
                <th className="px-4 py-3">Company Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((req) => (
                <tr key={req.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{req.company_name}</td>
                  <td className="px-4 py-3">{req.hr_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{req.hr_email}</td>
                  <td className="px-4 py-3 font-mono text-xs">{req.cin_number || '—'}</td>
                  <td className="px-4 py-3">{req.company_type}</td>
                  <td className="px-4 py-3">
                    <span className={getStatusBadgeClass(req.approval_status)}>
                      <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(req.approval_status)}`} />
                      {formatEnumLabel(req.approval_status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(req);
                        setRejectReason('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail & Review Panel */}
      {selected && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold">{selected.company_name}</h2>
              <p className="text-sm text-muted-foreground">
                {selected.company_type} • CIN: {selected.cin_number || 'Not provided'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs text-muted-foreground hover:underline"
            >
              Close
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <p><strong>HR Name:</strong> {selected.hr_name}</p>
            <p><strong>HR Email:</strong> {selected.hr_email}</p>
            <p><strong>Address:</strong> {selected.company_address}</p>
            <p className="flex items-center gap-2">
              <strong>Status:</strong>
              <span className={getStatusBadgeClass(selected.approval_status)}>
                <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(selected.approval_status)}`} />
                {formatEnumLabel(selected.approval_status)}
              </span>
            </p>
            {selected.rejection_reason && (
              <p className="sm:col-span-2 text-rose-600">
                <strong>Rejection Reason:</strong> {selected.rejection_reason}
              </p>
            )}
          </div>

          {selected.approval_status === 'PENDING' && (
            <div className="mt-5 space-y-3 border-t border-border pt-4">
              <textarea
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter rejection reason (required if rejecting)..."
                className="w-full rounded-lg border border-input bg-background p-2.5 text-sm"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleApprove(selected)}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve HR
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleReject(selected)}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  Reject HR
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
