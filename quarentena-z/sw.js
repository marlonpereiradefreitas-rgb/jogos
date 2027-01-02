/* Cache offline para o Apocalipse. Atualize CACHE_VERSION ao publicar novas versões. */
const CACHE_VERSION = 'quarentena-z-v19-190';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=19.190',
  './theme-v19.css?v=19.190',
  './modules/peerjs.min.js',
  './modules/security-vault.js?v=19.190',
  './modules/cloud-db.js?v=19.190',
  './modules/network-multiplayer.js?v=19.190',
  './modules/coop-system.js?v=19.190',
  './modules/coop-lockstep.js?v=19.190',
  './modules/object-pool.js?v=19.190',
  './modules/btd6-towers.js?v=19.190',
  './modules/btd6-ui.js?v=19.190',
  './modules/ascension-art.js?v=19.190',
  './modules/water.js?v=19.190',
  './modules/medals.js?v=19.190',
  './modules/tower-themes.js?v=19.190',
  './modules/realism.js?v=19.190',
  './modules/tower-forge.js?v=19.190',
  './modules/tower-art.js?v=19.190',
  './modules/map-art.js?v=19.190',
  './modules/map-obstacles.js?v=19.190',
  './modules/goat-map.js?v=19.190',
  './modules/tower-xp.js?v=19.190',
  './modules/balance.js?v=19.190',
  './modules/fortress-art.js?v=19.190',
  './modules/map-mechanics.js?v=19.190',
  './modules/modes.js?v=19.190',
  './modules/signatures.js?v=19.190',
  './modules/arsenal.js?v=19.190',
  './modules/panel-art.js?v=19.190',
  './modules/field-art.js?v=19.190',
  './modules/attack-art.js?v=19.190',
  './modules/zombie-art.js?v=19.190',
  './theme-cyber.css?v=19.190',
  './home.css?v=19.190',
  './modules/dino-art.js?v=19.190',
  './game.js?v=19.190',
  './modules/home-showcase.js?v=19.190',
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
