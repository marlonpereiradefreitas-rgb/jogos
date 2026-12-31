/* Cache offline para o Apocalipse. Atualize CACHE_VERSION ao publicar novas versões. */
const CACHE_VERSION = 'quarentena-z-v19-42';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=19.42',
  './theme-v19.css?v=19.42',
  './modules/peerjs.min.js',
  './modules/security-vault.js?v=19.42',
  './modules/cloud-db.js?v=19.42',
  './modules/network-multiplayer.js?v=19.42',
  './modules/coop-system.js?v=19.42',
  './modules/coop-lockstep.js?v=19.42',
  './modules/object-pool.js?v=19.42',
  './modules/btd6-towers.js?v=19.42',
  './modules/btd6-ui.js?v=19.42',
  './modules/tower-art.js?v=19.42',
  './modules/map-art.js?v=19.42',
  './game.js?v=19.42',
  './modules/home-showcase.js?v=19.42',
  './manifest.webmanifest',
  './assets/icon.svg',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('apocalipse-web-') || key.startsWith('quarentena-z-')) && key !== CACHE_VERSION).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Estratégia Network-First com url.href + no-cache (evita TypeError em request.mode='navigate' e garante versão mais recente no GitHub Pages)
  event.respondWith(
    fetch(url.href, { cache: 'no-cache' }).then(response => {
      if (response && response.ok && response.type === 'basic') {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => {
      return caches.match(request).then(cached => {
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match('./index.html');
        throw new Error('Recurso indisponível offline');
      });
    })
  );
});
