
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';

import ApplicationForm from '../components/applications/ApplicationForm';
import ResumeUpload from '../components/applications/ResumeUpload';
import { getApplications } from '../services/applicationService';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { toast } from 'sonner';

import {
  BriefcaseBusiness,
  SearchX,
  Plus,
  RefreshCw,
} from 'lucide-react';

const PAGE_SIZE = 10;

async function fetchAllApplications() {
  const firstResponse = await getApplications({
    page: 1,
    per_page: PAGE_SIZE,
  });

  const applications = [...(firstResponse.applications || [])];
  const totalPages = firstResponse.pagination?.total_pages || 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const response = await getApplications({
      page,
      per_page: PAGE_SIZE,
    });

    applications.push(...(response.applications || []));
  }

  return applications;
}

function escapeCSV(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export default function Applications() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState([
    { id: 'applied_date', desc: true },
  ]);

  // Row selection state
  const [rowSelection, setRowSelection] = useState({});

  // Manual page number input
  const [pageInput, setPageInput] = useState('1');

    // Chrome Extension job details
  const [extensionInitialData] = useState(() => {
    const params = new URLSearchParams(window.location.search);

    const company = params.get('company')?.trim() || '';
    const role = params.get('role')?.trim() || '';
    const jobUrl = params.get('job_url')?.trim() || '';

    if (!company && !role) return null;

    return {
      company,
      role,
      status: 'APPLIED',
      notes: jobUrl ? `Job URL: ${jobUrl}` : '',
    };
  });

  // Remove query parameters after reading the extension data
  useEffect(() => {
    if (!extensionInitialData) return;

    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${window.location.hash}`,
    );
  }, [extensionInitialData]);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const applications = await fetchAllApplications();
      setData(applications);
    } catch (err) {
      const message =
        err.response?.data?.error ||
        'Failed to load applications';

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const columns = useMemo(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <input
            type="checkbox"
            aria-label="Select all rows on this page"
            checked={table.getIsAllPageRowsSelected()}
            ref={(element) => {
              if (element) {
                element.indeterminate =
                  table.getIsSomePageRowsSelected();
              }
            }}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`Select ${row.original.company}`}
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
        enableSorting: false,
      },
      {
        accessorKey: 'company',
        header: 'Company',
        cell: ({ row }) => (
          <span className="font-medium">
            {row.original.company}
          </span>
        ),
      },
      {
        accessorKey: 'role',
        header: 'Job Role',
      },
      {
        accessorKey: 'applied_date',
        header: 'Applied Date',
        sortingFn: (rowA, rowB, columnId) =>
          String(rowA.getValue(columnId) || '').localeCompare(
            String(rowB.getValue(columnId) || ''),
          ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {row.original.status.replaceAll('_', ' ')}
          </span>
        ),
      },
      {
        id: 'resume',
        header: 'Resume',
        cell: ({ row }) => (
          <div className="w-full min-w-0 max-w-[190px]">
             <ResumeUpload
                applicationId={row.original.id}
                resumePath={row.original.resume_path}
             />
           </div>
        ),
      },
    ],
    [],
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      rowSelection,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    getRowId: (row) => String(row.id),

    globalFilterFn: (row, columnId, filterValue) => {
      const company = String(
        row.original.company || '',
      ).toLowerCase();

      return company.includes(
        String(filterValue).toLowerCase(),
      );
    },

    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),

    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: PAGE_SIZE,
      },
    },
  });

  const pageCount = table.getPageCount();
  const currentPage = table.getState().pagination.pageIndex + 1;

  // Keep manual page input synchronized with arrow navigation
  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  function handlePageInput(event) {
    setPageInput(event.target.value);
  }

  function handlePageSubmit(event) {
    if (event.key === 'Enter') {
      const page = Number(pageInput);

      if (
        Number.isInteger(page) &&
        page >= 1 &&
        page <= pageCount
      ) {
        table.setPageIndex(page - 1);
      } else {
        setPageInput(String(currentPage));
        toast.error(`Enter a page number between 1 and ${pageCount}`);
      }
    }
  }

  function exportCSV() {
    const selectedRows = table.getSelectedRowModel().rows;

    const rowsToExport =
      selectedRows.length > 0
        ? selectedRows
        : table.getFilteredRowModel().rows;

    if (rowsToExport.length === 0) {
      toast.error('No applications available to export');
      return;
    }

    const headers = [
      'ID',
      'Company',
      'Role',
      'Applied Date',
      'Status',
      'Notes',
    ];

    const csvRows = rowsToExport.map(({ original }) =>
      [
        original.id,
        original.company,
        original.role,
        original.applied_date,
        original.status,
        original.notes,
      ]
        .map(escapeCSV)
        .join(','),
    );

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...csvRows,
    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' },
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'applications.csv';
    link.click();

    URL.revokeObjectURL(url);

    toast.success(
      `${rowsToExport.length} applications exported successfully`,
    );
  }

  function handleApplicationSuccess() {
    setRowSelection({});
    loadApplications();
    toast.success('Application added successfully');
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Applications
        </h1>
        <p className="text-sm text-muted-foreground">
          Search, sort and manage your job applications.
        </p>
      </div>

      <section className="rounded-xl border bg-card p-4 md:p-6">
        <h2 className="mb-4 text-lg font-semibold">
          Add New Application
        </h2>

        <ApplicationForm
           onSuccess={handleApplicationSuccess}
           initialData={extensionInitialData}
        />
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-4 md:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">
              All Applications
            </h2>
            <p className="text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} applications found
            </p>
          </div>

          <button
            type="button"
            onClick={exportCSV}
            disabled={loading || data.length === 0}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Export CSV
          </button>
        </div>

        <input
          type="search"
          value={globalFilter}
          onChange={(event) => {
            setGlobalFilter(event.target.value);
            table.setPageIndex(0);
          }}
          placeholder="Search by company name..."
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30 sm:max-w-sm"
        />

        {loading ? (
          <p className="py-8 text-center text-muted-foreground">
            Loading applications...
          </p>
        ) : error ? (
          <div className="space-y-3 py-6 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <button
              type="button"
              onClick={loadApplications}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>

                          {header.isPlaceholder ? null : header.column.getCanSort() ? (
                            <button
                               type="button"
                               onClick={header.column.getToggleSortingHandler()}
                               className="inline-flex items-center gap-1 font-semibold"
                            >
                              {flexRender(
                                 header.column.columnDef.header,
                                 header.getContext(),
                              )}

                              {{
                                asc: ' ↑',
                                desc: ' ↓',
                              }[header.column.getIsSorted()] ?? ''}
                              </button>
                            ) : (
                              flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )
                            )}

                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>

                <TableBody>
                  {table.getRowModel().rows.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={
                          row.getIsSelected() ? 'selected' : undefined
                        }
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))

                  ) : (
  <TableRow>
    <TableCell
      colSpan={columns.length}
      className="p-0"
    >
      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <BriefcaseBusiness className="h-8 w-8 text-primary" />
          </div>

          <h3 className="text-lg font-semibold">
            No applications yet
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
            Start tracking your job search journey.
            Add your first application to manage its status,
            resume and interview progress.
          </p>

          <button
            type="button"
            onClick={() => {
              document
                .querySelector('main')
                ?.scrollTo({ top: 0, behavior: 'smooth' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Your First Application
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
            <SearchX className="h-7 w-7 text-muted-foreground" />
          </div>

          <h3 className="text-base font-semibold">
            No matching applications
          </h3>

          <p className="mt-2 text-sm text-muted-foreground">
            No company matches "{globalFilter}".
            Try another search keyword.
          </p>

          <button
            type="button"
            onClick={() => setGlobalFilter('')}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted"
          >
            <RefreshCw className="h-4 w-4" />
            Clear Search
          </button>
        </div>
      )}
    </TableCell>
  </TableRow>
)}

                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-sm text-muted-foreground">
                {Object.values(rowSelection).filter(Boolean).length}{' '}
                row(s) selected
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm">Page</span>

                <input
                  type="number"
                  min="1"
                  max={Math.max(pageCount, 1)}
                  value={pageInput}
                  onChange={handlePageInput}
                  onKeyDown={handlePageSubmit}
                  onBlur={() => {
                    const page = Number(pageInput);

                    if (
                      !Number.isInteger(page) ||
                      page < 1 ||
                      page > pageCount
                    ) {
                      setPageInput(String(currentPage));
                    }
                  }}
                  className="w-16 rounded-lg border border-input bg-background px-2 py-2 text-center text-sm"
                />

                <span className="text-sm">
                  of {pageCount}
                </span>

                <button
                  type="button"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
