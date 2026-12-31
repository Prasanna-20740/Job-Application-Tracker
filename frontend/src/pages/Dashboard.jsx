import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import {
  BriefcaseBusiness,
  CalendarDays,
  FileUp,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Send,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

import useAuth from '../hooks/useAuth';
import {
  useApplicationStore,
  selectFilteredApplications,
  selectPaginatedApplications,
  selectTotalPages,
} from '../store/applicationStore';

import ApplicationCard from '../components/applications/ApplicationCard';
import DashboardAnalytics from '../components/dashboard/DashboardAnalytics';
import RecommendedJobsSection from '../components/dashboard/RecommendedJobsSection';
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
  const { user } = useAuth();
  const isUserRole = user?.role === 'USER';
  const [searchParams, setSearchParams] = useSearchParams();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Zustand selectors
  const allApplications = useApplicationStore((state) => state.applications);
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

  // Summary statistics (always reflect real API data)
  const totalApplications = allApplications.length;
  const appliedCount = allApplications.filter((app) => app.status === 'APPLIED').length;
  const interviewCount = allApplications.filter((app) => app.status === 'INTERVIEW').length;
  const offerCount = allApplications.filter((app) => app.status === 'OFFER').length;
  const rejectedCount = allApplications.filter((app) => app.status === 'REJECTED').length;

  const responseCount = allApplications.filter(
    (app) => app.status && app.status !== 'APPLIED',
  ).length;
  const responseRate = totalApplications
    ? Math.round((responseCount / totalApplications) * 100)
    : 0;
  const interviewRate = totalApplications
    ? Math.round((interviewCount / totalApplications) * 100)
    : 0;

  const statCards = [
    {
      label: 'Total Applications',
      value: totalApplications,
      sub: 'All tracked submissions',
      status: 'ALL',
      icon: BriefcaseBusiness,
      accent: 'text-indigo-600 dark:text-indigo-400',
      badge: 'bg-indigo-500/10',
    },
    {
      label: 'Applied',
      value: appliedCount,
      sub: 'Awaiting response',
      status: 'APPLIED',
      icon: Send,
      accent: 'text-blue-600 dark:text-blue-400',
      badge: 'bg-blue-500/10',
    },
    {
      label: 'Interviews',
      value: interviewCount,
      sub: 'Interview stage',
      status: 'INTERVIEW',
      icon: Users,
      accent: 'text-amber-600 dark:text-amber-400',
      badge: 'bg-amber-500/10',
    },
    {
      label: 'Offers',
      value: offerCount,
      sub: 'Job offers received',
      status: 'OFFER',
      icon: Trophy,
      accent: 'text-emerald-600 dark:text-emerald-400',
      badge: 'bg-emerald-500/10',
    },
    {
      label: 'Rejected',
      value: rejectedCount,
      sub: 'Closed applications',
      status: 'REJECTED',
      icon: XCircle,
      accent: 'text-rose-600 dark:text-rose-400',
      badge: 'bg-rose-500/10',
    },
  ];

  const greetingName = user?.username || 'there';

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#13203B] via-[#1a2c50] to-[#1e325c] p-5 text-white shadow-md sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#FFC845]/10 blur-2xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FFC845]">
              Job Search Overview
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {greetingName}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-slate-200">
              Track every application, monitor your pipeline momentum, and explore personalized job matches.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-3 py-1 font-medium text-white backdrop-blur-xs">
                Response Rate: <strong className="text-[#FFC845]">{responseRate}%</strong>
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-medium text-white backdrop-blur-xs">
                Interview Rate: <strong className="text-[#FFC845]">{interviewRate}%</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={() => setDialogOpen(true)}
              className="bg-[#FFC845] font-semibold text-[#13203B] hover:bg-[#ffd66e]"
            >
              <Plus className="mr-1.5 size-4" />
              Add Application
            </Button>
            {isUserRole && (
              <Button
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                render={<Link to="/recommended-jobs" />}
              >
                <FileUp className="mr-1.5 size-4" />
                Upload Resume
              </Button>
            )}
            <Button
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              render={<Link to="/job-openings" />}
            >
              <BriefcaseBusiness className="mr-1.5 size-4" />
              View Jobs
            </Button>
          </div>
        </div>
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

      {/* Summary Cards (clickable filters) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          const active = filters.status === card.status;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => handleFilterChange(card.status)}
              className={`rounded-2xl border bg-card p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active ? 'border-primary ring-1 ring-primary/30' : 'border-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-muted-foreground">
                  {card.label}
                </p>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.badge}`}>
                  <Icon className={`size-4 ${card.accent}`} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                {card.value}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {card.sub}
              </p>
            </button>
          );
        })}
      </div>

      {/* Application Analytics */}
      <DashboardAnalytics applications={allApplications} />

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

      {/* Recommended Jobs For You (USER role only) */}
      {isUserRole && <RecommendedJobsSection />}
    </div>
  );
}

export default Dashboard;
