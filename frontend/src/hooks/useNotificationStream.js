
import { useEffect } from 'react';
import { refreshAdminAccessToken } from '../services/api';

export default function useNotificationStream(onNotification) {
  useEffect(() => {
    const controller = new AbortController();

    const connectStream = async () => {
      try {
        const isAdminImpersonating =
          (window.location.pathname === '/admin' ||
            window.location.pathname.startsWith('/admin/')) &&
          sessionStorage.getItem('is_impersonating') === 'true';
        let accessToken = isAdminImpersonating
          ? sessionStorage.getItem('admin_access_token')
          : sessionStorage.getItem('access_token');

        if (!accessToken) return;

        const requestStream = (token) => fetch('/api/notifications/stream', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'text/event-stream',
          },
          signal: controller.signal,
        });

        let response = await requestStream(accessToken);
        if (response.status === 401 && isAdminImpersonating) {
          accessToken = await refreshAdminAccessToken();
          response = await requestStream(accessToken);
        }

        if (!response.ok) {
          throw new Error(`SSE connection failed: ${response.status}`);
        }

        if (!response.body) {
          throw new Error('SSE stream is not available');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const event of events) {
            const dataLine = event
              .split('\n')
              .find((line) => line.startsWith('data:'));

            if (!dataLine) continue;

            const data = dataLine.slice(5).trim();

            if (!data || data === '{}') continue;

            try {
              const notification = JSON.parse(data);
              onNotification(notification);
            } catch (error) {
              console.error('Invalid SSE notification:', error);
            }
          }
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Notification stream error:', error);
        }
      }
    };

    connectStream();

    return () => {
      controller.abort();
    };
  }, [onNotification]);
}
