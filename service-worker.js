const CACHE_NAME = 'omnichat-app-shell-v1';
const APP_SHELL = [
  './',
  './index.html',
  './src/styles.css',
  './src/main.js',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];
const SHELL_URLS = new Set(APP_SHELL.map((path) => new URL(path, self.registration.scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('omnichat-app-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Only known same-origin app-shell files are intercepted. Termux/API requests are never cached.
  if (url.origin !== self.location.origin || !SHELL_URLS.has(url.href)) return;

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request)),
  );
});
