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

  window.QZ_DINO_ART = {
    paint(g, o) {
      const n = Math.max(1, Math.min(5, o.tier || 1));
      g.save();
      if (o.beast === 1) water(g, o, o.paragon ? 5 : n);
      else if (o.beast === 2) air(g, o, o.paragon ? 5 : n);
      else tyrant(g, o, o.paragon ? 5 : n);
      g.restore();
    }
  };
})();
