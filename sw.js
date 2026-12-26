// Nätet först, sparad kopia som reserv. Då blandas aldrig gammalt och nytt, och man kan spela själv utan internet.
const CACHE = 'passbit';
const FILER = ['./', 'style.css', 'manifest.webmanifest', 'p-180.png', 'p-192.png', ...['app', 'bas', 'skal', 'spel', 'pussel', 'match', 'glas', 'effekter', 'nat', 'firebase-config'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILER))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' })).then((svar) => {
    if (svar.ok) { const k = svar.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, k))); }
    return svar;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
