/* Cache offline para o Apocalipse. Atualize CACHE_VERSION ao publicar novas versões. */
const CACHE_VERSION = 'quarentena-z-v19-180';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=19.180',
  './theme-v19.css?v=19.180',
  './modules/peerjs.min.js',
  './modules/security-vault.js?v=19.180',
  './modules/cloud-db.js?v=19.180',
  './modules/network-multiplayer.js?v=19.180',
  './modules/coop-system.js?v=19.180',
  './modules/coop-lockstep.js?v=19.180',
  './modules/object-pool.js?v=19.180',
  './modules/btd6-towers.js?v=19.180',
  './modules/btd6-ui.js?v=19.180',
  './modules/ascension-art.js?v=19.180',
  './modules/water.js?v=19.180',
  './modules/medals.js?v=19.180',
  './modules/tower-themes.js?v=19.180',
  './modules/realism.js?v=19.180',
  './modules/tower-forge.js?v=19.180',
  './modules/tower-art.js?v=19.180',
  './modules/map-art.js?v=19.180',
  './modules/map-obstacles.js?v=19.180',
  './modules/goat-map.js?v=19.180',
  './modules/tower-xp.js?v=19.180',
  './modules/fortress-art.js?v=19.180',
  './modules/map-mechanics.js?v=19.180',
  './modules/modes.js?v=19.180',
  './modules/signatures.js?v=19.180',
  './modules/arsenal.js?v=19.180',
  './modules/panel-art.js?v=19.180',
  './modules/field-art.js?v=19.180',
  './modules/attack-art.js?v=19.180',
  './modules/zombie-art.js?v=19.180',
  './theme-cyber.css?v=19.180',
  './home.css?v=19.180',
  './modules/dino-art.js?v=19.180',
  './game.js?v=19.180',
  './modules/home-showcase.js?v=19.180',
  './manifest.webmanifest',
  './assets/icon.svg',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_SHELL).then(() => cache.add('./jogar.html').catch(() => {}))).then(() => self.skipWaiting()));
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
      // sem internet, abrir uma página leva direto ao jogo (jogar.html no site publicado, index.html no resto)
      if (request.mode === 'navigate') return caches.match('./jogar.html').then(page => page || caches.match('./index.html'));
      return caches.match(request).then(cached => {
        if (cached) return cached;
        throw new Error('Recurso indisponível offline');
      });
    })
  );
});
