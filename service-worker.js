/* Service Worker - مغامرة الصائم الصغير */
const CACHE_NAME = 'little-fasters-v2'; // Bumped version to force update
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './security.js',  // NEW: Security module (load before app.js)
  './sync.js',      // NEW: Sync module
  './app.js',
  './ui-bootstrap.js', // NEW: UI helpers (replaces inline scripts)
  './data.json',
  './manifest.webmanifest',
  './icon.svg',
  './questions.json'
  // Note: Google Fonts are not cached here to keep offline bundle small
  // The app works without fonts (fallback system font)
];

// Install: cache all local assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(err => console.error('SW install failed:', err))
  );
});

// Activate: remove all old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k !== CACHE_NAME)
          .map(k => {
            console.log('SW: Removing old cache', k);
            return caches.delete(k);
          })
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch: Cache First for local assets, Network First for external
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // SECURITY: Only handle same-origin requests + Google Fonts
  const isSameOrigin = url.origin === self.location.origin;
  const isGoogleFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const isQRServer = url.hostname === 'api.qrserver.com';

  if (!isSameOrigin && !isGoogleFont && !isQRServer) return;

  // Cache First for same-origin (app files)
  if (isSameOrigin) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          // Cache valid responses
          if (response && response.status === 200 && response.type !== 'opaque') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        }).catch(() => {
          // Offline fallback: return index.html for navigation
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503 });
        });
      })
    );
    return;
  }

  // Network First for fonts (with cache fallback)
  if (isGoogleFont) {
    event.respondWith(
      fetch(event.request).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match(event.request))
    );
    return;
  }

  // Network only for QR API (no caching QR codes)
  // Falls through to browser default
});

// Notification click: open app
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      return clients.openWindow('./');
    })
  );
});
