
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';

import {
  useApplicationStore,
  selectFilteredApplications,
  selectPaginatedApplications,
  selectTotalPages,
} from '../store/applicationStore';

const STATUSES = [
  'APPLIED',
  'PHONE_SCREEN',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
];

export default function Dashboard() {
  const [searchParams, setSearchParams] = useSearchParams();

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

  const updateStatus = useApplicationStore(
    (state) => state.updateStatus,
  );

  const setStatusFilter = useApplicationStore(
    (state) => state.setStatusFilter,
  );

  const setCurrentPage = useApplicationStore(
    (state) => state.setCurrentPage,
  );

  // Fetch applications on page load
  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Read URL parameters and update Zustand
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

  // Update URL when status filter changes
  const handleStatusChange = (status) => {
    setStatusFilter(status);

    const params = new URLSearchParams();

    if (status !== 'ALL') {
      params.set('status', status);
    }

    setSearchParams(params);
  };

  // Update URL when pagination changes
  const handlePageChange = (page) => {
    const safePage = Math.max(1, Math.min(page, totalPages));

    setCurrentPage(safePage);

    const params = new URLSearchParams();

    if (filters.status !== 'ALL') {
      params.set('status', filters.status);
    }

    if (safePage > 1) {
      params.set('page', String(safePage));
    }

    setSearchParams(params);
  };

  if (loading) {
    return (
      <main>
        <h1>Dashboard</h1>
        <p>Loading applications...</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Dashboard</h1>

      {error && (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={fetchApplications}>
            Retry
          </button>
        </div>
      )}

      <h2>My Applications</h2>

      {/* Status filter */}
      <div className="application-filters">
        <label htmlFor="status-filter">Filter by Status:</label>

        <select
          id="status-filter"
          value={filters.status}
          onChange={(event) => handleStatusChange(event.target.value)}
        >
          <option value="ALL">All Applications</option>

          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {/* Application list */}
      {filteredApplications.length === 0 && !error ? (
        <p>No applications found.</p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Applied Date</th>
              </tr>
            </thead>

            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td>{application.company}</td>
                  <td>{application.role}</td>

                  <td>
                    <select
                      value={application.status}
                      onChange={(event) =>
                        updateStatus(
                          application.id,
                          event.target.value,
                        )
                      }
                      aria-label={`Status for ${application.company}`}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td>{application.applied_date || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="pagination">
            <button
              type="button"
              disabled={pagination.currentPage <= 1}
              onClick={() =>
                handlePageChange(pagination.currentPage - 1)
              }
            >
              Previous
            </button>

            <span>
              Page {pagination.currentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={pagination.currentPage >= totalPages}
              onClick={() =>
                handlePageChange(pagination.currentPage + 1)
              }
            >
              Next
            </button>
          </div>
        </>
      )}
    </main>
  );
}
