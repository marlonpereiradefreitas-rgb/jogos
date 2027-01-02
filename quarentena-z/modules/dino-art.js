/* Quarentena Z — as feras do Domador: terra, água e ar, cinco estágios cada.
 * Espaço local: +x é a frente; os pés (ou a linha d'água) ficam em (0,0).
 * o = { beast:0|1|2, tier:1..5, paragon, t, walk, moving, bite, roar }
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#0a0c14';
  const mix = (hex, f) => { const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f); return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) + (t - ((n >> s) & 255)) * p).toString(16).padStart(2, '0')).join(''); };
  function kit(g) {
    const lg = (x0, y0, x1, y1, stops) => { const r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c)); return r; };
    const ink = w => { g.lineWidth = w; g.strokeStyle = OUT; g.stroke(); };
    const blob = (fn, fill, w) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); if (w !== 0) ink(w || 1.5); };
    const poly = (pts, fill, w) => blob(() => pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])), fill, w);
    const oval = (x, y, rx, ry, fill, w, rot) => { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, TAU); g.fillStyle = fill; g.fill(); if (w) ink(w); };
    const curve = (fn, w, c) => { g.beginPath(); fn(); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
    const eye = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r * 3); gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00'); oval(x, y, r * 3, r * 3, gr); oval(x, y, r, r * .82, col, 1); oval(x + r * .18, y, r * .22, r * .66, OUT); oval(x - r * .35, y - r * .3, r * .22, r * .2, '#ffffff'); };
    return { lg, ink, blob, poly, oval, curve, eye };
  }

  /* ==================== TERRA: o tirano ==================== */
  const LAND = [
    ['#7d9a4a', '#46602a', '#d9cf9a', '#ffd23f'], ['#5f8a78', '#2c4f47', '#cbd8b8', '#7dffd0'], ['#a8643a', '#5e3018', '#f0d2a0', '#ffb020'],
    ['#6a4a86', '#34214a', '#cdb8dd', '#ff5ac8'], ['#3c4258', '#171a28', '#b9b2a2', '#ff3b3b']
  ];
  function tyrant(g, o, n) {
    const K = kit(g), t = o.t || 0, asc = o.paragon;
    const [skin, dark, belly, glow] = asc ? ['#7a5a14', '#3a2804', '#ffe6a0', '#fff27a'] : LAND[n - 1];
    const bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), roar = o.roar > 0 ? 1 : 0, gape = Math.max(bite, roar * .9, .12 + .05 * Math.sin(t * 2.4));
    const walk = o.moving ? Math.sin((o.walk || 0) * .55) : 0, breathe = Math.sin(t * 2.4) * .8, sway = Math.sin(t * 2.2) * 2.4;
    const k = (.78 + n * .07) * (asc ? 1.14 : 1);
    K.oval(0, 1, 34 * k, 9 * k, 'rgba(0,0,0,.34)');
    g.save(); g.scale(k, k); g.lineJoin = 'round';
    const leg = (x, phase, col) => {
      const lift = Math.max(0, phase) * 5, fx = x + phase * 7;
      K.blob(() => { g.moveTo(x - 9, -24); g.bezierCurveTo(x - 14, -12, x - 4, -10, fx - 6, -7 - lift); g.lineTo(fx - 3, -2 - lift); g.lineTo(fx + 9, -2 - lift); g.lineTo(fx + 11, 1 - lift); g.lineTo(fx - 7, 1 - lift); g.lineTo(fx - 9, -6 - lift); g.bezierCurveTo(x + 2, -13, x + 12, -18, x + 7, -28); }, col);
      for (const d of [1, 5, 9]) K.poly([[fx + d, -1 - lift], [fx + d + 4, 2 - lift], [fx + d - .5, 1.6 - lift]], '#f4ead2', .8);
    };
    leg(2, -walk, dark);
    // cauda e corpo numa silhueta só
    K.blob(() => {
      g.moveTo(-52, -40 + sway); g.bezierCurveTo(-34, -36 + sway * .5, -24, -52 - breathe, -2, -50 - breathe);
      g.bezierCurveTo(14, -50, 16, -60, 24, -62); g.lineTo(34, -48); g.bezierCurveTo(28, -40, 26, -30, 16, -22);
      g.bezierCurveTo(4, -14, -14, -16, -20, -24); g.bezierCurveTo(-32, -26, -42, -32 + sway * .6, -52, -40 + sway);
    }, K.lg(0, -58, 0, -14, [mix(skin, .25), skin, dark]), 1.8);
    K.blob(() => { g.moveTo(26, -46); g.bezierCurveTo(24, -34, 14, -18, -2, -18); g.bezierCurveTo(-12, -18, -18, -22, -20, -25); g.bezierCurveTo(-2, -25, 14, -30, 26, -46); }, belly, 0);
    for (let i = 0; i < 5; i++) K.curve(() => { g.moveTo(-10 + i * 6, -20 - i * 2.4); g.quadraticCurveTo(-6 + i * 6, -24 - i * 3, -8 + i * 6.4, -28 - i * 3.4); }, .9, 'rgba(40,24,10,.32)');
    for (let i = 0; i < 6; i++) K.curve(() => { const x = -30 + i * 8.4; g.moveTo(x, -44 - (i > 1 ? 4 : 0)); g.quadraticCurveTo(x + 5, -38, x + 2, -31); }, 2.4, 'rgba(0,0,0,.2)');   // listras
    // crista: espinhos no estágio 2, maiores e luminosos depois
    for (let i = 0; i < 8; i++) {
      const x = -40 + i * 8, y = [-38, -41, -46, -49, -50, -50, -52, -58][i] + (i < 2 ? sway * .6 : 0), h = n >= 2 ? 4 + n * 1.5 + (i % 2) * 2 : 3;
      K.poly([[x - 3, y + 2], [x - 1, y - h], [x + 4, y + 1]], n >= 4 || asc ? K.lg(x, y, x, y - h, [dark, glow]) : K.lg(x, y, x, y - h, [dark, mix(skin, .3)]), 1);
    }
    leg(-14, walk, skin);
    for (let i = 0; i < 34; i++) { const x = -26 + (i * 13) % 46, y = -45 + (i * 7) % 22; K.oval(x, y, 1.5, 1.1, i % 3 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.2)'); }
    K.curve(() => { g.moveTo(-18, -30); g.quadraticCurveTo(-8, -40, 2, -34); g.quadraticCurveTo(10, -30, 14, -38); }, 1.6, 'rgba(0,0,0,.28)');
    // couraça de guerra
    if (n >= 3) { const metal = asc || n >= 5 ? ['#7a5408', '#ffe58a', '#8a600c'] : ['#3a4254', '#c6d0e0', '#454f63'];
      K.blob(() => { g.moveTo(-6, -49); g.quadraticCurveTo(10, -50, 16, -46); g.lineTo(10, -34); g.quadraticCurveTo(0, -30, -8, -36); }, K.lg(-8, -50, 16, -30, metal), 1.4);
      for (const [x, y] of [[-3, -44], [6, -45], [11, -41], [0, -35]]) K.oval(x, y, 1.3, 1.3, glow);
      if (n >= 4) for (const [x, y] of [[-6, -50], [6, -51]]) K.poly([[x - 3, y + 2], [x + 2, y - 12], [x + 4, y + 2]], K.lg(x, y, x, y - 12, metal), 1.1);
    }
    // braços
    for (const [dx, col] of [[4, dark], [0, skin]]) { K.blob(() => { g.moveTo(16 + dx, -36); g.quadraticCurveTo(28 + dx, -32, 30 + dx, -24); g.lineTo(26 + dx, -23); g.quadraticCurveTo(22 + dx, -28, 15 + dx, -28); }, col, 1.2); K.poly([[30 + dx, -24], [34 + dx, -22], [28 + dx, -22]], '#f4ead2', .8); }
    // cabeça
    g.save(); g.translate(26 + bite * 7, -56 + breathe * .6 - roar * 4); g.rotate(-roar * .22 + bite * .12);
    g.save(); g.rotate(gape * .52);   // mandíbula de baixo
    K.blob(() => { g.moveTo(-6, 4); g.lineTo(26, 6); g.quadraticCurveTo(30, 10, 22, 13); g.lineTo(6, 14); g.quadraticCurveTo(-6, 14, -8, 6); }, K.lg(0, 3, 0, 15, [skin, dark]));
    for (let i = 0; i < 6; i++) K.poly([[5 + i * 3.6, 6], [6.6 + i * 3.6, 1.6], [8.4 + i * 3.6, 6.2]], '#fff8e4', .7);
    g.restore();
    if (gape > .25) K.blob(() => { g.moveTo(-4, 3); g.lineTo(27, 3); g.lineTo(22 * Math.cos(gape * .52), 22 * Math.sin(gape * .52) + 6); }, '#7c1420', 0);
    K.blob(() => { g.moveTo(-10, -2); g.bezierCurveTo(-10, -15, 2, -17, 9, -13); g.quadraticCurveTo(15, -9, 25, -9); g.quadraticCurveTo(33, -8, 32, 1); g.lineTo(28, 4); g.lineTo(0, 5); g.quadraticCurveTo(-10, 6, -10, -2); }, K.lg(0, -17, 0, 6, [mix(skin, .3), skin, dark]), 1.7);
    for (let i = 0; i < 7; i++) K.poly([[5 + i * 3.6, 3.8], [6.8 + i * 3.6, 9 + (i % 2)], [8.6 + i * 3.6, 3.8]], '#fff8e4', .7);
    K.oval(27, -4, 1.8, 1.4, OUT); K.curve(() => { g.moveTo(-1, -11); g.quadraticCurveTo(6, -15, 12, -9); }, 3, dark);
    K.eye(5, -7, 3, glow);
    if (n >= 2) K.poly([[-2, -13], [-7, -21 - n], [4, -15]], K.lg(0, -13, -6, -22, [dark, '#f4ead2']), 1);
    if (n >= 4 || asc) { K.poly([[8, -13], [10, -24], [15, -11]], K.lg(8, -13, 10, -24, [dark, glow]), 1); K.curve(() => { g.moveTo(-8, 0); g.lineTo(2, -2); g.lineTo(6, 2); }, 1, glow); }
    if (asc) { K.poly([[-6, -16], [-8, -30], [-1, -22], [3, -33], [7, -22], [14, -29], [12, -15]], K.lg(0, -33, 0, -15, ['#fff7c0', '#d89b10']), 1.2); K.oval(3, -20, 1.8, 1.8, '#ff3b5c'); }
    g.restore();
    if (roar) for (let i = 0; i < 3; i++) K.curve(() => g.arc(62, -54, 7 + i * 7, -.7, .7), 2, glow);
    g.restore();
  }

  /* ==================== ÁGUA ==================== */
  function ripples(g, K, t, r) {
    K.oval(0, 1, r, r * .3, 'rgba(6,40,78,.45)');
    for (let i = 0; i < 3; i++) { const u = (t * .6 + i / 3) % 1; g.globalAlpha = (1 - u) * .8; K.curve(() => g.ellipse(0, 1, r * (.35 + u * .85), r * .3 * (.35 + u * .85), 0, 0, TAU), 1.4, '#bfefff'); g.globalAlpha = 1; }
  }
  function spray(g, K, t, r, n) { for (let i = 0; i < n; i++) { const u = (t * 1.5 + i / n) % 1; K.oval(Math.sin(i * 7.3) * r * (.5 + u * .5), -u * 20 + u * u * 14, 2.4 * (1 - u) + .5, 2.4 * (1 - u) + .5, '#dff6ff'); } }
  function teeth(g, K, x0, y0, x1, y1, n, h) { for (let i = 0; i < n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, w = (x1 - x0) / n; K.poly([[x, y], [x + w * .5, y + h], [x + w, y + (y1 - y0) / n]], '#ffffff', .6); } }
  /* corpo de peixe comum: comprimento L, altura H, mandíbula abrindo */
  function fish(g, K, o, L, H, cols, gape) {
    const [top, side, bellyCol, glow] = cols, sw = Math.sin((o.t || 0) * 7) * H * .3;
    K.blob(() => { g.moveTo(-L * .42, -H * .1); g.quadraticCurveTo(-L * .62, -H * .35, -L * .72, -H * .95 + sw); g.quadraticCurveTo(-L * .6, -H * .25 + sw * .6, -L * .58, sw * .5); g.quadraticCurveTo(-L * .6, H * .3 + sw * .6, -L * .7, H * .75 + sw); g.quadraticCurveTo(-L * .58, H * .35, -L * .42, H * .12); }, K.lg(-L * .7, 0, -L * .4, 0, [top, side]));
    g.save(); g.rotate(gape * .34); K.blob(() => { g.moveTo(-L * .1, H * .34); g.quadraticCurveTo(L * .2, H * .6, L * .45, H * .24); g.lineTo(L * .02, H * .16); }, bellyCol); teeth(g, K, L * .16, H * .22, L * .43, H * .24, 6, -H * .2); g.restore();
    if (gape > .2) K.blob(() => { g.moveTo(L * .06, H * .06); g.lineTo(L * .48, -H * .04); g.lineTo(L * .4, H * .18 + gape * H * .45); }, '#8a1626', 0);
    K.blob(() => { g.moveTo(-L * .46, -H * .1); g.bezierCurveTo(-L * .24, -H * .7, L * .18, -H * .82, L * .52, -H * .1); g.lineTo(L * .42, H * .06); g.lineTo(L * .06, H * .14); g.bezierCurveTo(L * .02, H * .45, -L * .24, H * .5, -L * .46, H * .12); }, K.lg(0, -H * .7, 0, H * .45, [mix(top, .22), top, side]), 1.8);
    K.blob(() => { g.moveTo(-L * .38, H * .14); g.quadraticCurveTo(-L * .14, H * .52, L * .04, H * .18); g.quadraticCurveTo(-L * .16, H * .22, -L * .38, H * .14); }, bellyCol, 0);
    teeth(g, K, L * .18, H * .1, L * .45, -H * .02, 6, H * .2);
    K.eye(L * .29, -H * .22, H * .11, glow);
    K.curve(() => { g.moveTo(L * .2, -H * .4); g.lineTo(L * .38, -H * .24); }, 2.2, side);
    for (let i = 0; i < 3; i++) K.curve(() => { g.moveTo(L * (.1 - i * .055), -H * .26); g.quadraticCurveTo(L * (.07 - i * .055), -H * .04, L * (.1 - i * .055), H * .1); }, 1.1, 'rgba(0,0,0,.4)');
    K.curve(() => { g.moveTo(-L * .3, -H * .4); g.quadraticCurveTo(0, -H * .6, L * .24, -H * .44); }, 1.4, 'rgba(255,255,255,.35)');
  }
  function water(g, o, n) {
    const K = kit(g), t = o.t || 0, asc = o.paragon, bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), gape = Math.max(bite, .16 + .08 * Math.sin(t * 3));
    const leap = -Math.sin(t * 2.6) * 2.5 - bite * 14, tilt = -.1 - bite * .24;
    ripples(g, K, t, [26, 30, 36, 40, 52][n - 1]);
    g.save(); g.lineJoin = 'round';
    if (n === 1 && !asc) {   // piranhas em cardume
      for (const [x, y, s, ph] of [[-14, -8, .72, 1.7], [12, -4, .62, 3.4], [2, -17, 1, 0]]) {
        g.save(); g.translate(x + bite * 8, y + Math.sin(t * 5 + ph) * 3 - bite * 8); g.scale(s, s); g.rotate(tilt);
        fish(g, K, Object.assign({}, o, { t: t + ph }), 30, 23, ['#4f7f8a', '#27474f', '#ff7a3c', '#ffd23f'], gape); K.poly([[-6, -14], [0, -22], [6, -13]], '#ff7a3c', 1); g.restore();
      }
    } else {
      g.translate(bite * 10, -(n >= 5 ? 22 : 16) + leap); g.rotate(tilt);
      if (asc) {
        fish(g, K, o, 98, 40, ['#7a5a10', '#3a2a04', '#fff0b8', '#fff27a'], gape);
        K.poly([[-14, -24], [-4, -46], [2, -28], [12, -50], [18, -26]], K.lg(0, -50, 0, -24, ['#fff7c0', '#d89b10']), 1.3);
      } else if (n === 2) {   // barracuda: comprida, prateada, listrada
        fish(g, K, o, 70, 20, ['#a9bccb', '#5d7488', '#eef6fb', '#aaff3c'], gape);
        for (let i = 0; i < 5; i++) K.curve(() => { g.moveTo(-22 + i * 9, -9); g.lineTo(-26 + i * 9, 2); }, 2.6, 'rgba(30,50,70,.55)');
        K.poly([[-6, -11], [-14, -23], [2, -12]], '#5d7488', 1); K.poly([[34, -2], [46, 1], [33, 4]], '#a9bccb', 1);
      } else if (n === 3) {   // tubarão de guerra
        fish(g, K, o, 72, 30, ['#6f8296', '#374556', '#e6eef4', '#48e0ff'], gape);
        K.poly([[-10, -17], [-12, -40], [10, -19]], K.lg(0, -40, 0, -17, ['#9fb2c6', '#374556']), 1.5);
        K.poly([[-2, 6], [-18, 26], [12, 11]], '#4a5b6f', 1.4);
        K.blob(() => { g.moveTo(-22, -15); g.lineTo(2, -19); g.lineTo(0, -11); g.lineTo(-20, -8); }, K.lg(-22, -19, 2, -8, ['#2c3648', '#9aa8bd']), 1.2); K.oval(-16, -13, 1.6, 1.6, '#48e0ff'); K.oval(-4, -15, 1.6, 1.6, '#48e0ff');
      } else if (n === 4) {   // orca sombria
        fish(g, K, o, 78, 36, ['#1c2130', '#07090f', '#f4f7fb', '#ff4d6d'], gape);
        K.oval(12, -11, 8, 4.4, '#f4f7fb', 0, -.35); K.oval(-16, 3, 10, 5, '#f4f7fb', 0, .2);
        K.poly([[-10, -20], [-6, -50], [8, -22]], K.lg(0, -50, 0, -20, ['#3a4258', '#07090f']), 1.5);
        K.poly([[-2, 8], [-20, 30], [14, 13]], '#11151f', 1.4); K.eye(22.6, -8, 3.4, '#ff4d6d');
      } else {   // megalodon: enorme, encouraçado, cheio de cicatrizes
        fish(g, K, o, 104, 44, ['#3d5266', '#16222f', '#c9d6df', '#5dffc8'], gape);
        K.poly([[-18, -26], [-20, -58], [-8, -40], [12, -29]], K.lg(0, -58, 0, -26, ['#7c95ab', '#16222f']), 1.7);
        K.poly([[-2, 10], [-26, 38], [20, 17]], K.lg(0, 10, -20, 38, ['#3d5266', '#16222f']), 1.6);
        for (let i = 0; i < 5; i++) K.poly([[-40 + i * 11, -14 - (i < 3 ? i * 4 : (4 - i) * 4)], [-37 + i * 11, -30 - (i % 2) * 5], [-31 + i * 11, -17 - (i < 3 ? i * 3 : 6)]], K.lg(0, -34, 0, -14, ['#b8fff0', '#1d8f78']), 1);
        for (const [x, y] of [[-16, -6], [-6, -2], [4, -10]]) K.curve(() => { g.moveTo(x, y); g.lineTo(x + 8, y - 8); }, 1.4, '#c98a8a');
        teeth(g, K, 16, 5, 48, -1, 7, 9);
      }
    }
    g.restore();
    spray(g, K, t, 30 + n * 3, 5 + n);
  }

  /* ==================== AR ==================== */
  const AIR = [
    ['#8a98ae', '#3d465a', '#f2f4f8', '#ffd23f'],   // falcão
    ['#8a6a48', '#46321f', '#e8d6b4', '#a6ff4d'],   // coruja
    ['#7a4e24', '#3a220e', '#f6efe0', '#ffb020'],   // águia
    ['#2e2a38', '#121019', '#c8b8a8', '#ff4d6d'],   // condor
    ['#d8471c', '#7a1a08', '#ffd66a', '#fff27a']    // fênix
  ];
  function air(g, o, n) {
    const K = kit(g), t = o.t || 0, asc = o.paragon;
    const [main, dark, light, glow] = asc ? ['#e0a816', '#7a5404', '#fff6c8', '#fffbe0'] : AIR[n - 1];
    const bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), f = Math.sin(t * (o.moving ? 11 : 6)), k = (.72 + n * .09) * (asc ? 1.16 : 1);
    K.oval(0, 2, 22 * k, 6 * k, 'rgba(0,0,0,.26)');
    g.save(); g.scale(k, k); g.translate(bite * 14, -46 - Math.sin(t * 3) * 3 + bite * 18); g.lineJoin = 'round';
    if (n >= 5 || asc) for (let i = 0; i < 12; i++) { const u = (t * .9 + i / 12) % 1; g.globalAlpha = (1 - u) * .85; K.oval(-14 - u * 34, Math.sin(i * 2.7 + t * 4) * (6 + u * 10) + 4, 4.5 * (1 - u) + 1, 4.5 * (1 - u) + 1, i % 2 ? glow : main); g.globalAlpha = 1; }
    const span = 34 + n * 4, feathers = n === 2 ? 5 : n === 4 ? 8 : 6;
    const wing = (side, col, tipCol) => {
      g.save(); g.scale(side, 1);
      const tipX = -span * .86, tipY = -f * span * .62 - 6;
      for (let i = feathers - 1; i >= 0; i--) {   // penas primárias
        const u = (i + 1) / feathers, bx = -6 - span * .5 * u, by = -3 - f * span * .34 * u, len = 11 + n * 1.4 + (n === 5 ? 5 : 0);
        K.blob(() => { g.moveTo(bx + 4, by - 3); g.quadraticCurveTo(bx - 7 - u * 7, by + len * .35 - f * 6 * u, bx - 5 - u * 12, by + len - f * 9 * u); g.quadraticCurveTo(bx + 2, by + len * .5, bx + 7, by + 1); }, K.lg(bx, by, bx - 8, by + len, [col, tipCol]), 1);
      }
      K.blob(() => { g.moveTo(2, -4); g.quadraticCurveTo(tipX * .4, tipY - 14, tipX, tipY); g.quadraticCurveTo(tipX * .55, tipY * .45 + 4, 6, 6); }, K.lg(0, -10, tipX, tipY, [mix(col, .18), col, dark]), 1.6);
      for (let i = 1; i <= 3; i++) K.curve(() => { g.moveTo(0, -2 + i); g.quadraticCurveTo(tipX * .35, tipY * .5 - 8 + i * 3, tipX * (.55 + i * .1), tipY * (.5 + i * .12) + i * 2); }, .9, 'rgba(0,0,0,.3)');
      g.restore();
    };
    wing(-.62, dark, '#100c10');
    // cauda
    const tl = n >= 5 || asc ? 34 : 18 + n;
    for (const dy of [-4, 2, 8]) K.blob(() => { g.moveTo(-10, 2); g.quadraticCurveTo(-20, dy - 2, -tl - 4, dy + 4 + Math.sin(t * 5 + dy) * 2); g.quadraticCurveTo(-20, dy + 7, -8, 8); }, K.lg(-8, 0, -tl, dy, [main, n >= 5 || asc ? glow : dark]), 1);
    K.blob(() => { g.moveTo(-16, 3); g.bezierCurveTo(-10, -12, 10, -15, 17, -8); g.bezierCurveTo(22, 4, 10, 14, -2, 13); g.quadraticCurveTo(-13, 12, -16, 3); }, K.lg(0, -14, 0, 13, [mix(main, .25), main, dark]), 1.6);
    K.blob(() => { g.moveTo(8, -6); g.bezierCurveTo(20, 0, 10, 13, -4, 12); g.quadraticCurveTo(4, 5, 8, -6); }, light, 0);
    for (let i = 0; i < 4; i++) K.curve(() => { g.moveTo(1 + i * 3, 4 + (i % 2) * 3); g.lineTo(3 + i * 3, 7 + (i % 2) * 3); }, 1, dark);
    // cabeça
    g.save(); g.translate(17 + bite * 3, -13 + bite * 2);
    const head = n === 2 ? 11.5 : 9;
    K.oval(0, 0, head, head * .94, K.lg(0, -head, 0, head, [n === 3 ? '#ffffff' : mix(main, .25), n === 3 ? '#e6e9f0' : main]), 1.6);
    if (n === 2) {   // coruja: disco facial, orelhas e olhos grandes
      K.oval(1, 1, 8.4, 7.6, light, 1); K.poly([[-9, -6], [-10, -18], [-2, -10]], main, 1.2); K.poly([[4, -10], [12, -17], [10, -5]], main, 1.2);
      K.eye(-2.4, -1, 2.9, glow); K.eye(5.4, -1, 2.9, glow); K.poly([[.4, 2], [2, 7.5], [3.8, 2]], '#e0a030', 1);
    } else {
      if (n === 4) { K.oval(-6, 5, 7, 4.4, '#f0ece4', 1.1); K.oval(0, -4, 6, 4, '#c8685a', 0); }
      K.blob(() => { g.moveTo(6, -5); g.quadraticCurveTo(20, -5, 19, 7); g.lineTo(15, 2); g.lineTo(6, 3); }, K.lg(6, -5, 18, 6, ['#ffe27a', '#e08a10']), 1.3);
      if (bite > .3) K.poly([[7, 4], [15, 8], [7, 8]], '#e08a10', 1);
      K.eye(2.6, -2, 2.6, glow); K.curve(() => { g.moveTo(-3, -7); g.lineTo(7, -3); }, 2, dark);
      if (n >= 3 || asc) for (let i = 0; i < 3; i++) K.poly([[-2 - i * 3, -7 + i], [-16 - i * 3, -14 + i * 5 + Math.sin(t * 6 + i) * 2], [-4 - i * 3, -2 + i * 2]], K.lg(-2, -7, -18, -10, [main, glow]), 1);
    }
    if (asc) K.poly([[-7, -8], [-8, -21], [-2, -14], [1, -25], [5, -14], [10, -20], [8, -7]], K.lg(0, -25, 0, -7, ['#ffffff', '#f0b416']), 1.1);
    g.restore();
    wing(1, main, n >= 5 || asc ? glow : dark);
    // garras
    for (const x of [-2, 8]) {
      const gx = x + bite * 11, gy = 19 + bite * 7;
      K.curve(() => { g.moveTo(x, 10); g.lineTo(gx, gy); }, 3.6, OUT); K.curve(() => { g.moveTo(x, 10); g.lineTo(gx, gy); }, 2.2, '#f2b02c');
      for (const d of [-4, 1, 5]) K.curve(() => { g.moveTo(gx, gy); g.quadraticCurveTo(gx + d, gy + 1, gx + d + 1, gy + 5); }, 1.8, '#f2b02c');
    }
    g.restore();
  }

  /* ==================== ASCENSÕES: as três feras do fim do mundo ==================== */
  const pulse = t => .5 + .5 * Math.sin(t * 5);
  function smoke(g, t, n, r, y, col) {
    for (let i = 0; i < n; i++) { const u = (t * .45 + i * .173) % 1, x = Math.sin(i * 2.6) * r + Math.sin(t + i) * 4; g.globalAlpha = (1 - u) * .5; g.fillStyle = i % 4 ? '#100208' : col; g.beginPath(); g.arc(x, y - u * 44, 4 + u * 11, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  function burn(g, x, y, r, col) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 4.5); gr.addColorStop(0, col); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 4.5, 0, TAU); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(x - r * 5, y - r * 2.4); g.quadraticCurveTo(x - r, y - r, x + r * 1.5, y); g.quadraticCurveTo(x - r, y + r, x - r * 5, y - r * 2.4); g.fill();
    g.fillStyle = '#fff6d0'; g.beginPath(); g.ellipse(x, y, r * .8, r * .45, -.3, 0, TAU); g.fill();
  }
  function fangs(K, x0, y0, x1, y1, n, h) { for (let i = 0; i < n; i++) { const u = i / n, w = (x1 - x0) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, len = h * (i % 3 === 1 ? 1.5 : 1); K.poly([[x, y], [x + w * .45, y + len], [x + w, y + (y1 - y0) / n]], '#fff1d6', .8); } }

  /* o Tirano do Abismo: couraça de obsidiana rachada em lava, máscara de osso, coroa de chifres */
  function abyssRex(g, o) {
    const K = kit(g), t = o.t || 0, bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), roar = o.roar > 0 ? 1 : 0, gape = Math.max(bite, roar, .3 + .08 * Math.sin(t * 2.2));
    const walk = o.moving ? Math.sin((o.walk || 0) * .5) : 0, br = Math.sin(t * 2) * 1.4, sway = Math.sin(t * 1.8) * 4, lava = '#ff3a12', hot = '#ffb020';
    const ground = g.createRadialGradient(0, 0, 4, 0, 0, 60); ground.addColorStop(0, 'rgba(255,50,10,.55)'); ground.addColorStop(1, 'rgba(255,50,10,0)');
    g.fillStyle = ground; g.beginPath(); g.ellipse(0, 1, 60, 17, 0, 0, TAU); g.fill();
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + .3; K.curve(() => { g.moveTo(0, 1); g.lineTo(Math.cos(a) * 22, 1 + Math.sin(a) * 7); g.lineTo(Math.cos(a + .18) * 44, 1 + Math.sin(a + .18) * 13); }, 1.4, 'rgba(255,90,20,' + (.4 + .4 * pulse(t + i)) + ')'); }
    smoke(g, t, 12, 36, -10, '#5a0a00');
    g.lineJoin = 'round';
    const leg = (x, ph, col) => {
      const lift = Math.max(0, ph) * 7, fx = x + ph * 10;
      K.blob(() => { g.moveTo(x - 13, -36); g.bezierCurveTo(x - 22, -18, x - 6, -14, fx - 9, -10 - lift); g.lineTo(fx - 5, -3 - lift); g.lineTo(fx + 13, -3 - lift); g.lineTo(fx + 16, 2 - lift); g.lineTo(fx - 10, 2 - lift); g.lineTo(fx - 13, -9 - lift); g.bezierCurveTo(x + 3, -20, x + 18, -26, x + 10, -42); }, col, 2);
      for (const d of [0, 6, 12]) K.poly([[fx + d, -2 - lift], [fx + d + 8, 4 - lift], [fx + d - 1, 2.4 - lift]], '#e8dcc0', 1);
    };
    leg(4, -walk, '#160a0e');
    K.blob(() => { g.moveTo(-80, -62 + sway); g.bezierCurveTo(-52, -50 + sway * .5, -36, -80 - br, -2, -76 - br); g.bezierCurveTo(22, -76, 24, -90, 36, -94); g.lineTo(52, -72); g.bezierCurveTo(42, -58, 40, -44, 24, -32); g.bezierCurveTo(6, -20, -22, -22, -32, -36); g.bezierCurveTo(-48, -40, -62, -48 + sway * .6, -80, -62 + sway); }, K.lg(0, -88, 0, -20, ['#4a2c34', '#231017', '#0b0306']), 2.4);
    for (const s of [[[-52, -53], [-40, -58], [-34, -50], [-22, -54]], [[-24, -68], [-14, -58], [-18, -48], [-8, -40]], [[-4, -70], [4, -60], [0, -50], [12, -40], [10, -30]], [[16, -66], [24, -58], [20, -48], [30, -42]]]) {
      const p = () => s.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
      K.curve(p, 4, 'rgba(255,60,10,' + (.25 + .2 * pulse(t + s[0][0])) + ')'); K.curve(p, 1.4, hot);
    }
    for (let i = 0; i < 11; i++) { const x = -62 + i * 9, y = [-54, -55, -60, -68, -73, -76, -77, -76, -78, -86, -91][i] + (i < 2 ? sway * .7 : 0), hh = 10 + Math.sin(i / 10 * Math.PI) * 20 + (i % 2) * 5; K.poly([[x - 5, y + 4], [x - 7, y - hh], [x + 6, y + 2]], K.lg(x, y, x - 6, y - hh, ['#1a080c', '#5a1a12', hot]), 1.5); }
    leg(-22, walk, '#2c151c');
    for (let i = 0; i < 5; i++) K.curve(() => { g.moveTo(-6 + i * 7, -54 - i * 2); g.quadraticCurveTo(2 + i * 7, -40, -8 + i * 7.6, -28 - i * 2); }, 2.6, '#d8cbb0');
    for (const dx of [6, 0]) { K.blob(() => { g.moveTo(26 + dx, -54); g.quadraticCurveTo(46 + dx, -50, 50 + dx, -34); g.lineTo(43 + dx, -32); g.quadraticCurveTo(38 + dx, -42, 24 + dx, -42); }, dx ? '#14080c' : '#2c151c', 1.6); for (const d of [0, 4]) K.poly([[47 + dx + d, -34], [56 + dx + d, -28], [46 + dx + d, -30]], '#e8dcc0', .9); }
    g.save(); g.translate(40 + bite * 11, -86 + br - roar * 6); g.rotate(-roar * .24 + bite * .14);
    g.save(); g.rotate(gape * .55);
    K.blob(() => { g.moveTo(-9, 6); g.lineTo(40, 9); g.quadraticCurveTo(45, 15, 33, 20); g.lineTo(9, 22); g.quadraticCurveTo(-9, 21, -12, 9); }, K.lg(0, 5, 0, 23, ['#3a1c24', '#0e0306']), 2);
    fangs(K, 8, 9, 40, 9, 8, -8);
    g.restore();
    if (gape > .2) { const m = g.createRadialGradient(4, 10, 2, 10, 10, 34); m.addColorStop(0, '#fff0a0'); m.addColorStop(.3, '#ff6a10'); m.addColorStop(1, '#3a0400'); K.blob(() => { g.moveTo(-6, 4); g.lineTo(41, 4); g.lineTo(34 * Math.cos(gape * .55), 34 * Math.sin(gape * .55) + 9); }, m, 0); }
    K.blob(() => { g.moveTo(-15, -3); g.bezierCurveTo(-15, -23, 3, -26, 13, -20); g.quadraticCurveTo(22, -14, 38, -14); g.quadraticCurveTo(50, -12, 49, 2); g.lineTo(43, 7); g.lineTo(0, 8); g.quadraticCurveTo(-15, 9, -15, -3); }, K.lg(0, -26, 0, 9, ['#5a343c', '#231017']), 2.2);
    K.blob(() => { g.moveTo(0, -20); g.quadraticCurveTo(16, -20, 24, -13); g.lineTo(44, -11); g.quadraticCurveTo(49, -8, 47, -2); g.lineTo(34, -3); g.lineTo(28, 2); g.lineTo(20, -4); g.lineTo(8, -2); g.quadraticCurveTo(-2, -8, 0, -20); }, K.lg(0, -20, 30, 2, ['#f4ead0', '#a8977a']), 1.5);
    fangs(K, 6, 6, 45, 6, 9, 10);
    K.oval(42, -8, 2.4, 1.8, OUT);
    K.blob(() => { g.moveTo(4, -14); g.quadraticCurveTo(12, -17, 20, -9); g.quadraticCurveTo(10, -6, 4, -14); }, '#14040a', 1);
    burn(g, 12, -11, 2.6, '#ff1a1a');
    for (const [x, y, lx, ly] of [[-8, -15, -28, -34], [-1, -21, -14, -48], [8, -21, 6, -46], [17, -17, 24, -34]]) K.blob(() => { g.moveTo(x - 4, y); g.quadraticCurveTo((x + lx) / 2 - 7, (y + ly) / 2, lx, ly); g.quadraticCurveTo((x + lx) / 2 + 3, (y + ly) / 2 + 2, x + 5, y - 1); }, K.lg(x, y, lx, ly, ['#0e0306', '#6a4a3a', '#f4ead0']), 1.4);
    for (let i = 0; i < 3; i++) K.curve(() => { const x = 18 + i * 9; g.moveTo(x, 8); g.quadraticCurveTo(x + 2, 14 + pulse(t + i) * 8, x, 17 + pulse(t + i) * 10); }, 1.6, 'rgba(255,120,30,.85)');
    g.restore();
    if (roar) for (let i = 0; i < 3; i++) K.curve(() => g.arc(96, -84, 10 + i * 10, -.75, .75), 3, lava);
    for (let i = 0; i < 10; i++) { const u = (t * .8 + i * .107) % 1; g.globalAlpha = 1 - u; K.oval(-50 + i * 11 + Math.sin(t * 3 + i) * 4, -20 - u * 72, 1.8 * (1 - u) + .5, 1.8 * (1 - u) + .5, i % 2 ? hot : lava); } g.globalAlpha = 1;
  }

  /* o Leviatã: megalodonte negro com mandíbula de osso, seis olhos e tentáculos */
  function leviathan(g, o) {
    const K = kit(g), t = o.t || 0, bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), gape = Math.max(bite, .38 + .08 * Math.sin(t * 2.6)), sw = Math.sin(t * 4) * 7, red = '#ff2448';
    const pool = g.createRadialGradient(0, 0, 6, 0, 0, 74); pool.addColorStop(0, 'rgba(60,0,20,.9)'); pool.addColorStop(.7, 'rgba(20,0,30,.6)'); pool.addColorStop(1, 'rgba(10,0,20,0)');
    g.fillStyle = pool; g.beginPath(); g.ellipse(0, 2, 74, 23, 0, 0, TAU); g.fill();
    for (let i = 0; i < 3; i++) { const u = (t * .55 + i / 3) % 1; g.globalAlpha = 1 - u; K.curve(() => g.ellipse(0, 2, 30 + u * 46, 9 + u * 14, 0, 0, TAU), 1.8, '#ff5a78'); } g.globalAlpha = 1;
    for (const [bx, dir, ph] of [[-52, -1, 0], [50, 1, 2], [-20, -1, 4]]) {
      const path = () => { g.moveTo(bx, 3); g.bezierCurveTo(bx + dir * 16, -14, bx + dir * (2 + Math.sin(t * 2 + ph) * 12), -30, bx + dir * (18 + Math.sin(t * 2.4 + ph) * 8), -44); };
      K.curve(path, 9, OUT); K.curve(path, 6.4, '#2a0c24'); K.curve(path, 1.4, red);
    }
    g.save(); g.lineJoin = 'round'; g.translate(bite * 12, -34 - Math.sin(t * 2.2) * 3 - bite * 18); g.rotate(-.12 - bite * .22);
    const L = 132, H = 62;
    K.blob(() => { g.moveTo(-L * .4, -H * .12); g.quadraticCurveTo(-L * .6, -H * .4, -L * .72, -H * 1.05 + sw); g.lineTo(-L * .6, -H * .35 + sw * .6); g.lineTo(-L * .66, -H * .1 + sw * .5); g.lineTo(-L * .56, sw * .4); g.quadraticCurveTo(-L * .62, H * .45 + sw * .6, -L * .7, H * .8 + sw); g.quadraticCurveTo(-L * .54, H * .35, -L * .4, H * .14); }, K.lg(-L * .72, 0, -L * .4, 0, ['#5a0a20', '#160612']), 2.2);
    g.save(); g.rotate(gape * .4);
    K.blob(() => { g.moveTo(-L * .12, H * .36); g.quadraticCurveTo(L * .2, H * .72, L * .48, H * .3); g.lineTo(L * .36, H * .22); g.lineTo(0, H * .18); }, K.lg(0, H * .2, 0, H * .65, ['#e8dcc4', '#6a5a50']), 2);
    fangs(K, L * .08, H * .22, L * .46, H * .28, 9, -12);
    g.restore();
    const m = g.createRadialGradient(L * .1, H * .16, 2, L * .16, H * .2, L * .36); m.addColorStop(0, '#ffb0a0'); m.addColorStop(.3, '#c0102a'); m.addColorStop(1, '#1a0008');
    K.blob(() => { g.moveTo(L * .02, H * .04); g.lineTo(L * .5, -H * .08); g.lineTo(L * .42, H * .2 + gape * H * .5); }, m, 0);
    K.blob(() => { g.moveTo(-L * .45, -H * .1); g.bezierCurveTo(-L * .24, -H * .78, L * .18, -H * .9, L * .54, -H * .12); g.lineTo(L * .44, H * .06); g.lineTo(L * .06, H * .14); g.bezierCurveTo(L * .02, H * .5, -L * .24, H * .54, -L * .45, H * .13); }, K.lg(0, -H * .75, 0, H * .5, ['#3a2440', '#140a1c', '#05020a']), 2.4);
    K.blob(() => { g.moveTo(L * .12, -H * .54); g.quadraticCurveTo(L * .38, -H * .5, L * .54, -H * .12); g.lineTo(L * .4, -H * .08); g.lineTo(L * .34, -H * .2); g.lineTo(L * .24, -H * .14); g.lineTo(L * .1, -H * .3); }, K.lg(L * .1, -H * .5, L * .5, -H * .1, ['#f4ead0', '#8a7a68']), 1.6);
    for (let i = 0; i < 5; i++) K.curve(() => { g.moveTo(-L * (.02 + i * .07), -H * .34); g.quadraticCurveTo(-L * (-.02 + i * .07), -H * .05, -L * (.06 + i * .07), H * .22); }, 2.4, '#c9bca0');
    for (let i = 0; i < 4; i++) K.curve(() => { g.moveTo(-L * (.05 + i * .075), -H * .26); g.lineTo(-L * (.085 + i * .075), H * .08); }, 1.6, 'rgba(255,36,72,' + (.35 + .6 * pulse(t + i)) + ')');
    fangs(K, L * .14, H * .09, L * .48, -H * .03, 10, 12);
    for (const [x, y, r] of [[.3, -.3, 2.8], [.38, -.25, 2], [.23, -.37, 1.7]]) burn(g, L * x, H * y, r, red);
    for (let i = 0; i < 9; i++) { const x = -L * .36 + i * L * .074, y = -H * (.36 + Math.sin((i + 1) / 10 * Math.PI) * .3), hh = 12 + Math.sin((i + 1) / 10 * Math.PI) * 20; K.poly([[x - 5, y + 4], [x - 10 - (i === 4 ? 8 : 0), y - hh - (i === 4 ? 20 : 0)], [x + 7, y + 1]], K.lg(x, y, x - 10, y - hh, ['#14081a', '#6a0a2a', '#ff5a78']), 1.6); }
    K.blob(() => { g.moveTo(-L * .02, H * .14); g.lineTo(-L * .24, H * .68); g.lineTo(-L * .08, H * .48); g.lineTo(-L * .04, H * .62); g.lineTo(L * .16, H * .24); }, K.lg(0, H * .1, -L * .2, H * .7, ['#241430', '#5a0a20']), 2);
    g.restore();
    for (let i = 0; i < 16; i++) { const u = (t * 1.3 + i / 16) % 1; K.oval(Math.sin(i * 7.3) * 56 * (.5 + u * .5), -u * 30 + u * u * 24, 3.4 * (1 - u) + .6, 3.4 * (1 - u) + .6, i % 3 ? '#e8f4ff' : '#ff8aa0'); }
  }

  /* a Ceifadora dos Céus: fênix morta, ossos e fogo violeta, envergadura enorme */
  function doomBird(g, o) {
    const K = kit(g), t = o.t || 0, bite = Math.sin(Math.min(1, o.bite || 0) * Math.PI), f = Math.sin(t * (o.moving ? 8 : 4.4)) * .6 + .38, fire = '#b43cff', hot = '#f0b8ff';
    K.oval(0, 2, 44, 11, 'rgba(30,0,50,.5)');
    g.save(); g.translate(bite * 18, -72 - Math.sin(t * 2.4) * 4 + bite * 30); g.lineJoin = 'round';
    for (let i = 0; i < 20; i++) { const u = (t * .8 + i / 20) % 1; g.globalAlpha = (1 - u) * .8; K.oval(-24 - u * 58, Math.sin(i * 2.7 + t * 4) * (8 + u * 18) + 8, 8 * (1 - u) + 1, 8 * (1 - u) + 1, i % 3 ? fire : hot); } g.globalAlpha = 1;
    const wing = (s, dim) => {
      g.save(); g.scale(s, 1);
      const tx = -86, ty = -f * 48 - 22;
      for (let i = 8; i >= 0; i--) {
        const u = (i + 1) / 9, bx = -8 - 70 * u, by = -6 - f * 32 * u - 12 * u, len = 30 + (i % 2) * 9;
        K.blob(() => { g.moveTo(bx + 7, by - 4); g.quadraticCurveTo(bx - 12 - u * 10, by + len * .4, bx - 10 - u * 22, by + len - f * 14 * u); g.lineTo(bx - 2, by + len * .5); g.lineTo(bx - 1, by + len * .75); g.quadraticCurveTo(bx + 8, by + len * .3, bx + 11, by + 2); }, K.lg(bx, by, bx - 12, by + len, dim ? ['#160822', '#4a1470'] : ['#1c0a2a', '#6a1ca8', hot]), 1.2);
      }
      K.blob(() => { g.moveTo(3, -8); g.quadraticCurveTo(tx * .35, ty - 30, tx, ty); g.quadraticCurveTo(tx * .6, ty * .45 + 2, 8, 10); }, K.lg(0, -14, tx, ty, ['#2a1438', '#12061c', '#3a0a5a']), 2);
      const bone = () => { g.moveTo(2, -8); g.quadraticCurveTo(tx * .35, ty - 24, tx, ty); };
      K.curve(bone, 4.6, OUT); K.curve(bone, 2.8, '#d8cbb0');
      for (const u of [.38, .66]) K.curve(() => { g.moveTo(tx * u, (ty - 24) * u * 1.15); g.lineTo(tx * u - 10, (ty - 24) * u + 26); }, 1.8, '#a898b0');
      K.poly([[tx, ty], [tx - 14, ty - 12], [tx - 4, ty + 4]], '#f4ead0', 1.2);
      g.restore();
    };
    wing(-.7, true);
    for (const dy of [-12, -2, 9, 19]) K.blob(() => { g.moveTo(-14, 2); g.quadraticCurveTo(-34, dy - 4, -66 - Math.abs(dy), dy + 6 + Math.sin(t * 4 + dy) * 5); g.quadraticCurveTo(-34, dy + 10, -10, 12); }, K.lg(-10, 0, -76, dy, ['#1c0a2a', '#6a1ca8', hot]), 1.2);
    K.blob(() => { g.moveTo(-22, 5); g.bezierCurveTo(-14, -18, 16, -22, 26, -12); g.bezierCurveTo(32, 6, 15, 22, -2, 20); g.quadraticCurveTo(-18, 18, -22, 5); }, K.lg(0, -22, 0, 20, ['#3a2048', '#160a22', '#06020a']), 2);
    for (let i = 0; i < 5; i++) K.curve(() => { g.moveTo(-6 + i * 6, -10 + i); g.quadraticCurveTo(6 + i * 5, 4, -4 + i * 5.4, 15 - i); }, 2.4, '#d8cbb0');
    burn(g, 4, 2, 2.4 + pulse(t), fire);
    g.save(); g.translate(28 + bite * 5, -20 + bite * 3);
    const neck = () => { g.moveTo(-14, 10); g.quadraticCurveTo(-4, -4, 2, 0); };
    K.curve(neck, 10, OUT); K.curve(neck, 7, '#241230');
    for (const [lx, ly] of [[-26, -18], [-18, -30], [-4, -36], [10, -30]]) K.blob(() => { g.moveTo(-5, -8); g.quadraticCurveTo(lx * .5 - 4, ly * .7, lx, ly + Math.sin(t * 5 + lx) * 2); g.quadraticCurveTo(lx * .3 + 5, ly * .4, 6, -11); }, K.lg(0, -8, lx, ly, ['#1c0a2a', fire, hot]), 1.2);
    K.blob(() => g.arc(3, -2, 11, 0, TAU), K.lg(-6, -13, 14, 9, ['#f4ead0', '#8a7a88']), 2);
    K.blob(() => { g.moveTo(11, -9); g.quadraticCurveTo(34, -10, 32, 13); g.quadraticCurveTo(26, 2, 11, 3); }, K.lg(10, -8, 32, 10, ['#d8cbb0', '#3a2a30']), 1.8);
    K.blob(() => { g.moveTo(11, 4); g.lineTo(24, 7 + bite * 7); g.lineTo(9, 10 + bite * 4); }, '#4a3a40', 1.4);
    K.oval(5.5, -3, 4.4, 3.8, OUT); burn(g, 6, -3, 2, '#e040ff');
    g.restore();
    wing(1, false);
    for (const x of [-4, 10]) {
      const gx = x + bite * 16, gy = 33 + bite * 10, leg = () => { g.moveTo(x, 16); g.lineTo(gx, gy); };
      K.curve(leg, 5.4, OUT); K.curve(leg, 3.2, '#c9bca0');
      for (const d of [-8, 1, 9]) { const claw = () => { g.moveTo(gx, gy); g.quadraticCurveTo(gx + d, gy + 1, gx + d + 2, gy + 10); }; K.curve(claw, 3.4, OUT); K.curve(claw, 1.8, '#f4ead0'); }
    }
    g.restore();
  }

  window.QZ_DINO_ART = {
    paint(g, o) {
      const n = Math.max(1, Math.min(5, o.tier || 1));
      g.save();
      if (o.paragon) { (o.beast === 1 ? leviathan : o.beast === 2 ? doomBird : abyssRex)(g, o); g.restore(); return; }
      if (n >= 3) { const col = ['#ff7a1a', '#2fd8ff', '#ffd23f'][o.beast || 0], r = 30 + n * 5, gr = g.createRadialGradient(0, -6, 4, 0, -6, r); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -4, r, r * .5, 0, 0, TAU); g.fill(); }
      if (o.beast === 1) water(g, o, o.paragon ? 5 : n);
      else if (o.beast === 2) air(g, o, o.paragon ? 5 : n);
      else tyrant(g, o, o.paragon ? 5 : n);
      g.restore();
    }
  };
})();
