
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Centralized API error messages
export function getApiErrorMessage(error) {
  if (!error.response) {
    return 'Unable to connect to the server. Please check your internet connection.';
  }

  const status = error.response.status;

  const messages = {
    400: 'Invalid request. Please check your input.',
    401: 'Your session has expired. Please log in again.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'This request conflicts with existing data.',
    422: 'Please check the submitted information.',
    429: 'Too many requests. Please try again later.',
    500: 'Internal server error. Please try again later.',
    502: 'The server is temporarily unavailable.',
    503: 'Service is temporarily unavailable. Please try again later.',
  };

  return (
    error.response.data?.message ||
    error.response.data?.error ||
    messages[status] ||
    'Something went wrong. Please try again.'
  );
}

// Attach access token to API requests
api.interceptors.request.use(
  (config) => {
    const existingAuthorization = config.headers?.Authorization;

    // Preserve an explicitly supplied refresh token
    if (!existingAuthorization) {
      const isAdminPage =
        window.location.pathname === '/admin' ||
        window.location.pathname.startsWith('/admin/');
      const isImpersonating =
        sessionStorage.getItem('is_impersonating') === 'true';
      const adminAccessToken =
        isAdminPage && isImpersonating
          ? sessionStorage.getItem('admin_access_token')
          : null;
      const accessToken =
        adminAccessToken || sessionStorage.getItem('access_token');

      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Prevent multiple simultaneous refresh requests
let refreshPromise = null;
let adminRefreshPromise = null;

export function refreshAdminAccessToken() {
  const refreshToken = sessionStorage.getItem('refresh_token');

  if (!refreshToken) {
    return Promise.reject(new Error('Admin refresh token is unavailable.'));
  }

  if (!adminRefreshPromise) {
    adminRefreshPromise = api
      .post(
        '/auth/refresh',
        {},
        {
          headers: {
            Authorization: `Bearer ${refreshToken}`,
          },
        },
      )
      .then((response) => {
        const newAccessToken = response.data.access_token;
        if (!newAccessToken) {
          throw new Error('Admin access token refresh failed.');
        }

        sessionStorage.setItem('admin_access_token', newAccessToken);
        return newAccessToken;
      })
      .finally(() => {
        adminRefreshPromise = null;
      });
  }

  return adminRefreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (sessionStorage.getItem('is_impersonating') === 'true') {
      const adminAccessToken = sessionStorage.getItem('admin_access_token');
      const authorization =
        originalRequest?.headers?.Authorization ||
        originalRequest?.headers?.get?.('Authorization');
      const usedAdminToken =
        adminAccessToken &&
        authorization === `Bearer ${adminAccessToken}`;
      const isAuthRefresh = originalRequest?.url?.includes('/auth/refresh');

      if (
        error.response?.status === 401 &&
        usedAdminToken &&
        originalRequest &&
        !originalRequest._retry &&
        !isAuthRefresh
      ) {
        originalRequest._retry = true;

        try {
          const newAccessToken = await refreshAdminAccessToken();
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          refreshError.userMessage =
            'Admin session expired. Stop impersonation and sign in again.';
          return Promise.reject(refreshError);
        }
      }

       error.userMessage =
         'Impersonation session expired. Stop impersonation to return to your admin session.';
       return Promise.reject(error);
    }
    // Handle unauthorized requests using the existing refresh flow
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/logout')
    ) {
      const refreshToken = sessionStorage.getItem('refresh_token');

      if (!refreshToken) {
        clearAuthSession();
        error.userMessage = getApiErrorMessage(error);
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post(
              '/auth/refresh',
              {},
              {
                headers: {
                  Authorization: `Bearer ${refreshToken}`,
                },
              },
            )
            .then((response) => {
              const newAccessToken = response.data.access_token;

              sessionStorage.setItem('access_token', newAccessToken);

              return newAccessToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newAccessToken = await refreshPromise;

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        clearAuthSession();
        refreshError.userMessage = getApiErrorMessage(refreshError);
        return Promise.reject(refreshError);
      }
    }

    // Attach a consistent message to every API error
    error.userMessage = getApiErrorMessage(error);

    // Log unexpected server and network errors
    if (error.response?.status >= 500 || !error.response) {
      console.error('API Error:', {
        message: error.userMessage,
        status: error.response?.status,
        url: originalRequest?.url,
      });
    }

    return Promise.reject(error);
  },
);

function clearAuthSession() {
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('refresh_token');
  sessionStorage.removeItem('user');

  window.dispatchEvent(new Event('auth:logout'));
}

export default api;
