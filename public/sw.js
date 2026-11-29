/* Офлайн-оболочка. Никаких внешних запросов: только свой origin. */
const VERSION = 'dnevnik-v3';
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const p = (path) => `${BASE}${path}`;

const SHELL = [
  p('/'),
  p('/today/'),
  p('/log/'),
  p('/history/'),
  p('/insights/'),
  p('/checkin/'),
  p('/screening/'),
  p('/science/'),
  p('/settings/'),
  p('/manifest.webmanifest'),
  p('/icon.svg'),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Навигации: сеть первая, чтобы обновления доходили до телефона; кеш — запасной офлайн.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request, { ignoreSearch: true })
            .then((cached) => cached || caches.match(p('/today/'))),
        ),
    );
    return;
  }

  // Статика Next и иконки: кеш первый, но заполняем из сети.
  if (url.pathname.includes('/_next/static/') || url.pathname.endsWith('.svg') || url.pathname.endsWith('.woff2')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
  }
});
