// Permite abrir la app sin internet. Con conexión, siempre usa la última versión publicada.
const CACHE = 'control-horas';
const ARCHIVOS = ['./', 'styles.css', 'calculos.js', 'excel.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok && !r.redirected) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia))); }
      return r;
    }).catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))
  );
});
