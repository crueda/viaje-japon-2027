// FICHERO GENERADO por scripts/build.mjs — no editar a mano.
// Cachea el armazón de la app para que abra sin cobertura (metro, avión, roaming malo).
const CACHE_PREFIX = 'viaje-japon-2027-';
const CACHE = CACHE_PREFIX + 'b3c6cfc27ff5';
const SHELL = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // El indicador de versión debe consultarse siempre en la red.
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/version.txt')) return;

  // Cache-first: la app abre sin conexión y avisa cuando hay una versión nueva.
  e.respondWith(
    caches.match(req).then((hit) => {
      const live = fetch(req)
        .then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => hit);
      return hit || live;
    }),
  );
});
