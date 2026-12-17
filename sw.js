// Guarda el juego para abrirlo sin internet (el modo práctica funciona así).
// Siempre intenta traer primero la versión nueva; si no hay red, usa la guardada.
const CAJA = 'ha-lugar-v1';

self.addEventListener('install', e => { e.waitUntil(caches.open(CAJA).then(c => c.addAll(['./', 'index.html'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// La página avisa qué archivos usó antes de que este guardián estuviera listo.
self.addEventListener('message', e => {
  if (Array.isArray(e.data)) e.waitUntil(caches.open(CAJA).then(c => Promise.all(e.data.map(u => c.match(u).then(ya => ya || c.add(u)).catch(() => {})))));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.status === 200) { const copia = r.clone(); caches.open(CAJA).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
