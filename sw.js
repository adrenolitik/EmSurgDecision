/* EmSurgDecision — service worker: приложение работает без сети.
   При новом релизе поднимите версию в CACHE: имя кеша совпадает с APP_VERSION. */

const CACHE = 'emsurgdecision-2.1.0';

const ASSETS = [
  './', 'index.html', 'method.html', 'styles.css', 'app.js', 'data.js', 'data.en.js',
  'i18n.js', 'sources.js', 'tacs.js', 'method.js', 'manifest.webmanifest', 'pwa.js',
  'icon-192.png', 'icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

/* Сначала кеш: в операционной сети может не быть совсем. */
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request).then(hit => hit || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => request.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
