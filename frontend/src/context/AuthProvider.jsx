
import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import { AuthContext } from './AuthContext';
import api from '../services/api';

// Clear private application data from the browser cache.
async function clearOfflineApplicationCache() {
  try {
    if ('caches' in window) {
      await window.caches.delete('jobtrack-user-applications');
    }
  } catch (error) {
    console.error('Unable to clear offline application cache:', error);
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedUser = sessionStorage.getItem('user');

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(true);

  const [isImpersonating, setIsImpersonating] = useState(
    () => sessionStorage.getItem('is_impersonating') === 'true',
  );

  // Login
  const login = useCallback((data) => {
    // Remove previously cached private application data.
    void clearOfflineApplicationCache();

    sessionStorage.setItem('access_token', data.access_token);
    sessionStorage.setItem('refresh_token', data.refresh_token);
    sessionStorage.setItem('user', JSON.stringify(data.user));

    setUser(data.user);
  }, []);

  // Start admin impersonation.
  const startImpersonation = useCallback((data) => {
    const currentAccessToken = sessionStorage.getItem('access_token');
    const currentUser = sessionStorage.getItem('user');

    if (!currentAccessToken || !currentUser) {
      throw new Error('Original admin session is unavailable.');
    }

    if (!data?.access_token || !data?.user) {
      throw new Error('Invalid impersonation response.');
    }

    // Preserve the original admin session.
    sessionStorage.setItem('admin_access_token', currentAccessToken);
    sessionStorage.setItem('admin_user', currentUser);

    // Switch to the target user's identity.
    sessionStorage.setItem('access_token', data.access_token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
    sessionStorage.setItem('is_impersonating', 'true');

    void clearOfflineApplicationCache();

    setIsImpersonating(true);
    setUser(data.user);
  }, []);

  // Stop admin impersonation.
  const stopImpersonation = useCallback(() => {
    const adminAccessToken = sessionStorage.getItem('admin_access_token');
    const adminUser = sessionStorage.getItem('admin_user');

    if (!adminAccessToken || !adminUser) {
      throw new Error(
        'Original admin session could not be restored. Please log in again.',
      );
    }

    sessionStorage.setItem('access_token', adminAccessToken);
    sessionStorage.setItem('user', adminUser);

    sessionStorage.removeItem('admin_access_token');
    sessionStorage.removeItem('admin_user');
    sessionStorage.removeItem('is_impersonating');

    void clearOfflineApplicationCache();

    setIsImpersonating(false);
    setUser(JSON.parse(adminUser));
  }, []);

  // Logout.
  const logout = useCallback(async () => {
    const refreshToken = sessionStorage.getItem('refresh_token');

    try {
      if (refreshToken) {
        await api.post('/auth/logout', {
          refresh_token: refreshToken,
        });
      }
    } finally {
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('admin_access_token');
      sessionStorage.removeItem('admin_user');
      sessionStorage.removeItem('is_impersonating');

      await clearOfflineApplicationCache();

      setIsImpersonating(false);
      setUser(null);
    }
  }, []);

  // Handle logout events triggered by the API service.
  useEffect(() => {
    function handleAuthLogout() {
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('admin_access_token');
      sessionStorage.removeItem('admin_user');
      sessionStorage.removeItem('is_impersonating');

      void clearOfflineApplicationCache();

      setIsImpersonating(false);
      setUser(null);
    }

    window.addEventListener('auth:logout', handleAuthLogout);

    return () => {
      window.removeEventListener('auth:logout', handleAuthLogout);
    };
  }, []);

  // Restore the existing session.
  useEffect(() => {
    async function restoreSession() {
      // Preserve impersonated identity after page reload.
      if (sessionStorage.getItem('is_impersonating') === 'true') {
        setIsLoading(false);
        return;
      }

      const refreshToken = sessionStorage.getItem('refresh_token');

      if (!refreshToken) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.post(
          '/auth/refresh',
          {},
          {
            headers: {
              Authorization: `Bearer ${refreshToken}`,
            },
          },
        );

        sessionStorage.setItem(
          'access_token',
          response.data.access_token,
        );

        if (response.data?.user) {
          sessionStorage.setItem(
            'user',
            JSON.stringify(response.data.user),
          );

          setUser(response.data.user);
        }
      } catch (error) {
        const hasExistingSession =
          sessionStorage.getItem('access_token') &&
          sessionStorage.getItem('user');

        // Preserve the existing session when the server cannot
        // be reached, so previously cached data remains accessible.
        if (!error.response && hasExistingSession) {
          console.warn(
            'Offline: preserving the existing authenticated session.',
          );
          return;
        }

        // A real authentication failure should clear the session.
        sessionStorage.removeItem('access_token');
        sessionStorage.removeItem('refresh_token');
        sessionStorage.removeItem('user');

        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    restoreSession();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        startImpersonation,
        stopImpersonation,
        isImpersonating,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
