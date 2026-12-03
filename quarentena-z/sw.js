/* Cache offline para o Apocalipse. Atualize CACHE_VERSION ao publicar novas versões. */
const CACHE_VERSION = 'quarentena-z-v19-36';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=19.36',
  './theme-v19.css?v=19.36',
  './modules/security-vault.js?v=19.36',
  './modules/cloud-db.js?v=19.36',
  './modules/network-multiplayer.js?v=19.36',
  './modules/coop-system.js?v=19.36',
  './modules/object-pool.js?v=19.36',
  './modules/btd6-towers.js?v=19.36',
  './modules/btd6-ui.js?v=19.36',
  './game.js?v=19.36',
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
  // Estratégia Network-First com revalidação no-cache para carregar imediatamente novas versões no GitHub Pages
  const netReq = new Request(request, { cache: 'no-cache' });
  event.respondWith(
    fetch(netReq).then(response => {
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
