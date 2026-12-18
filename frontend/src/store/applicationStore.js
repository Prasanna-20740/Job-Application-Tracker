import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
} from '../services/applicationService';
const DEFAULT_PAGE_SIZE = 5;

export const useApplicationStore = create(
  devtools(
    (set, get) => ({
      // Application list
      applications: [],

      // Loading and error
      loading: false,
      error: '',

      // Filter state
      filters: {
        status: 'ALL',
      },

      // Pagination state
      pagination: {
        currentPage: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      },

      // Fetch applications from backend
      fetchApplications: async () => {
        set({ loading: true, error: '' }, false, 'applications/fetchStart');

        try {
          const data = await getApplications();

          set(
            {
              applications: data.applications || [],
              loading: false,
            },
            false,
            'applications/fetchSuccess',
          );
        } catch (error) {
          set(
            {
              loading: false,
              error:
                error.response?.data?.error || 'Failed to load applications',
            },
            false,
            'applications/fetchError',
          );
        }
      },

      // Add new application
      addApplication: async (applicationData) => {
        set({ error: '' });

        try {
          const result = await createApplication(applicationData);

          set(
            (state) => ({
              applications: [result.application, ...state.applications],
              pagination: {
                ...state.pagination,
                currentPage: 1,
              },
            }),
            false,
            'applications/add',
          );

          return result;
        } catch (error) {
          set({
            error:
              error.response?.data?.error || 'Failed to create application',
          });

          throw error;
        }
      },

      // Update application status
      updateStatus: async (applicationId, newStatus) => {
        const previousApplications = get().applications;

        // Optimistic update
        set(
          (state) => ({
            applications: state.applications.map((application) =>
              application.id === applicationId
                ? { ...application, status: newStatus }
                : application,
            ),
            error: '',
          }),
          false,
          'applications/updateStatus',
        );

        try {
          await updateApplication(applicationId, {
            status: newStatus,
          });

          return true;
        } catch (error) {
          set(
            {
              applications: previousApplications,
              error:
                error.response?.data?.error ||
                'Failed to update application status',
            },
            false,
            'applications/updateStatusError',
          );

          return false;
        }
      },

      // Delete application
      deleteApplication: async (applicationId) => {
        set({ error: '' });

        try {
          await deleteApplication(applicationId);

          set(
            (state) => ({
              applications: state.applications.filter(
                (application) => application.id !== applicationId,
              ),
            }),
            false,
            'applications/delete',
          );

          return true;
        } catch (error) {
          set({
            error:
              error.response?.data?.error || 'Failed to delete application',
          });

          return false;
        }
      },

      // Change status filter
      setStatusFilter: (status) => {
        set(
          (state) => ({
            filters: {
              ...state.filters,
              status,
            },
            pagination: {
              ...state.pagination,
              currentPage: 1,
            },
          }),
          false,
          'filters/setStatus',
        );
      },

      // Change current page
      setCurrentPage: (page) => {
        set(
          (state) => ({
            pagination: {
              ...state.pagination,
              currentPage: page,
            },
          }),
          false,
          'pagination/setCurrentPage',
        );
      },
    }),
    { name: 'ApplicationStore' },
  ),
);

// Selector: filter applications by status
export const selectFilteredApplications = (state) => {
  const { applications, filters } = state;

  if (filters.status === 'ALL') {
    return applications;
  }

  return applications.filter(
    (application) => application.status === filters.status,
  );
};

// Selector: get current page applications
export const selectPaginatedApplications = (state) => {
  const filteredApplications = selectFilteredApplications(state);
  const { currentPage, pageSize } = state.pagination;

  const startIndex = (currentPage - 1) * pageSize;

  return filteredApplications.slice(startIndex, startIndex + pageSize);
};

// Selector: calculate total pages
export const selectTotalPages = (state) => {
  const filteredApplications = selectFilteredApplications(state);
  const { pageSize } = state.pagination;

  return Math.max(1, Math.ceil(filteredApplications.length / pageSize));
};
