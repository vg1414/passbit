// Nätet först, sparad kopia som reserv. Då blandas aldrig gammalt och nytt, och man kan spela själv utan internet.
const CACHE = 'passbit';
const FILER = ['./', 'style.css', 'manifest.webmanifest', 'p-180.png', 'p-192.png', ...['app', 'bas', 'skal', 'ljud', 'spel', 'pussel', 'resa', 'resafron', 'karta', 'varldskort', 'varldsbyte', 'sjalv', 'flytt', 'fira', 'minuten', 'paus', 'ledljus', 'nyledtrad', 'svit', 'finger', 'framsteg', 'besok', 'kontakt', 'album', 'varldar', 'bakgrund', 'lobbyluft', 'motiv', 'motiv-a', 'motiv-b', 'levande', 'bildbitar', 'regelfilm', 'match', 'matchvy', 'matchkort', 'topplista', 'statistik', 'namn', 'namnord', 'guide', 'glas', 'effekter', 'nat', 'notis', 'notisnyckel', 'firebase-config'].map((f) => `js/${f}.js`), ...['c4', 'g4', 'd5', 'tapp'].map((f) => `ljud/${f}.mp3`)]; // musiken sparas när den spelas första gången
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILER))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' })).then((svar) => {
    if (svar.ok) { const k = svar.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, k))); }
    return svar;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Notiser från tjänsten. Ett tryck öppnar matchen.
self.addEventListener('push', (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(d.titel || 'Passbit', { body: d.text || '', icon: 'p-192.png', badge: 'p-192.png', tag: d.kod || 'test', renotify: true, data: { kod: d.kod } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const kod = e.notification.data?.kod || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((c) => {
    if (!c.length) return self.clients.openWindow('./#' + kod);
    c[0].postMessage({ kod }); return c[0].focus();
  }));
});
