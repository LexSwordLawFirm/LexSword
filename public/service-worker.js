/* BDKanoon PWA service worker.
 * Only the lightweight offline fallback and app icons are cached.
 * Judgment text, HTML app routes, Supabase/API responses and PDFs are never cached here.
 */
const CACHE_NAME = 'bdkanoon-pwa-shell-v1';
const OFFLINE_URL = '/offline.html';
const PRECACHE_URLS = [
  OFFLINE_URL,
  '/bdkanoon-180.png',
  '/bdkanoon-192.png',
  '/bdkanoon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith('bdkanoon-pwa-shell-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  // Cache-first is limited to the app's own icon files; no other images are intercepted.
  if (request.destination === 'image' && /^\/bdkanoon-(?:180|192|512)\.png$/.test(requestUrl.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      return fetch(request);
    })());
    return;
  }

  if (request.mode !== 'navigate') return;

  // Always prefer the live website. Use only the tiny offline page if navigation fails.
  event.respondWith(
    fetch(request).catch(async () => {
      const offlinePage = await caches.match(OFFLINE_URL);
      return offlinePage || new Response(
        '<!doctype html><html lang="en"><meta charset="utf-8"><title>BDKanoon offline</title><p>No internet connection. Please reconnect and try again.</p></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    })
  );
});
