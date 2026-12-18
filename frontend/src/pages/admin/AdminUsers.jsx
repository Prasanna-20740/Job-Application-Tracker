
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  UserCheck,
  Search,
  Trash2,
  Eye,
} from 'lucide-react';

import api from '../../services/api';
import {
  formatEnumLabel,
  getStatusBadgeClass,
  getStatusDotClass,
} from '../../utils/formatEnum';
import useAuth from '../../hooks/useAuth';

export default function AdminUsers() {
  const {
    user: currentUser,
    startImpersonation,
    isImpersonating,
  } = useAuth();


  const navigate = useNavigate();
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

  const [impersonatingId, setImpersonatingId] = useState(null);
  const [impersonationError, setImpersonationError] = useState('');
    // Load users only while acting as admin
  useEffect(() => {
    let active = true;

    async function loadUsers() {
      setLoading(true);
      setError('');

      try {
        const res = await api.get('/admin/users');

        if (active) {
          setUsers(res.data?.users || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error ||
              'Unable to load users.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      active = false;
    };
  }, [isImpersonating]);
  // Delete user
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

      setUsers((prev) =>
        prev.filter((u) => u.id !== deleteTarget.id)
      );

      setDeleteTarget(null);
      setDeleteReason('');
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to delete user.'
      );
    } finally {
      setDeleting(false);
    }
  }

  // Impersonate user
  const handleImpersonate = useCallback(async (targetUser) => {
    if (isImpersonating || impersonatingId !== null) return;

    if (currentUser?.role !== 'ADMIN') {
      setImpersonationError('Only administrators can impersonate users.');
      return;
    }

    if (
      targetUser.id === currentUser?.id ||
      targetUser.role === 'ADMIN'
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Start impersonating ${targetUser.username || targetUser.email}?`
    );

    if (!confirmed) return;

    setImpersonatingId(targetUser.id);
    setImpersonationError('');

    try {
      const adminAccessToken = sessionStorage.getItem('access_token');
      if (!adminAccessToken) {
        throw new Error('Admin session expired. Please sign in again.');
      }

      const response = await api.post(
        `/admin/users/${targetUser.id}/impersonate`,
        {},
        {
          headers: {
            Authorization: `Bearer ${adminAccessToken}`,
          },
        },
      );

      startImpersonation(response.data);

      navigate(
        targetUser.role === 'HR' ? '/hr/dashboard' : '/dashboard',
        { replace: true }
      );

    } catch (err) {
      setImpersonationError(
        err.response?.data?.error ||
          err.message ||
          'Failed to impersonate user.'
      );
    } finally {
      setImpersonatingId(null);
    }
  }, [
  currentUser?.id,
  currentUser?.role,
  impersonatingId,
  isImpersonating,
  startImpersonation,
  navigate,
]);
  // Search and role filtering
  const activeRoleFilter =
    roleParam ||
    (selectedRole !== 'ALL' ? selectedRole : null);

  const visibleUsers = useMemo(
    () =>
      users.filter((u) => {
        if (activeRoleFilter && u.role !== activeRoleFilter) {
          return false;
        }

        if (!search.trim()) return true;

        const q = search.toLowerCase();

        return (
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.hr_details?.company_name || '').toLowerCase().includes(q) ||
          (u.hr_details?.hr_name || '').toLowerCase().includes(q) ||
          (u.hr_details?.cin_number || '').toLowerCase().includes(q)
        );
      }),
    [users, activeRoleFilter, search]
  );

  const heading =
    roleParam === 'HR' ? 'HR Management' : 'User Management';

  const totalCount = users.length;

  const adminCount = users.filter(
    (u) => u.role === 'ADMIN'
  ).length;

  const hrCount = users.filter(
    (u) => u.role === 'HR'
  ).length;

  // Reusable action buttons
  const renderActions = useCallback((u) => {
    const isCurrentUser = u.id === currentUser?.id;
    const isAdmin = u.role === 'ADMIN';

    return (
      <div className="flex flex-wrap items-center gap-2">
        {!isCurrentUser && !isAdmin && (
          <button
            type="button"
            disabled={
              isImpersonating || impersonatingId !== null
            }
            onClick={() => handleImpersonate(u)}
            className="inline-flex items-center gap-1 rounded-lg border border-primary/30 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Eye className="h-3.5 w-3.5" />
            {impersonatingId === u.id
              ? 'Starting...'
              : 'Impersonate'}
          </button>
        )}

        {!isCurrentUser && (
          <button
            type="button"
            onClick={() => {
              setDeleteTarget(u);
              setDeleteReason('');
              setError('');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        )}
      </div>
    );
  }, [currentUser?.id, handleImpersonate, impersonatingId, isImpersonating]);

  // TanStack Table column definitions
  const columns = useMemo(() => {
    if (roleParam === 'HR') {
      return [
        {
          accessorKey: 'id',
          header: 'ID',
          cell: ({ getValue }) => (
            <span className="font-medium">{getValue()}</span>
          ),
        },
        {
          id: 'hr_name',
          accessorFn: (row) =>
            row.hr_details?.hr_name || row.username,
          header: 'HR Name',
        },
        {
          accessorKey: 'email',
          header: 'Email',
          cell: ({ getValue }) => (
            <span className="text-muted-foreground">{getValue()}</span>
          ),
        },
        {
          id: 'company',
          accessorFn: (row) => row.hr_details?.company_name || '—',
          header: 'Company',
        },
        {
          id: 'company_type',
          accessorFn: (row) => row.hr_details?.company_type || '—',
          header: 'Company Type',
        },
        {
          id: 'cin',
          accessorFn: (row) => row.hr_details?.cin_number || '—',
          header: 'CIN',
        },
        {
          id: 'address',
          accessorFn: (row) => row.hr_details?.company_address || '—',
          header: 'Address',
        },
        {
          id: 'status',
          accessorFn: (row) =>
            row.hr_details?.approval_status ||
            row.approval_status ||
            'APPROVED',
          header: 'Status',
          cell: ({ getValue }) => {
            const status = getValue();

            return (
              <span className={getStatusBadgeClass(status)}>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(status)}`}
                />
                {formatEnumLabel(status)}
              </span>
            );
          },
        },
        {
          id: 'actions',
          header: 'Actions',
          enableSorting: false,
          cell: ({ row }) => renderActions(row.original),
        },
      ];
    }

    return [
      {
        accessorKey: 'id',
        header: 'ID',
        cell: ({ getValue }) => (
          <span className="font-medium">{getValue()}</span>
        ),
      },
      {
        accessorKey: 'username',
        header: 'Username',
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: ({ getValue }) => (
          <span className="text-muted-foreground">{getValue()}</span>
        ),
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ getValue }) => {
          const role = getValue();

          return (
            <span className={getStatusBadgeClass(role)}>
              <span
                className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(role)}`}
              />
              {formatEnumLabel(role)}
            </span>
          );
        },
      },
      {
        id: 'status',
        accessorFn: (row) => row.approval_status || 'APPROVED',
        header: 'Status',
        cell: ({ getValue }) => {
          const status = getValue();

          return (
            <span className={getStatusBadgeClass(status)}>
              <span
                className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(status)}`}
              />
              {formatEnumLabel(status)}
            </span>
          );
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => renderActions(row.original),
      },
    ];
  }, [
    roleParam,
    renderActions,
  ]);

  // Initialize TanStack Table
  const table = useReactTable({
    data: visibleUsers,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  // Loading state
  if (loading) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading users...
      </p>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {heading}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Registered accounts and assigned roles (
          {visibleUsers.length} shown).
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4 text-primary" />
            Total Accounts
          </div>

          <p className="mt-2 text-2xl font-bold">
            {totalCount}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserCheck className="h-4 w-4 text-teal-500" />
            HR Accounts
          </div>

          <p className="mt-2 text-2xl font-bold">
            {hrCount}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
            Admin Accounts
          </div>

          <p className="mt-2 text-2xl font-bold">
            {adminCount}
          </p>
        </div>
      </div>

      {/* Search and Filter */}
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

      {/* Impersonation Error */}
      {impersonationError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {impersonationError}
        </div>
      )}

      {/* TanStack User Table */}
      {visibleUsers.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No matching accounts found.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="px-4 py-3">
                        {header.isPlaceholder ? null : (
                          <button
                            type="button"
                            disabled={!header.column.getCanSort()}
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 disabled:cursor-default"
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}

                            {{
                              asc: ' ↑',
                              desc: ' ↓',
                            }[header.column.getIsSorted()] ?? ''}
                          </button>
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-border">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Page {table.getState().pagination.pageIndex + 1} of{' '}
              {Math.max(table.getPageCount(), 1)}
              {' · '}
              {visibleUsers.length} accounts
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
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
              This permanently deletes the user and all their records
              from the database.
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
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteReason('');
                }}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting || !deleteReason.trim()}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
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
