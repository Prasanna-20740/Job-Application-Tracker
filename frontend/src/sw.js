
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  matchPrecache,
  createHandlerBoundToURL,
} from 'workbox-precaching';

import {
  registerRoute,
  setCatchHandler,
  NavigationRoute,
} from 'workbox-routing';

import { NetworkFirst } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';

// Precache application assets and offline fallback page.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Activate the updated service worker immediately.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Extract stable user identity from the JWT.
function getUserId(request) {
  const authorization = request.headers.get('Authorization');

  if (!authorization?.startsWith('Bearer ')) {
    return null;
  }

  try {
    const token = authorization.slice(7);
    const payload = token.split('.')[1];

    if (!payload) return null;

    const base64 = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const decoded = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')),
    );

    return decoded.sub
      ? String(decoded.sub)
      : decoded.user_id
        ? String(decoded.user_id)
        : decoded.id
          ? String(decoded.id)
          : null;
  } catch {
    return null;
  }
}

// Create a separate cache key for each authenticated user.
const userCachePlugin = {
  async cacheKeyWillBeUsed({ request }) {
    const userId = getUserId(request);

    if (!userId) {
      throw new Error('Cannot cache applications without user identity.');
    }

    const cacheUrl = new URL(request.url);
    cacheUrl.searchParams.set('__jobtrack_user', userId);

    return new Request(cacheUrl.toString(), request);
  },
};

// Cache only authenticated application GET responses.
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    url.origin === self.location.origin &&
    url.pathname === '/api/applications' &&
    Boolean(getUserId(request)),

  new NetworkFirst({
    cacheName: 'jobtrack-user-applications',
    networkTimeoutSeconds: 5,

    plugins: [
      userCachePlugin,

      new CacheableResponsePlugin({
        statuses: [200],
      }),

      new ExpirationPlugin({
        maxEntries: 30,
        maxAgeSeconds: 7 * 24 * 60 * 60,
        purgeOnQuotaError: true,
      }),
    ],
  }),
);

// Serve cached React application shell for offline navigation.
registerRoute(
  new NavigationRoute(
    createHandlerBoundToURL('/index.html'),
  ),
);

// Use offline.html if application shell itself is unavailable.
setCatchHandler(async ({ event }) => {
  if (event.request.mode === 'navigate') {
    const offlinePage = await matchPrecache('/offline.html');

    if (offlinePage) {
      return offlinePage;
    }
  }

  return Response.error();
});
