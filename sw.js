// Always check GitHub Pages for the newest files (instead of using a cached copy for up to 10 minutes),
// so both phones get updates as soon as they're pushed. Unchanged files still load quickly (304 Not Modified).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).catch(() => fetch(req))
  );
});
