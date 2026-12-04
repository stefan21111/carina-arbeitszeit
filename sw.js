/* Offline-Betrieb: App-Dateien werden auf dem Gerät zwischengespeichert. */
const CACHE = 'arbeitszeit-v1.1';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Erst aus dem Zwischenspeicher antworten, im Hintergrund aktualisieren. */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  /* Update-Prüfung der App geht immer direkt ins Netz */
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.searchParams.has('check')) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit || caches.match('./index.html'));
      return hit || net;
    })
  );
});
