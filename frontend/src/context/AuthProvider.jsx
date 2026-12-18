
import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import { AuthContext } from './AuthContext';
import api from '../services/api';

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

  const login = useCallback((data) => {
    sessionStorage.setItem('access_token', data.access_token);
    sessionStorage.setItem('refresh_token', data.refresh_token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }, []);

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

    // Switch to the target user's access token and identity.
    sessionStorage.setItem('access_token', data.access_token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
    sessionStorage.setItem('is_impersonating', 'true');

    setIsImpersonating(true);
    setUser(data.user);
  }, []);

  const stopImpersonation = useCallback(() => {
    const adminAccessToken = sessionStorage.getItem('admin_access_token');
    const adminUser = sessionStorage.getItem('admin_user');

    if (!adminAccessToken || !adminUser) {
      throw new Error('Original admin session could not be restored. Please log in again.');
    }

    sessionStorage.setItem('access_token', adminAccessToken);
    sessionStorage.setItem('user', adminUser);

    sessionStorage.removeItem('admin_access_token');
    sessionStorage.removeItem('admin_user');
    sessionStorage.removeItem('is_impersonating');

    setIsImpersonating(false);
    setUser(JSON.parse(adminUser));
  }, []);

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
      setIsImpersonating(false);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    function handleAuthLogout() {
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('admin_access_token');
      sessionStorage.removeItem('admin_user');
      sessionStorage.removeItem('is_impersonating');
      setIsImpersonating(false);
      setUser(null);
    }

    window.addEventListener('auth:logout', handleAuthLogout);

    return () => {
      window.removeEventListener('auth:logout', handleAuthLogout);
    };
  }, []);

  useEffect(() => {
    async function restoreSession() {
      // Keep the impersonated identity after a page reload.
      // Do not refresh it using the original admin refresh token.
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
      } catch {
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
