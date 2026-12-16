import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, ShieldCheck, UserCheck, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import useAuth from '../../hooks/useAuth';

const ROLE_BADGES = {
  ADMIN: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  HR: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
  USER: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
};

const STATUS_BADGES = {
  APPROVED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  PENDING: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  REJECTED: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
};

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState('USER');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const res = await api.get('/admin/users');
        if (active) setUsers(res.data?.users || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error || 'Unable to load users.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUsers();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="text-sm text-muted-foreground">Loading users...</p>;
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const trimmed = deleteReason.trim();
    if (!trimmed) {
      setError('Please enter a reason for deleting this user.');
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/admin/users/${deleteTarget.id}`, {
        data: { reason: trimmed },
      });
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
      setDeleteReason('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user.');
    } finally {
      setDeleting(false);
    }
  }

  const activeRoleFilter = roleParam || (selectedRole !== 'ALL' ? selectedRole : null);

  const visibleUsers = users.filter((u) => {
    if (activeRoleFilter && u.role !== activeRoleFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (u.username || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.hr_details?.company_name || '').toLowerCase().includes(q) ||
      (u.hr_details?.hr_name || '').toLowerCase().includes(q) ||
      (u.hr_details?.cin_number || '').toLowerCase().includes(q)
    );
  });

  const heading = roleParam === 'HR' ? 'HR Management' : 'User Management';

  const totalCount = users.length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const hrCount = users.filter((u) => u.role === 'HR').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Registered accounts and assigned roles ({visibleUsers.length} shown).
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4 text-primary" /> Total Accounts
          </div>
          <p className="mt-2 text-2xl font-bold">{totalCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserCheck className="h-4 w-4 text-teal-500" /> HR Accounts
          </div>
          <p className="mt-2 text-2xl font-bold">{hrCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-indigo-500" /> Admin Accounts
          </div>
          <p className="mt-2 text-2xl font-bold">{adminCount}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, email, company, CIN..."
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm"
          />
        </div>

        {!roleParam && (
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="ALL">All Roles</option>
            <option value="USER">USER</option>
            <option value="HR">HR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        )}
      </div>

      {/* Table */}
      {visibleUsers.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No matching accounts found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              {roleParam === 'HR' ? (
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">HR Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Company Type</th>
                  <th className="px-4 py-3">CIN</th>
                  <th className="px-4 py-3">Address</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-border">
              {visibleUsers.map((u) =>
                roleParam === 'HR' ? (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{u.id}</td>
                    <td className="px-4 py-3">{u.hr_details?.hr_name || u.username}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3">{u.hr_details?.company_name || '—'}</td>
                    <td className="px-4 py-3">{u.hr_details?.company_type || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{u.hr_details?.cin_number || '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.hr_details?.company_address || '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGES[u.hr_details?.approval_status || u.approval_status || 'APPROVED'] || ''
                        }`}
                      >
                        {u.hr_details?.approval_status || u.approval_status || 'APPROVED'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.id !== currentUser?.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(u);
                            setDeleteReason('');
                            setError('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{u.id}</td>
                    <td className="px-4 py-3">{u.username}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ROLE_BADGES[u.role] || 'bg-primary/10 text-primary'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGES[u.approval_status || 'APPROVED'] || ''
                        }`}
                      >
                        {u.approval_status || 'APPROVED'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.id !== currentUser?.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(u);
                            setDeleteReason('');
                            setError('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <h2 className="text-lg font-bold text-rose-600">
              Delete User: {deleteTarget.email}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              This permanently deletes the user and all their records from the database.
            </p>
            <textarea
              rows={3}
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Enter reason for deleting this user (required)..."
              className="mt-3 w-full rounded-lg border border-input bg-background p-2.5 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
