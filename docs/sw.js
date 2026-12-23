// FICHERO GENERADO por scripts/build.mjs — no editar a mano.
// Cachea el armazón de la app para que abra sin cobertura (metro, avión, roaming malo).
const CACHE = 'viaje-japon-2027-fe002517bdb1';
const SHELL = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // El tipo de cambio del BCE siempre a la red: una cotización cacheada engaña.
  if (new URL(req.url).origin !== self.location.origin) return;

  // Cache-first: en el viaje importa que abra ya, no que sea la última versión.
  // La actualización llega igual, en segundo plano, para la próxima apertura.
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
