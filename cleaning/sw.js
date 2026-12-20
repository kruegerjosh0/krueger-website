// Krueger Cleaning OS Service Worker (scoped to /cleaning/)
const CACHE_PREFIX = 'krueger-os-cleaning-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;
const PRECACHE_ASSETS = [
  '/cleaning/',
  '/cleaning/index.html',
  '/cleaning/manifest.json',
  '/cleaning/pwa-192x192.png',
  '/cleaning/pwa-512x512.png',
  '/cleaning/apple-touch-icon.png',
  '/cleaning/favicon.png',
  '/cleaning/icon-192.svg',
  '/cleaning/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_ASSETS.map((assetUrl) =>
          fetch(assetUrl, { cache: 'no-cache' })
            .then((res) => {
              if (res && res.ok) {
                return cache.put(assetUrl, res);
              }
            })
            .catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only cache same-origin GET requests under /cleaning/
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/cleaning/')) {
    return;
  }

  const isHtmlRequest =
    event.request.mode === 'navigate' ||
    event.request.headers.get('accept')?.includes('text/html') ||
    url.pathname === '/cleaning/' ||
    url.pathname.endsWith('/index.html');

  // Network-first for HTML so deployed updates load immediately (with offline cache fallback)
  if (isHtmlRequest) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          const fallback = await caches.match('/cleaning/index.html');
          return fallback || Response.error();
        })
    );
    return;
  }

  // Cache-first with background refresh for static icons/manifest assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(event.request);
    })
  );
});
