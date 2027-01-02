/* Quarentena Z — arte viva da tela inicial: a cidade sitiada sob a lua de sangue. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const LOOK = { skin: '#8fa37a', cloth: '#3a2c3a', pants: '#232733' };
  const KINDS = ['common', 'camo', 'armored', 'screamer', 'common', 'runner', 'brute', 'common', 'healer', 'parasite', 'jumper', 'common'];
  let canvas, g, W = 0, H = 0, U = 1, back = null, t = 0, last = 0;
  const horde = [], embers = [], shots = [];

  // ruído fixo para a cidade não mudar a cada redimensionamento
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ground = () => H * .84;

  function skyline(c, r, base, color, minH, maxH, lit) {
    let x = -20;
    while (x < W + 20) {
      const bw = (30 + r() * 60) * U, bh = (minH + r() * (maxH - minH)) * H;
      c.fillStyle = color;
      c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - bh);
      if (r() < .45) { c.lineTo(x + bw * .3, base - bh - r() * 14 * U); c.lineTo(x + bw * .45, base - bh + 8 * U); c.lineTo(x + bw * .7, base - bh - r() * 10 * U); }
      c.lineTo(x + bw, base - bh + r() * 16 * U); c.lineTo(x + bw, base); c.fill();
      if (r() < .3) c.fillRect(x + bw * .5, base - bh - 26 * U, 2 * U, 28 * U);
      if (lit) for (let y = base - bh + 14 * U; y < base - 14 * U; y += 15 * U) for (let wx = x + 7 * U; wx < x + bw - 8 * U; wx += 13 * U) {
        if (r() > .085) continue;
        c.fillStyle = r() < .7 ? 'rgba(255,176,84,.75)' : 'rgba(120,220,255,.5)'; c.fillRect(wx, y, 4 * U, 6 * U);
      }
      x += bw + r() * 6 * U;
    }
  }

  function paintBack() {
    back = document.createElement('canvas'); back.width = canvas.width; back.height = canvas.height;
    const c = back.getContext('2d'), r = rnd(91);
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    let gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#05080f'); gr.addColorStop(.45, '#14202e'); gr.addColorStop(.72, '#4a2420'); gr.addColorStop(1, '#0a0708');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(255,240,220,' + (.15 + r() * .5) + ')'; c.fillRect(r() * W, r() * H * .45, 1.4, 1.4); }
    // lua de sangue
    const mx = W * .5, my = H * .34, mr = Math.min(W, H) * .25;
    gr = c.createRadialGradient(mx, my, mr * .6, mx, my, mr * 3);
    gr.addColorStop(0, 'rgba(255,96,36,.55)'); gr.addColorStop(1, 'rgba(255,60,20,0)');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    gr = c.createRadialGradient(mx - mr * .4, my - mr * .4, mr * .1, mx, my, mr);
    gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(.5, '#ff7a2e'); gr.addColorStop(1, '#8a1a0c');
    c.fillStyle = gr; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    for (let i = 0; i < 22; i++) { const a = r() * TAU, d = Math.sqrt(r()) * mr * .85; c.fillStyle = 'rgba(90,10,5,' + (.1 + r() * .2) + ')'; c.beginPath(); c.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, r() * mr * .14, 0, TAU); c.fill(); }
    // nuvens rasgadas
    for (let i = 0; i < 26; i++) { const x = r() * W, y = H * (.12 + r() * .42); c.fillStyle = 'rgba(8,12,20,' + (.18 + r() * .25) + ')'; c.beginPath(); c.ellipse(x, y, (60 + r() * 180) * U, (4 + r() * 12) * U, 0, 0, TAU); c.fill(); }
    skyline(c, r, ground() - H * .08, '#1b1c29', .14, .4, false);
    skyline(c, r, ground() - H * .03, '#0f111b', .08, .3, true);
    // chão: asfalto molhado refletindo a lua
    gr = c.createLinearGradient(0, ground() - H * .05, 0, H);
    gr.addColorStop(0, '#171219'); gr.addColorStop(1, '#030305');
    c.fillStyle = gr; c.fillRect(0, ground() - H * .05, W, H);
    for (let i = 0; i < 70; i++) { const y = ground() + r() * (H - ground()), w = (10 + r() * 90) * U; c.fillStyle = 'rgba(255,120,50,' + (.04 + r() * .12) + ')'; c.fillRect(mx - mr + r() * mr * 2 - w / 2, y, w, 1.5 * U); }
    // cerca de arame e barricadas
    c.strokeStyle = '#05060a'; c.lineWidth = 3 * U;
    const fy = ground() - H * .06;
    for (let x = 0; x < W; x += 54 * U) { c.beginPath(); c.moveTo(x, fy + 26 * U); c.lineTo(x + 3 * U, fy - 18 * U); c.stroke(); }
    c.lineWidth = 1.2 * U;
    for (const dy of [-14, 0, 14]) { c.beginPath(); for (let x = 0; x <= W; x += 18 * U) c.lineTo(x, fy + dy * U + Math.sin(x / (22 * U)) * 2 * U); c.stroke(); }
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const q = Math.min(1.5, window.devicePixelRatio || 1);
    if (back && W === r.width && H === r.height) return true;
    W = r.width; H = r.height; U = Math.max(.55, Math.min(1.6, H / 720));
    canvas.width = Math.round(W * q); canvas.height = Math.round(H * q);
    paintBack();
    horde.length = 0; embers.length = 0;
    const count = W < 700 ? 9 : 16;
    for (let i = 0; i < count; i++) horde.push({ x: (i + .5) / count * W, d: ((i * 7) % 5) / 5, type: KINDS[i % KINDS.length], ph: i * 1.9, side: i % 2 ? 1 : -1 });
    for (let i = 0; i < 46; i++) embers.push({ x: Math.random() * W, y: Math.random() * H, v: 12 + Math.random() * 34, r: .6 + Math.random() * 1.8 });
    return true;
  }

  function tower(key, x, y, s, ang, rec, paths) {
    g.save(); g.translate(x, y); g.scale(s, s);
    window.QZ_TOWER_ART.draw(g, { key, ang, rec, lvl: 4, spec: -1, tm: t, tw: 0, tier: 5, ac: '#ffd23f', paths });
    g.restore();
  }

  function frame(dt) {
    t += dt;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(back, 0, 0);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    // holofotes
    for (const [x, a] of [[W * .12, -1.25], [W * .88, -1.9]]) {
      const an = a + Math.sin(t * .45 + x) * .22, len = H * .95, y = ground() - H * .05;
      const gr = g.createLinearGradient(x, y, x + Math.cos(an) * len, y + Math.sin(an) * len);
      gr.addColorStop(0, 'rgba(190,230,255,.22)'); gr.addColorStop(1, 'rgba(190,230,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + Math.cos(an - .07) * len, y + Math.sin(an - .07) * len); g.lineTo(x + Math.cos(an + .07) * len, y + Math.sin(an + .07) * len); g.fill();
    }
    // a horda marcha das bordas para o centro
    const sorted = horde.slice().sort((a, b) => a.d - b.d);
    for (const z of sorted) {
      z.x -= z.side * dt * (7 + z.d * 9) * U;
      if (z.side > 0 ? z.x < W * .3 : z.x > W * .7) z.x = z.side > 0 ? W + 40 : -40;
      const s = (1.35 + z.d * 1.5) * U, step = Math.sin(t * 3.4 + z.ph);
      g.save(); g.translate(z.x, ground() - H * .02 + z.d * H * .085); g.scale(-z.side * s, s); g.translate(0, -Math.abs(step));
      g.globalAlpha = .55 + z.d * .45;
      window.QZ_ZOMBIE_ART.paint(g, z.type, LOOK, step * 2.4, step, 0);
      g.restore();
    }
    // defensores em primeiro plano
    const wide = W > 760, base = H * .9;
    if (wide) {
      const aim = Math.sin(t * .8) * .18;
      tower('railgun', W * .075, base - 8 * U, 2.5 * U, -.22 + aim, 0, [5, 3, 0]);
      tower('gunner', W * .19, base + 26 * U, 2.1 * U, -.1 - aim, (t * 7) % 1 > .5 ? .9 : .3, [3, 5, 0]);
      tower('tesla', W * .93, base + 22 * U, 2.2 * U, 0, 0, [5, 0, 3]);
      if (Math.random() < dt * 6) shots.push({ x0: W * .19 + 40 * U, y0: base - 8 * U, x1: W * (.33 + Math.random() * .08), y1: ground() - 20 * U, life: .09 });
      if (window.QZ_DINO_ART) {
        const cycle = t % 6, roar = cycle > 4.8 ? 1 - (cycle - 4.8) / 1.2 : 0;
        g.save(); g.translate(W * .81, base + 6 * U); g.scale(-3.5 * U, 3.5 * U);
        window.QZ_DINO_ART.paint(g, { t, tier: 3, roar, moving: false });
        g.restore();
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.life -= dt;
      if (s.life <= 0) { shots.splice(i, 1); continue; }
      g.strokeStyle = 'rgba(255,214,120,.9)'; g.lineWidth = 2.4 * U; g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x1, s.y1); g.stroke();
      g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(s.x1, s.y1, 4 * U, 0, TAU); g.fill();
    }
    // névoa rasteira e brasas
    for (let i = 0; i < 6; i++) {
      const x = ((i * .21 + t * (.008 + i * .002)) % 1.3 - .15) * W, y = ground() + (i % 3) * 24 * U, rx = W * .22;
      const gr = g.createRadialGradient(x, y, 0, x, y, rx);
      gr.addColorStop(0, 'rgba(150,170,190,.13)'); gr.addColorStop(1, 'rgba(150,170,190,0)');
      g.save(); g.translate(x, y); g.scale(1, .16); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, TAU); g.fill(); g.restore();
    }
    for (const e of embers) {
      e.y -= e.v * dt; e.x += Math.sin(t + e.v) * dt * 14;
      if (e.y < -4) { e.y = H; e.x = Math.random() * W; }
      g.fillStyle = 'rgba(255,' + (120 + (e.v * 3 | 0)) + ',40,.75)'; g.fillRect(e.x, e.y, e.r, e.r);
    }
  }

  const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  function covered() {
    const el = document.elementFromPoint && document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    return !!el && !el.closest('#homeScreen');
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < (TOUCH ? 66 : 32)) return; // ~30 quadros por segundo (15 no celular)
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!document.body.classList.contains('menu-mode') || document.hidden || !canvas.offsetParent) return;
    if (covered()) return; // com uma janela por cima, a cena não é repintada
    if (resize()) frame(dt);
  }

  function start() {
    canvas = document.getElementById('homeShowcase');
    if (!canvas || !window.QZ_TOWER_ART || !window.QZ_ZOMBIE_ART) return;
    g = canvas.getContext('2d');
    requestAnimationFrame(loop);
  }
  start();
})();
