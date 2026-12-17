
import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';

import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../services/notificationService';

import useNotificationStream from '../../hooks/useNotificationStream';

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const [notificationData, count] = await Promise.all([
        getNotifications(),
        getUnreadCount(),
      ]);

      setNotifications(
        Array.isArray(notificationData)
          ? notificationData
          : notificationData.notifications || [],
      );

      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }, []);

  const handleNewNotification = useCallback((notification) => {
    setNotifications((previous) => [
      notification,
      ...previous.filter((item) => item.id !== notification.id),
    ]);

    if (!notification.is_read) {
      setUnreadCount((previous) => previous + 1);
    }

    toast(notification.title || 'New Notification', {
      description: notification.message,
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadNotifications();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadNotifications]);

  useNotificationStream(handleNewNotification);

  const handleMarkRead = async (notificationId) => {
    try {
      await markNotificationRead(notificationId);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch {
      toast.error('Unable to mark notification as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: true })),
      );

      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Unable to update notifications');
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-accent"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-semibold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-lg border bg-background shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b p-4">
            <h3 className="font-semibold">Notifications</h3>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <CheckCheck
                  className="h-4 w-4"
                  aria-hidden="true"
                />
                Mark all read
              </button>
            )}
          </div>

          <div
            className="max-h-96 overflow-y-auto"
            aria-live="polite"
          >
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No notifications yet.
              </p>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`border-b p-4 ${
                    !notification.is_read ? 'bg-accent/50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        {notification.title}
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {notification.message}
                      </p>

                      {notification.created_at && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {new Date(
                            notification.created_at,
                          ).toLocaleString()}
                        </p>
                      )}
                    </div>

                    {!notification.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(notification.id)}
                        className="shrink-0 text-xs text-primary hover:underline"
                        aria-label={`Mark ${notification.title} as read`}
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
