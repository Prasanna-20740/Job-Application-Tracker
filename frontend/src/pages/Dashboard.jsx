import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import {
  BriefcaseBusiness,
  CalendarDays,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  useApplicationStore,
  selectFilteredApplications,
  selectPaginatedApplications,
  selectTotalPages,
} from '../store/applicationStore';

import ApplicationCard from '../components/applications/ApplicationCard';
const ApplicationForm = lazy(
  () => import('../components/applications/ApplicationForm'),
);

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const STATUSES = ['APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED'];

function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Zustand selectors
  const applications = useApplicationStore(
    useShallow(selectPaginatedApplications),
  );

  const filteredApplications = useApplicationStore(
    useShallow(selectFilteredApplications),
  );

  const totalPages = useApplicationStore(selectTotalPages);

  const loading = useApplicationStore((state) => state.loading);
  const error = useApplicationStore((state) => state.error);
  const filters = useApplicationStore((state) => state.filters);
  const pagination = useApplicationStore((state) => state.pagination);

  // Zustand actions
  const fetchApplications = useApplicationStore(
    (state) => state.fetchApplications,
  );

  const updateStatus = useApplicationStore((state) => state.updateStatus);

  const deleteApplication = useApplicationStore(
    (state) => state.deleteApplication,
  );

  const setStatusFilter = useApplicationStore((state) => state.setStatusFilter);

  const setCurrentPage = useApplicationStore((state) => state.setCurrentPage);

  // Fetch applications on page load
  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Sync URL parameters with Zustand
  const urlQuery = searchParams.toString();

  useEffect(() => {
    const params = new URLSearchParams(urlQuery);

    const urlStatus = params.get('status') || 'ALL';
    const parsedPage = Number(params.get('page')) || 1;

    const validStatus = ['ALL', ...STATUSES].includes(urlStatus)
      ? urlStatus
      : 'ALL';

    const validPage = Math.max(1, parsedPage);

    if (filters.status !== validStatus) {
      setStatusFilter(validStatus);
    }

    if (pagination.currentPage !== validPage) {
      setCurrentPage(validPage);
    }
  }, [
    urlQuery,
    filters.status,
    pagination.currentPage,
    setStatusFilter,
    setCurrentPage,
  ]);

  // Update URL when filter or page changes
  function updateURL(status, page) {
    const params = new URLSearchParams();

    if (status !== 'ALL') {
      params.set('status', status);
    }

    if (page > 1) {
      params.set('page', String(page));
    }

    setSearchParams(params);
  }

  function handleFilterChange(status) {
    setStatusFilter(status);
    setCurrentPage(1);
    updateURL(status, 1);
  }

  function handlePageChange(page) {
    setCurrentPage(page);
    updateURL(filters.status, page);
  }

  // Update application status
  const handleStatusChange = useCallback(
    async (applicationId, newStatus) => {
      const success = await updateStatus(applicationId, newStatus);

      if (success) {
        toast.success('Application status updated successfully');
      } else {
        toast.error('Failed to update application status');
      }
    },
    [updateStatus],
  );

  const handleCardStatusChange = useCallback(
    (newStatus, applicationId) => {
      handleStatusChange(applicationId, newStatus);
    },
    [handleStatusChange],
  );

  // Handle application deletion
  const handleDeleteApplication = useCallback(
    async (applicationId) => {
      const success = await deleteApplication(applicationId);

      if (success) {
        toast.success('Application deleted successfully');
      } else {
        toast.error('Failed to delete application');
      }
    },
    [deleteApplication],
  );

  // Handle successful application creation
  function handleApplicationAdded() {
    setDialogOpen(false);
    setCurrentPage(1);
    updateURL(filters.status, 1);
    toast.success('Application added successfully');
  }

  // Summary statistics
  const totalApplications = filteredApplications.length;
  const interviewCount = filteredApplications.filter(
    (app) => app.status === 'INTERVIEW',
  ).length;
  const offerCount = filteredApplications.filter(
    (app) => app.status === 'OFFER',
  ).length;

  return (
    <div className="space-y-8">
      {/* Dashboard Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Track and manage your job applications in one place.
          </p>
        </div>

        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 size-4" />
          Add Application
        </Button>
      </div>

      {/* Add Application Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Application</DialogTitle>
            <DialogDescription>
              Enter the details of your job application.
            </DialogDescription>
          </DialogHeader>

          {dialogOpen && (
            <Suspense fallback={null}>
              <ApplicationForm onSuccess={handleApplicationAdded} />
            </Suspense>
          )}
        </DialogContent>
      </Dialog>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Total Applications
            </p>
            <BriefcaseBusiness className="size-5 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {totalApplications}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Applications matching your filter
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Interviews
            </p>
            <Users className="size-5 text-yellow-500" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {interviewCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Interview stage applications
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Offers</p>
            <Trophy className="size-5 text-green-500" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {offerCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Job offers received
          </p>
        </div>
      </div>

      {/* Applications Section */}
      <section className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Your Applications
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your applications and track their progress.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <Select value={filters.status} onValueChange={handleFilterChange}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="ALL">All Applications</SelectItem>
                {STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.replaceAll('_', ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Grid / Table Toggle */}
            <Button
              type="button"
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="icon"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid className="size-4" />
            </Button>

            <Button
              type="button"
              variant={viewMode === 'table' ? 'default' : 'outline'}
              size="icon"
              aria-label="Table view"
              onClick={() => setViewMode('table')}
            >
              <List className="size-4" />
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-xl border border-border bg-muted"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p className="font-medium text-destructive">
              Failed to load applications
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => fetchApplications()}
            >
              <RefreshCw className="mr-2 size-4" />
              Try Again
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredApplications.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <CalendarDays className="mx-auto size-10 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">
              No applications found
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Add your first job application to get started.
            </p>
            <Button className="mt-5" onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 size-4" />
              Add Application
            </Button>
          </div>
        )}

        {/* Grid View */}
        {!loading &&
          !error &&
          filteredApplications.length > 0 &&
          viewMode === 'grid' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {applications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  onStatusChange={handleCardStatusChange}
                  onDelete={handleDeleteApplication}
                />
              ))}
            </div>
          )}

        {/* Table View */}
        {!loading &&
          !error &&
          filteredApplications.length > 0 &&
          viewMode === 'table' && (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Company</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applied Date</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {applications.map((application) => (
                    <TableRow key={application.id}>
                      <TableCell className="font-medium">
                        {application.company}
                      </TableCell>

                      <TableCell>{application.role}</TableCell>

                      <TableCell>
                        <Select
                          value={application.status}
                          onValueChange={(newStatus) =>
                            handleStatusChange(application.id, newStatus)
                          }
                        >
                          <SelectTrigger className="w-[160px]">
                            <SelectValue />
                          </SelectTrigger>

                          <SelectContent>
                            {STATUSES.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status.replaceAll('_', ' ')}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      <TableCell>{application.applied_date || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
      </section>

      {/* Pagination */}
      {!loading && !error && filteredApplications.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-5 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Page {pagination.currentPage} of {totalPages}
          </p>

          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={pagination.currentPage <= 1}
              onClick={() => handlePageChange(pagination.currentPage - 1)}
            >
              Previous
            </Button>

            <Button
              variant="outline"
              disabled={pagination.currentPage >= totalPages}
              onClick={() => handlePageChange(pagination.currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
