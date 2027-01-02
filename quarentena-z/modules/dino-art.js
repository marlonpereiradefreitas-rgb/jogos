/* Quarentena Z — o T-Rex de guerra do Domador Jurássico, desenhado por código.
 * Espaço local: +x é a frente, os pés ficam em (0,0); o corpo vai até perto de y = -56.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = '#07080d';

  /* pele, barriga, placas, luz — muda com a evolução */
  const SKINS = [
    { a: '#4f5d52', b: '#1c2421', belly: '#8d8a72', plate: '#2b313c', glow: '#9dff3a' },
    { a: '#4a5560', b: '#171d27', belly: '#8b8f93', plate: '#303a4c', glow: '#48e0ff' },
    { a: '#6a3a34', b: '#1f0f10', belly: '#a5826a', plate: '#33232a', glow: '#ff8a2a' },
    { a: '#3b3346', b: '#0e0b16', belly: '#6f6480', plate: '#221d30', glow: '#ff2d55' }
  ];
  const ASC = { a: '#3a2b14', b: '#0c0905', belly: '#8a6b2a', plate: '#c9962a', glow: '#ffd84a' };

  function paint(g, o) {
    const t = o.t || 0, walk = o.walk || 0, mv = o.moving ? 1 : 0;
    const bite = o.bite || 0, roar = o.roar || 0, tier = o.paragon ? 6 : (o.tier || 0);
    const C = o.paragon ? ASC : SKINS[tier >= 5 ? 3 : tier >= 3 ? 2 : tier >= 1 ? 1 : 0];
    const breath = Math.sin(t * 2.4);
    const jaw = Math.max(.12 + breath * .03, Math.sin(Math.min(1, bite) * Math.PI) * .75, roar > 0 ? .7 : 0);
    const bob = mv ? Math.abs(Math.sin(walk * .5)) * 2.2 : breath * .7;
    g.lineJoin = 'round'; g.lineCap = 'round';

    const grad = (x0, y0, x1, y1, c0, c1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };
    const shape = (fn, fill, lw) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || 1.3; g.strokeStyle = OUT; g.stroke(); } };
    const tri = (ax, ay, bx, by, cx, cy, fill, lw) => shape(() => { g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); }, fill, lw);
    const glow = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + (a || 'cc')); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const seam = (pts, w) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = (w || 1) * 3; g.strokeStyle = C.glow + '40'; g.stroke(); g.lineWidth = w || 1; g.strokeStyle = C.glow; g.stroke(); };

    /* perna: coxa maciça, canela recuada e pé com três garras */
    const leg = (hx, phase, back) => {
      const s = mv ? Math.sin(walk * .5 + phase) : 0, lift = mv ? Math.max(0, Math.cos(walk * .5 + phase)) * 5 : 0;
      const fx = hx + s * 9 + (back ? -2 : 3), fy = -lift;
      const hide = back ? grad(0, -30, 0, 0, C.b, OUT) : grad(hx - 8, -32, hx + 10, -4, C.a, C.b);
      shape(() => { g.moveTo(hx - 9, -28 - bob); g.bezierCurveTo(hx + 4, -34 - bob, hx + 13, -24 - bob, hx + 9, -15 - bob); g.lineTo(hx + 1, -11); g.bezierCurveTo(hx - 6, -15, hx - 11, -20 - bob, hx - 9, -28 - bob); }, hide);
      shape(() => { g.moveTo(hx + 1, -15 - bob); g.lineTo(hx + 8, -14 - bob); g.lineTo(fx - 3, fy - 7); g.lineTo(fx + 1, fy - 2); g.lineTo(fx - 4, fy - 2); g.lineTo(fx - 9, fy - 8); }, hide);
      shape(() => { g.moveTo(fx - 5, fy - 4); g.quadraticCurveTo(fx + 4, fy - 6, fx + 9, fy - 1); g.lineTo(fx - 5, fy + 1); }, hide);
      for (const d of [0, 3.6, 7]) tri(fx + d - 1, fy - 1.4, fx + d + 4.4, fy + 1.6, fx + d - .4, fy + .8, '#e9e2cf', .7);
      if (!back) seam([hx - 4, -26 - bob, hx + 5, -22 - bob, hx + 3, -15 - bob], .8);
    };

    /* sombra */
    g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(0, 2, 34, 7.5, 0, 0, TAU); g.fill();
    if (o.paragon || tier >= 4) glow(0, -2, 38, C.glow, '55');

    leg(2, Math.PI, true);

    /* cauda */
    const sway = Math.sin(t * 3 + walk * .25) * 4 + (o.tail || 0) * -9;
    const tail = () => { g.moveTo(-8, -38 - bob); g.bezierCurveTo(-28, -38 - bob, -40, -28 + sway, -58, -34 + sway * 1.4); g.bezierCurveTo(-42, -20 + sway, -26, -18 - bob, -6, -20 - bob); };
    shape(tail, grad(-30, -40, -30, -16, C.a, C.b));
    for (let i = 0; i < 6; i++) {
      const k = i / 6, x = -14 - k * 38, y = -37 - bob * (1 - k) + k * k * 4 + sway * k * k;
      tri(x + 4, y + 2, x - 3 - (tier >= 3 ? 2 : 0), y - 6 + k * 3 - (tier >= 3 ? 2 : 0), x - 3, y + 2.4, C.plate, .9);
    }
    seam([-10, -24 - bob, -28, -27 + sway * .4, -46, -30 + sway], .7);

    g.save(); g.translate(0, -bob);
    /* tronco */
    shape(() => { g.moveTo(-14, -36); g.bezierCurveTo(-6, -48, 14, -48, 22, -38); g.bezierCurveTo(28, -28, 20, -17, 8, -16); g.bezierCurveTo(-6, -14, -20, -22, -14, -36); }, grad(-6, -46, 8, -14, C.a, C.b), 1.5);
    shape(() => { g.moveTo(22, -32); g.bezierCurveTo(22, -20, 8, -15, -6, -18); g.bezierCurveTo(6, -22, 16, -26, 22, -32); }, C.belly, 0);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(2 + i * 4.6, -18 - i * 1.5); g.lineTo(6 + i * 4.4, -22 - i * 2.4); g.lineWidth = .8; g.strokeStyle = OUT; g.stroke(); }
    /* pescoço */
    shape(() => { g.moveTo(8, -44); g.bezierCurveTo(16, -56, 24, -58, 30, -56); g.lineTo(34, -40); g.bezierCurveTo(28, -34, 22, -28, 18, -26); }, grad(12, -56, 30, -30, C.a, C.b));
    /* armadura do dorso e espinhos */
    shape(() => { g.moveTo(-12, -38); g.bezierCurveTo(-4, -47, 8, -48, 18, -52); g.lineTo(22, -46); g.bezierCurveTo(12, -40, 0, -38, -10, -32); }, grad(0, -50, 0, -34, C.plate, C.b), 1.1);
    const spikes = 7;
    for (let i = 0; i < spikes; i++) {
      const k = i / (spikes - 1), x = -10 + k * 33, y = -40 - Math.sin(k * Math.PI * .8) * 7 - k * 9;
      const h = 6 + Math.sin(k * Math.PI) * 5 + Math.min(5, tier) * .8;
      tri(x - 3, y + 2, x - 4.5, y - h, x + 3, y + 1, o.paragon ? '#ffe08a' : '#c9ced8', .9);
      if (tier >= 2) glow(x - 4.4, y - h + 1, 3.4, C.glow, 'aa');
    }
    seam([-9, -35, 1, -40, 12, -42, 19, -47], 1.1);
    glow(15, -30, 9 + breath * 1.5, C.glow, 'bb');
    g.fillStyle = '#fff'; g.beginPath(); g.arc(15, -30, 1.8, 0, TAU); g.fill();

    /* cabeça */
    g.save(); g.translate(28, -50); g.rotate(-.06 - jaw * .22 + (bite > 0 ? .18 * bite : 0));
    // mandíbula
    g.save(); g.translate(2, 4); g.rotate(jaw * .72);
    if (jaw > .3) glow(14, -1, 12, o.paragon ? '#ffd84a' : '#ff5a1f', 'aa');
    shape(() => { g.moveTo(-4, -3); g.lineTo(24, 1); g.quadraticCurveTo(26, 4, 22, 6); g.lineTo(8, 9); g.quadraticCurveTo(-4, 9, -8, 2); }, grad(0, -2, 0, 9, C.a, C.b));
    for (let i = 0; i < 6; i++) tri(3 + i * 3.6, -.8 + i * .28, 4.6 + i * 3.6, -5.6 + i * .3, 6 + i * 3.6, -.4 + i * .28, '#f4eedc', .6);
    seam([-2, 4, 8, 6, 18, 4], .7);
    g.restore();
    // boca aberta
    if (jaw > .25) shape(() => { g.moveTo(-2, 2); g.lineTo(28, 1); g.lineTo(20, 4 + jaw * 10); g.lineTo(-1, 6); }, '#3a0610', 0);
    // crânio
    shape(() => { g.moveTo(-10, -4); g.bezierCurveTo(-8, -15, 4, -17, 12, -12); g.lineTo(27, -8); g.quadraticCurveTo(34, -5, 32, 1); g.lineTo(28, 3); g.lineTo(2, 3); g.quadraticCurveTo(-8, 4, -10, -4); }, grad(0, -16, 4, 4, C.a, C.b), 1.5);
    for (let i = 0; i < 7; i++) tri(5 + i * 3.6, 2.4, 6.4 + i * 3.6, 7.4 - (i % 2) * 1.6, 8 + i * 3.6, 2.4, '#f4eedc', .6);
    // placa craniana, sobrancelha e chifres
    shape(() => { g.moveTo(-9, -8); g.lineTo(2, -15); g.lineTo(14, -11); g.lineTo(26, -8); g.lineTo(16, -7); g.lineTo(6, -9); g.lineTo(-4, -5); }, C.plate, 1);
    tri(-2, -13, -12, -23 - Math.min(5, tier), 4, -15, o.paragon ? '#ffe08a' : '#b9bfca', 1);
    tri(5, -14, 0, -22 - Math.min(5, tier) * .8, 10, -13, o.paragon ? '#ffe08a' : '#b9bfca', 1);
    tri(20, -9, 19, -14, 24, -8, C.plate, .8);
    // olho em fenda
    shape(() => { g.moveTo(3, -7); g.quadraticCurveTo(8, -10, 13, -7); g.quadraticCurveTo(8, -3.6, 3, -7); }, OUT, 0);
    glow(8.6, -6.8, 8, C.glow);
    g.fillStyle = C.glow; g.beginPath(); g.ellipse(8.4, -6.7, 3, 1.9, 0, 0, TAU); g.fill();
    g.fillStyle = OUT; g.fillRect(8.2, -8.4, .9, 3.4);
    g.fillStyle = OUT; g.beginPath(); g.ellipse(28, -4, 1.4, .9, -.4, 0, TAU); g.fill();
    seam([-6, -1, 4, 0, 10, -2], .7);
    g.restore();

    /* braço com garras */
    const reach = bite * 3;
    shape(() => { g.moveTo(17, -30); g.quadraticCurveTo(26, -28, 27 + reach, -20); g.lineTo(32 + reach, -19); g.lineTo(26 + reach, -16); g.quadraticCurveTo(18, -20, 14, -24); }, grad(18, -30, 28, -18, C.a, C.b), 1.1);
    for (const d of [-2, 1, 4]) tri(29 + reach, -19 + d * .4, 36 + reach, -16 + d, 29 + reach, -17 + d * .4, '#e9e2cf', .6);
    g.restore();

    leg(-4, 0, false);

    /* canhão bio-neural nos ombros a partir da 4ª evolução */
    if (tier >= 4) {
      g.save(); g.translate(-4, -46 - bob);
      shape(() => { g.rect(-7, -6, 15, 7); }, grad(0, -6, 0, 1, C.plate, C.b), 1);
      shape(() => { g.rect(8, -4.6, 12, 4); }, '#596273', 1);
      glow(21, -2.6, 6 + breath * 2, C.glow);
      g.restore();
    }
    if (o.paragon) for (let i = 0; i < 8; i++) {
      const a = t * 1.2 + i * TAU / 8;
      glow(Math.cos(a) * 40, -28 + Math.sin(a) * 16, 4, '#ffd84a');
    }
    if (roar > 0) for (let i = 0; i < 3; i++) {
      g.beginPath(); g.arc(58, -48, 8 + i * 8 + (1 - roar) * 10, -.8, .8);
      g.lineWidth = 2.2; g.strokeStyle = C.glow + (i ? '66' : 'cc'); g.stroke();
    }
  }

  window.QZ_DINO_ART = { paint };
})();

/* feras da água e do ar: usam o mesmo espaço do T-Rex (+x é a frente, chão em 0,0) */
(function () {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#07080d', base = window.QZ_DINO_ART.paint;
  const pick = (list, tier) => list[tier >= 5 ? 4 : tier >= 4 ? 3 : tier >= 3 ? 2 : tier >= 2 ? 1 : 0];
  const WATER = [['#5aa9c9', '#f0735a'], ['#7f93a6', '#ffd36b'], ['#4f7fc4', '#ff5a5a'], ['#1c2436', '#9fe8ff'], ['#223a63', '#5dffc8']];
  const AIR = [['#a9b4c2', '#ffd23f'], ['#6b5536', '#a6ff4d'], ['#9a6b2f', '#ffb020'], ['#2b2530', '#ff4d6d'], ['#c23b1e', '#ffe066']];
  function tools(g) {
    return {
      shape(fn, fill, lw) { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || 1.4; g.strokeStyle = OUT; g.stroke(); } },
      dot(x, y, rx, ry, c, o) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = c; g.fill(); if (o) { g.lineWidth = 1.2; g.strokeStyle = OUT; g.stroke(); } }
    };
  }
  function shark(g, o, tier) {
    const T = tools(g), t = o.t || 0, bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), sw = Math.sin(t * 5) * 5;
    const [skin, glow] = o.paragon ? ['#3a2b14', '#ffd84a'] : pick(WATER, tier), k = .9 + Math.min(tier, 5) * .07;
    // poça dimensional de onde a fera salta
    T.dot(0, 0, 46 * k, 14 * k, 'rgba(12,60,110,.75)'); g.strokeStyle = 'rgba(150,230,255,.8)'; g.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.ellipse(0, 0, 14 + u * 40 * k, 5 + u * 12 * k, 0, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
    g.save(); g.scale(k, k); g.translate(bite * 10, -20 - Math.sin(t * 3) * 3 - bite * 10); g.rotate(-.18 - bite * .2);
    g.lineJoin = 'round';
    T.shape(() => { g.moveTo(-26, -4); g.lineTo(-48, -20 + sw); g.lineTo(-40, -3 + sw * .4); g.lineTo(-48, 12 + sw); g.lineTo(-26, 6); }, skin);   // cauda
    T.shape(() => { g.moveTo(-6, -16); g.quadraticCurveTo(-4, -38, -18, -42); g.quadraticCurveTo(-12, -26, -20, -12); }, skin);                    // barbatana
    T.shape(() => { g.moveTo(-30, 0); g.quadraticCurveTo(-6, -28, 30, -14); g.lineTo(44, -6 - bite * 9); g.lineTo(20, 0); g.lineTo(38, 8 + bite * 11); g.quadraticCurveTo(-2, 22, -30, 4); }, skin);
    T.shape(() => { g.moveTo(-22, 5); g.quadraticCurveTo(2, 20, 32, 9 + bite * 9); g.quadraticCurveTo(6, 8, -22, 5); }, '#e8eef2', 0);               // barriga
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) { const x = 22 + i * 4.4; g.beginPath(); g.moveTo(x, -2 - i * bite * 1.4); g.lineTo(x + 2, 3 - i * bite); g.lineTo(x + 4, -3 - i * bite * 1.4); g.fill(); g.beginPath(); g.moveTo(x - 2, 2 + i * bite * 1.9); g.lineTo(x, -3 + i * bite * 1.9); g.lineTo(x + 2, 3 + i * bite * 1.9); g.fill(); }
    T.shape(() => { g.moveTo(-2, 6); g.lineTo(-14, 24 - sw * .4); g.lineTo(8, 10); }, skin);
    T.dot(22, -11, 4.6, 3.6, glow, true); T.dot(23.4, -11, 1.4, 2.6, OUT);
    g.strokeStyle = OUT; g.lineWidth = 1.2; g.beginPath(); g.moveTo(15, -17); g.lineTo(29, -12); g.stroke();
    for (let i = 0; i < Math.min(tier, 5); i++) T.shape(() => { const x = -22 + i * 9; g.moveTo(x, -13 - (i < 3 ? i : 4 - i) * 1.5); g.lineTo(x + 3, -24 - i % 2 * 4); g.lineTo(x + 8, -15); }, glow, 1);
    g.restore();
    for (let i = 0; i < 6; i++) { const u = (t * 1.6 + i / 6) % 1; T.dot(Math.sin(i * 7) * 30 * k, -u * 22, 2.2 * (1 - u) + .6, 2.2 * (1 - u) + .6, '#bfeaff'); }
  }
  function raptor(g, o, tier) {
    const T = tools(g), t = o.t || 0, flap = Math.sin(t * (o.moving ? 13 : 6)), bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI);
    const [skin, glow] = o.paragon ? ['#6b4a0d', '#ffd84a'] : pick(AIR, tier), k = .9 + Math.min(tier, 5) * .08;
    T.dot(0, 2, 24 * k, 7 * k, 'rgba(0,0,0,.28)');
    g.save(); g.scale(k, k); g.translate(bite * 12, -44 - Math.sin(t * 3) * 4 + bite * 16); g.lineJoin = 'round';
    const wing = (dir, col) => T.shape(() => {
      g.moveTo(-2, -2); g.quadraticCurveTo(-14 * dir - 8, -30 * flap - 14, -40 * dir - 6, -30 * flap - 4);
      for (let i = 5; i >= 1; i--) { const u = i / 5; g.lineTo(-40 * dir * u - 4, -30 * flap * u + 6 + (1 - u) * 4); g.lineTo(-34 * dir * u - 2, -24 * flap * u + 1); }
      g.lineTo(6, 6);
    }, col);
    wing(-.55, '#1c1a22');
    T.shape(() => { g.moveTo(-14, 2); g.lineTo(-36, 10); g.lineTo(-30, 16); g.lineTo(-12, 9); }, skin);
    T.shape(() => { g.moveTo(-16, 2); g.quadraticCurveTo(-4, -14, 14, -10); g.quadraticCurveTo(20, 6, 2, 12); g.quadraticCurveTo(-12, 12, -16, 2); }, skin);
    T.dot(16, -14, 9, 8.4, tier >= 2 ? '#f4f1ea' : skin, true);
    T.shape(() => { g.moveTo(22, -17); g.quadraticCurveTo(36, -15, 33, -5); g.lineTo(29, -11); g.lineTo(21, -10); }, '#ffc02e');
    T.dot(19, -16, 2.8, 2.4, glow, true); T.dot(19.8, -16, 1, 1.4, OUT);
    g.strokeStyle = OUT; g.lineWidth = 1.6; g.beginPath(); g.moveTo(13, -21); g.lineTo(23, -18); g.stroke();
    wing(1, skin);
    g.strokeStyle = '#ffc02e'; g.lineWidth = 2.4;
    for (const x of [-4, 6]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + bite * 10, 18 + bite * 6); g.lineTo(x + 5 + bite * 10, 20 + bite * 6); g.moveTo(x + bite * 10, 18 + bite * 6); g.lineTo(x - 2 + bite * 10, 22 + bite * 6); g.stroke(); }
    for (let i = 0; i < Math.max(0, tier - 1); i++) T.shape(() => { const x = 10 - i * 5; g.moveTo(x, -20); g.lineTo(x - 9, -30 - i * 2); g.lineTo(x - 3, -18); }, glow, 1);
    g.restore();
  }
  window.QZ_DINO_ART.paint = function (g, o) {
    const tier = o.paragon ? 5 : (o.tier || 0);
    if (o.beast === 1) { g.save(); shark(g, o, tier); g.restore(); }
    else if (o.beast === 2) { g.save(); raptor(g, o, tier); g.restore(); }
    else base(g, o);
  };
})();
