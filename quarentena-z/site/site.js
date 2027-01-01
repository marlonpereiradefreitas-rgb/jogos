/* Site oficial do Quarentena Z: cena de abertura, arsenal, horda e mapas, desenhados com a arte do jogo. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const DATA = window.QZ_SITE, TOWER = window.QZ_TOWER_ART, ZOMBIE = window.QZ_ZOMBIE_ART, DINO = window.QZ_DINO_ART;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  const LOOK = { skin: '#8fa37a', cloth: '#3a2c3a', pants: '#232733' };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* ---------- menu ---------- */
  const nav = $('nav'), burger = $('burger');
  const solid = () => nav.classList.toggle('solid', scrollY > 30);
  addEventListener('scroll', solid, { passive: true }); solid();
  const closeMenu = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); };
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', String(o)); });
  $('menu').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- aparecer ao rolar, e só animar o que está na tela ---------- */
  document.documentElement.classList.add('js');
  const watch = (els, fn, opt) => { const io = new IntersectionObserver(list => list.forEach(x => fn(x.target, x.isIntersecting, io)), opt); els.forEach(e => io.observe(e)); };
  watch(document.querySelectorAll('.reveal'), (e, on, io) => { if (on) { e.classList.add('in'); io.unobserve(e); } }, { rootMargin: '0px 0px -6% 0px' });
  const links = [...document.querySelectorAll('#menu a')];
  watch(links.map(a => document.querySelector(a.getAttribute('href'))), (s, on) => { if (on) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + s.id)); }, { rootMargin: '-45% 0px -50% 0px' });

  /* ---------- capturas e imagem ampliada ---------- */
  const shot = $('shot'), box = $('lightbox');
  const enlarge = (src, alt) => { $('lbImg').src = src; $('lbImg').alt = alt; $('lbCap').textContent = alt; if (box.showModal) box.showModal(); else open(src); };
  $('shotBtn').addEventListener('click', () => enlarge(shot.getAttribute('src'), shot.alt));
  $('lbClose').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  const tabs = [...document.querySelectorAll('[data-shot]')];
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(o => o.setAttribute('aria-selected', String(o === t)));
    shot.src = t.dataset.shot; shot.alt = t.dataset.alt;
  }));

  /* ---------- instalar no celular (app na tela de início) ---------- */
  const installBox = $('installBox');
  let offer = null, installed = false;
  if ('serviceWorker' in navigator && /^(https:|http:\/\/(localhost|127\.))/.test(location.href)) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
  addEventListener('appinstalled', () => { installed = true; offer = null; });
  function installSteps() {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (installed) return ['O <b>Quarentena Z</b> já foi instalado. Procure o ícone na tela do celular.'];
    if (/FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)/.test(ua)) return ['Este navegador de dentro do aplicativo não instala jogos.', 'Abra o menu <b>⋮</b> ou <b>⋯</b> e escolha <b>Abrir no ' + (ios ? 'Safari' : 'Chrome') + '</b>.', 'Depois toque em <b>Instalar no celular</b> de novo.'];
    if (ios) return ['No <b>Safari</b>, toque em <b>Compartilhar</b> (o quadrado com a seta para cima).', 'Escolha <b>Adicionar à Tela de Início</b>.', 'Toque em <b>Adicionar</b> e abra o jogo pelo ícone novo.'];
    if (/Android/.test(ua)) return ['No <b>Chrome</b>, toque no menu <b>⋮</b>.', 'Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.', 'Confirme e abra o jogo pelo ícone novo.'];
    return ['Abra este site <b>no seu celular</b>.', 'Toque em <b>Instalar no celular</b>.'];
  }
  async function install() {
    closeMenu();
    if (offer) {   // Android e Chrome: o próprio navegador pergunta
      const o = offer; offer = null;
      o.prompt();
      const choice = await o.userChoice.catch(() => null);
      if (choice && choice.outcome === 'accepted') installed = true;
      return;
    }
    $('installSteps').innerHTML = installSteps().map(s => '<li>' + s + '</li>').join('');   // textos fixos daqui
    if (installBox.showModal) installBox.showModal(); else installBox.setAttribute('open', '');
  }
  document.querySelectorAll('[data-install]').forEach(b => b.addEventListener('click', install));
  $('installClose').addEventListener('click', () => installBox.close());
  installBox.addEventListener('click', e => { if (e.target === installBox) installBox.close(); });

  /* ---------- versão do instalador publicada no GitHub ---------- */
  fetch('https://api.github.com/repos/marlonpereiradefreitas-rgb/jogos/releases/latest')
    .then(r => (r.ok ? r.json() : null))
    .then(r => { if (r && r.tag_name) $('winInfo').textContent = 'Versão disponível para baixar: ' + r.tag_name + '.'; })
    .catch(() => {});

  if (!DATA || !TOWER || !ZOMBIE) return;
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  TOWER.setScale(TOUCH ? 2 : 3);

  // na cena de abertura, cada zumbi é pré-desenhado em 8 passos; a névoa, uma vez só
  const walkers = {};
  function walker(type, frame) {
    const key = type + frame;
    if (!walkers[key]) {
      const c = document.createElement('canvas'), q = TOUCH ? 2.4 : 3.6; c.width = Math.ceil(80 * q); c.height = Math.ceil(64 * q);
      const g = c.getContext('2d'), step = Math.sin(frame / 8 * TAU);
      g.setTransform(q, 0, 0, q, 40 * q, 54 * q); ZOMBIE.paint(g, type, LOOK, step * 2.4, step, 0); walkers[key] = c;
    }
    return walkers[key];
  }
  let mist = null;
  function fogSprite() {
    if (!mist) {
      mist = document.createElement('canvas'); mist.width = mist.height = 128;
      const g = mist.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(150,170,195,.13)'); gr.addColorStop(1, 'rgba(150,170,195,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
    return mist;
  }

  function size(canvas) {
    const r = canvas.getBoundingClientRect(), w = Math.round(r.width * DPR), h = Math.round(r.height * DPR);
    if (!w || !h) return null;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const g = canvas.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, r.width, r.height);
    return { g, w: r.width, h: r.height };
  }
  function drawTower(g, key, x, y, s, form, ang, t, rec) {
    const base = form === 'base';
    g.save(); g.translate(x, y); g.scale(s, s);
    TOWER.draw(g, { key, ang, rec: rec || 0, lvl: base ? 1 : 4, spec: -1, tm: t, tw: 0, tier: base ? 0 : 5, ac: base ? '#38bdf8' : '#ffd23f', paths: base ? [0, 0, 0] : [5, 3, 0], paragon: form === 'asc' });
    g.restore();
  }

  /* ---------- arsenal ---------- */
  const grid = $('towerGrid'), stage = $('towerStage');
  let current = DATA.towers[0], form = 'asc';
  const tiles = DATA.towers.map(t => {
    const b = el('button'); b.type = 'button'; b.dataset.role = t.role; b.setAttribute('aria-pressed', 'false');
    const c = el('canvas'); c.setAttribute('aria-hidden', 'true'); b.append(c, el('span', '', t.name));
    b.addEventListener('click', () => { pick(t); if (innerWidth <= 980) document.querySelector('.spot').scrollIntoView({ block: 'start' }); });
    grid.appendChild(b);
    return { t, b, c };
  });
  function paintTile(x) {
    const v = size(x.c); if (!v) return;
    drawTower(v.g, x.t.key, v.w / 2, v.h * .8, v.h / 58, 'max', -.5, 1);
  }
  watch(tiles.map(x => x.c), (c, on, io) => { if (on) { paintTile(tiles.find(x => x.c === c)); io.unobserve(c); } }, { rootMargin: '200px' });
  function pick(t) {
    current = t;
    tiles.forEach(x => x.b.setAttribute('aria-pressed', String(x.t === t)));
    $('tName').textContent = form === 'asc' && t.asc ? t.asc : t.name;
    $('tType').textContent = t.role === 'support' ? 'Suporte · ' + t.type : 'Combate · ' + t.type;
    $('tCost').textContent = 'Custa ' + t.cost + ' moedas';
    $('tText').textContent = t.text;
    $('tAsc').hidden = !t.asc;
    $('tAscName').textContent = t.asc ? 'Ascensão: ' + t.asc : '';
    $('tPerks').replaceChildren(...(t.perks || []).map(p => el('li', '', p)));
    paintStage(performance.now() / 1000);
  }
  document.querySelectorAll('[data-form]').forEach(b => b.addEventListener('click', () => {
    form = b.dataset.form;
    document.querySelectorAll('[data-form]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    pick(current);
  }));
  document.querySelectorAll('[data-role]').forEach(b => {
    if (b.parentElement.classList.contains('filters')) b.addEventListener('click', () => {
      const role = b.dataset.role;
      b.parentElement.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      tiles.forEach(x => { x.b.hidden = role !== 'all' && x.t.role !== role; if (!x.b.hidden) paintTile(x); });
    });
  });
  function paintStage(t) {
    const v = size(stage); if (!v) return;
    const { g, w, h } = v, dino = current.key === 'dino' && DINO && form !== 'base';
    const ang = calm ? -.5 : Math.sin(t * .7) * 1.1 - .5, rec = calm ? 0 : Math.max(0, 1 - (t % 1.3) * 4);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(w / 2, h * .82, w * (form === 'asc' ? .3 : .2), h * .07, 0, 0, TAU); g.fill();
    const s = h / (form === 'asc' ? 112 : 76);
    drawTower(g, current.key, dino ? w * .3 : w / 2, h * (form === 'asc' ? .78 : .76), dino ? s * .85 : s, form, ang, t, rec);
    if (dino) { g.save(); g.translate(w * .68, h * .86); g.scale(h / 130, h / 130); DINO.paint(g, { t, tier: form === 'asc' ? 6 : 4, paragon: form === 'asc', roar: 0, moving: false }); g.restore(); }
  }

  /* ---------- horda ---------- */
  const horde = $('hordeGrid');
  DATA.zombies.forEach(z => {
    const card = el('article', 'z reveal' + (z.boss ? ' boss' : '')), c = el('canvas'), info = el('div'), dl = el('dl');
    c.setAttribute('aria-hidden', 'true');
    for (const [k, v] of [['Vida', z.hp], ['Vel.', z.speed], ['Arm.', z.armor + '%']]) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.appendChild(d); }
    info.append(el('small', '', z.boss ? 'Chefe · ' + z.wave.replace('Surge na ', '') : z.wave), el('h3', '', z.name), dl);
    card.append(c, info, el('p', '', z.tip));
    horde.appendChild(card);
    watch([card], (e, on, io) => {
      if (!on) return;
      io.unobserve(e); e.classList.add('in');
      const v = size(c); if (!v) return;
      const sc = v.h / 41;
      v.g.translate(v.w * .44, v.h * .97); v.g.scale(sc, sc);
      ZOMBIE.paint(v.g, z.key, LOOK, 1.6, .6, 0);
    });
  });
  $('hordeMore').addEventListener('click', e => {
    const all = horde.classList.toggle('all');
    e.currentTarget.textContent = all ? 'Mostrar menos' : 'Ver todos os infectados';
    e.currentTarget.setAttribute('aria-expanded', String(all));
    if (!all) $('horda').scrollIntoView();
  });

  /* ---------- mapas ---------- */
  DATA.maps.forEach(m => {
    const b = el('button', 'reveal'); b.type = 'button';
    const img = el('img'); img.src = 'img/mapa-' + m.key + '.jpg'; img.alt = m.name; img.loading = 'lazy'; img.width = 720; img.height = 440;
    b.append(img, el('span', '', m.name));
    b.addEventListener('click', () => enlarge(img.src, m.name));
    $('mapGrid').appendChild(b);
    watch([b], (e, on, io) => { if (on) { e.classList.add('in'); io.unobserve(e); } });
  });

  /* ---------- cena de abertura ---------- */
  const scene = $('heroScene');
  let W = 0, H = 0, U = 1, back = null, narrow = false, mx = 0;
  const horda = [], embers = [], shots = [];
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ground = () => H * (narrow ? .87 : .84);
  const moon = () => narrow ? [W * .77, H * .68, Math.min(W * .17, 66)] : [W * .68, H * .34, Math.min(W, H) * .23];

  function skyline(c, r, base, color, minH, maxH, lit) {
    let x = -30;
    while (x < W + 30) {
      const bw = (30 + r() * 62) * U, bh = (minH + r() * (maxH - minH)) * H;
      c.fillStyle = color; c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - bh);
      if (r() < .45) { c.lineTo(x + bw * .3, base - bh - r() * 16 * U); c.lineTo(x + bw * .45, base - bh + 9 * U); c.lineTo(x + bw * .7, base - bh - r() * 11 * U); }
      c.lineTo(x + bw, base - bh + r() * 16 * U); c.lineTo(x + bw, base); c.fill();
      if (r() < .3) c.fillRect(x + bw * .5, base - bh - 28 * U, 2 * U, 30 * U);
      if (lit) for (let y = base - bh + 14 * U; y < base - 14 * U; y += 15 * U) for (let wx = x + 7 * U; wx < x + bw - 8 * U; wx += 13 * U) {
        if (r() > .09) continue;
        c.fillStyle = r() < .7 ? 'rgba(255,176,84,.8)' : 'rgba(120,220,255,.55)'; c.fillRect(wx, y, 4 * U, 6 * U);
      }
      x += bw + r() * 6 * U;
    }
  }
  function paintBack() {
    back = document.createElement('canvas'); back.width = scene.width; back.height = scene.height;
    const c = back.getContext('2d'), r = rnd(91);
    c.setTransform(scene.width / W, 0, 0, scene.height / H, 0, 0);
    let gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#04070d'); gr.addColorStop(.46, '#142033'); gr.addColorStop(.74, '#55281f'); gr.addColorStop(1, '#06080f');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 180; i++) { c.fillStyle = 'rgba(255,240,220,' + (.12 + r() * .5) + ')'; c.fillRect(r() * W, r() * H * .5, 1.4, 1.4); }
    const [x, y, m] = moon();
    gr = c.createRadialGradient(x, y, m * .6, x, y, m * 3.2); gr.addColorStop(0, 'rgba(255,96,36,.55)'); gr.addColorStop(1, 'rgba(255,60,20,0)');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    gr = c.createRadialGradient(x - m * .4, y - m * .4, m * .1, x, y, m); gr.addColorStop(0, '#ffdca6'); gr.addColorStop(.52, '#ff7a2e'); gr.addColorStop(1, '#85180b');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, m, 0, TAU); c.fill();
    for (let i = 0; i < 24; i++) { const a = r() * TAU, d = Math.sqrt(r()) * m * .84; c.fillStyle = 'rgba(90,10,5,' + (.1 + r() * .2) + ')'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r() * m * .14, 0, TAU); c.fill(); }
    for (let i = 0; i < 28; i++) { c.fillStyle = 'rgba(6,10,18,' + (.18 + r() * .26) + ')'; c.beginPath(); c.ellipse(r() * W, H * (.1 + r() * .45), (60 + r() * 190) * U, (4 + r() * 12) * U, 0, 0, TAU); c.fill(); }
    skyline(c, r, ground() - H * .07, '#1c1d2c', .12, .34, false);
    skyline(c, r, ground() - H * .025, '#0e1019', .07, .25, true);
    gr = c.createLinearGradient(0, ground() - H * .04, 0, H); gr.addColorStop(0, '#191420'); gr.addColorStop(1, '#06080f');
    c.fillStyle = gr; c.fillRect(0, ground() - H * .04, W, H);
    for (let i = 0; i < 90; i++) { const yy = ground() + r() * (H - ground()), ww = (10 + r() * 90) * U; c.fillStyle = 'rgba(255,120,50,' + (.04 + r() * .12) + ')'; c.fillRect(x - m * 1.4 + r() * m * 2.8 - ww / 2, yy, ww, 1.5 * U); }
  }
  function frameHero(t, dt) {
    const r = scene.getBoundingClientRect();
    if (!r.width) return;
    if (!back || r.width !== W || Math.abs(r.height - H) > 90) {
      W = r.width; H = r.height; narrow = W <= 640; U = Math.max(.6, Math.min(1.5, Math.min(W / 1200, H / 760)));
      const q = TOUCH ? 1 : Math.min(1.5, DPR); scene.width = Math.round(W * q); scene.height = Math.round(H * q);
      paintBack(); horda.length = 0; embers.length = 0;
      const n = narrow ? 7 : 15, kinds = ['common', 'camo', 'armored', 'screamer', 'runner', 'brute', 'healer', 'parasite', 'jumper', 'common'];
      for (let i = 0; i < n; i++) horda.push({ x: (i + .5) / n * W, d: ((i * 7) % 5) / 5, type: kinds[i % kinds.length], ph: i * 1.9 });
      for (let i = 0; i < (narrow ? 30 : 60); i++) embers.push({ x: Math.random() * W, y: Math.random() * H, v: 12 + Math.random() * 34, r: .6 + Math.random() * 1.8 });
    }
    const g = scene.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0);
    g.setTransform(scene.width / W, 0, 0, scene.height / H, 0, 0);
    const gy = ground(), shift = mx * 10;
    for (const [x, a] of [[W * .5, -1.25], [W * .93, -1.9]]) {
      const an = a + Math.sin(t * .45 + x) * .22, len = H * .95, y = gy - H * .05;
      const gr = g.createLinearGradient(x, y, x + Math.cos(an) * len, y + Math.sin(an) * len);
      gr.addColorStop(0, 'rgba(190,230,255,.2)'); gr.addColorStop(1, 'rgba(190,230,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an - .07) * len, y + Math.sin(an - .07) * len); g.lineTo(x + Math.cos(an + .07) * len, y + Math.sin(an + .07) * len); g.fill();
    }
    // a horda marcha para a esquerda, em direção às defesas
    const front = narrow ? W * .22 : W * .7;
    for (const z of horda.slice().sort((a, b) => a.d - b.d)) {
      z.x -= dt * (8 + z.d * 10) * U;
      if (z.x < front) z.x = W + 40 + Math.random() * 60;
      const s = (1.15 + z.d * 1.3) * U * (narrow ? .9 : 1), step = Math.sin(t * 3.4 + z.ph);
      g.save(); g.translate(z.x + shift * z.d, gy - H * .015 + z.d * H * .06); g.scale(-s, s); g.translate(0, -Math.abs(step));
      g.globalAlpha = Math.min(1, (.55 + z.d * .45) * Math.min(1, (z.x - front) / 80));
      g.drawImage(walker(z.type, Math.floor(((t * 3.4 + z.ph) / TAU % 1) * 8)), -40, -54, 80, 64); g.restore();
    }
    for (let i = 0; i < 6; i++) {
      const x = ((i * .21 + t * (.008 + i * .002)) % 1.3 - .15) * W, y = gy + (i % 3) * 22 * U, rx = W * .22;
      g.drawImage(fogSprite(), x - rx, y - rx * .16, rx * 2, rx * .32);
    }
    const aim = Math.sin(t * .8) * .16, y0 = gy + H * .035;
    if (narrow) {
      drawTower(g, 'tesla', W * .13, y0, 1.35, 'max', 0, t);
      drawTower(g, 'sniper', W * .34, y0 + 8, 1.25, 'asc', -.25 + aim, t);
      if (DINO) { g.save(); g.translate(W * .78, y0 + 8); g.scale(-1.55, 1.55); DINO.paint(g, { t, tier: 5, roar: t % 6 > 4.8 ? 1 - (t % 6 - 4.8) / 1.2 : 0, moving: false }); g.restore(); }
    } else {
      const x = f => W * f + shift;
      // brilho sob as defesas, para destacá-las do chão
      for (const [f, c] of [[.57, '255,170,80'], [.665, '90,220,255'], [.93, '255,110,40']]) {
        const gl = g.createRadialGradient(x(f), y0 + 14 * U, 0, x(f), y0 + 14 * U, 130 * U);
        gl.addColorStop(0, 'rgba(' + c + ',.3)'); gl.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gl; g.fillRect(x(f) - 130 * U, y0 - 120 * U, 260 * U, 260 * U);
      }
      if (DINO) { const cy = t % 6; g.save(); g.translate(x(.8), y0 + 6 * U); g.scale(-3.7 * U, 3.7 * U); DINO.paint(g, { t, tier: 5, roar: cy > 4.8 ? 1 - (cy - 4.8) / 1.2 : 0, moving: false }); g.restore(); }
      drawTower(g, 'railgun', x(.57), y0 - 4 * U, 2.5 * U, 'max', -.1 + aim, t);
      drawTower(g, 'gunner', x(.665), y0 + 28 * U, 2.3 * U, 'max', -.05 - aim, t, (t * 7) % 1 > .5 ? .9 : .3);
      drawTower(g, 'flame', x(.93), y0 + 22 * U, 2.25 * U, 'asc', Math.PI - .2 - aim, t);
      if (Math.random() < dt * 7) shots.push({ x0: x(.665) + 50 * U, y0: y0 - 8 * U, x1: x(.71 + Math.random() * .05), y1: gy - 12 * U, life: .09 });
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.life -= dt;
      if (s.life <= 0) { shots.splice(i, 1); continue; }
      g.strokeStyle = 'rgba(255,214,120,.9)'; g.lineWidth = 2.4 * U; g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x1, s.y1); g.stroke();
      g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(s.x1, s.y1, 4 * U, 0, TAU); g.fill();
    }
    for (const e of embers) {
      e.y -= e.v * dt; e.x += Math.sin(t + e.v) * dt * 14;
      if (e.y < -4) { e.y = H; e.x = Math.random() * W; }
      g.fillStyle = 'rgba(255,' + (120 + (e.v * 3 | 0)) + ',40,.75)'; g.fillRect(e.x, e.y, e.r, e.r);
    }
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mx = e.clientX / innerWidth - .5; }, { passive: true });

  /* ---------- um único relógio: só desenha o que está visível ---------- */
  const visible = { hero: true, stage: false };
  watch([scene], (e, on) => { visible.hero = on; });
  watch([stage], (e, on) => { visible.stage = on; });
  pick(current);
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < (TOUCH ? 40 : 32) || document.hidden) return;   // 24 a 30 quadros por segundo bastam aqui
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (visible.hero) frameHero(now / 1000, dt);
    if (visible.stage) paintStage(now / 1000);
  }
  if (calm) {
    const still = () => { frameHero(2, 0); paintStage(2); };
    still(); addEventListener('resize', still);
  } else requestAnimationFrame(loop);
  document.fonts && document.fonts.ready.then(() => { if (calm) paintStage(2); });
})();
