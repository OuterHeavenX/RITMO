// Offline support: app files come from the network first, sounds and fonts from the cache first.
const CACHE = 'ritmo-4.0';
const SHELL = ['./', 'index.html', 'css/app.css?v=40', 'js/app.js?v=40', 'js/kit.js', 'js/presets.js', 'js/engine.js', 'js/store.js', 'manifest.webmanifest', 'ritmo-192.png', 'fonts/kanit-latin-800-italic.woff2', 'fonts/kanit-latin-600-normal.woff2', 'fonts/barlow-semi-condensed-latin-500-normal.woff2', 'fonts/barlow-semi-condensed-latin-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ritmo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const keep = r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; };
  if (/\/(samples|fonts)\//.test(u.pathname)) e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
