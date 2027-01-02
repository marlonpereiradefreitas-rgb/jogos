/* Quarentena Z — as feras da Domadora: terra, água e ar, cinco estágios cada, mais a ascensão.
 * Estilo realista: sem contorno de desenho; volume por sombreado, pele com textura, penas em camadas.
 * Espaço local: +x é a frente; os pés (ou a linha d'água) ficam em (0,0).
 * o = { beast:0|1|2, tier:1..5, paragon, t, walk, moving, bite, roar }
 * Cada pose é pintada uma vez e guardada; no jogo só se copia a imagem.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (h, f) => { const t = f < 0 ? 0 : 255, p = Math.abs(f); return '#' + hex(h).map(v => Math.round(v + (t - v) * p).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => 'rgba(' + hex(h).join(',') + ',' + a + ')';
  const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function kit(g) {
    const lg = (x0, y0, x1, y1, stops) => { const r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c)); return r; };
    const path = fn => { g.beginPath(); fn(); g.closePath(); };
    const fill = (fn, f) => { path(fn); g.fillStyle = f; g.fill(); };
    const oval = (x, y, rx, ry, f, rot) => { g.beginPath(); g.ellipse(x, y, Math.max(.05, rx), Math.max(.05, ry), rot || 0, 0, TAU); g.fillStyle = f; g.fill(); };
    const line = (fn, w, c) => { g.beginPath(); fn(); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    // mancha macia: músculo (clara) ou dobra (escura)
    const soft = (x, y, rx, ry, col, a, rot) => { g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(1, ry / rx); const r = g.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, rgba(col, a)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore(); };
    /* uma massa do corpo: preenche, recorta e aplica textura/volume por dentro */
    const mass = (fn, f, inside) => { fill(fn, f); if (!inside) return; g.save(); path(fn); g.clip(); inside(); g.restore(); };
    const scales = (x0, y0, x1, y1, n, dark, light, size, seed) => { const r = rand(seed || 7); for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = size * (.55 + r() * .8); oval(x, y, s, s * .72, rgba(dark, .16 + r() * .22), r() * 3); oval(x - s * .25, y - s * .3, s * .55, s * .36, rgba(light, .1 + r() * .18)); } };
    const tooth = (x, y, dx, dy, w, c) => { fill(() => { g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .3 + dx * .5, y + dy * .6, x + dx, y + dy); g.quadraticCurveTo(x + w * .5 + dx * .4, y + dy * .45, x + w, y); }, lg(x, y, x + dx, y + dy, [c || '#b9a98a', '#f6efdc'])); };
    const eye = (x, y, r, col, glow) => {
      if (glow) soft(x, y, r * 5, r * 5, col, .65);
      oval(x, y, r * 1.5, r * 1.15, 'rgba(8,6,6,.75)', -.15);
      oval(x, y, r, r * .82, lg(x, y - r, x, y + r, [mix(col, -.35), col, mix(col, .35)]));
      oval(x + r * .12, y, r * (glow ? .16 : .24), r * .72, '#0a0706');
      oval(x - r * .34, y - r * .32, r * .2, r * .16, 'rgba(255,255,255,.9)');
    };
    return { lg, path, fill, oval, line, soft, mass, scales, tooth, eye };
  }
  const shadow = (K, x, rx, ry, a) => K.soft(x, 0, rx, ry, '#000000', a || .55);

  /* ==================== TERRA ==================== */
  const LAND = [   // dorso, flanco, ventre, olho: cores de bicho, não de brinquedo
    ['#3f4526', '#727a45', '#b9ad82', '#d99a1c'], ['#2f3d33', '#5b7260', '#a9ad90', '#c9a22a'], ['#4a2a18', '#8a5632', '#c2a074', '#e08a12'],
    ['#2b2530', '#544a58', '#9a8d88', '#d8401c'], ['#17171b', '#3a3940', '#7d7268', '#ff3a14']
  ];
  function rex(g, p) {
    const K = kit(g), asc = p.asc, n = p.n;
    const [back, side, belly, iris] = asc ? ['#0b0708', '#241619', '#4a2a22', '#ff5a10'] : LAND[n - 1];
    const s = asc ? 1.28 : .74 + n * .075, br = Math.sin(p.u) * .7, sway = Math.sin(p.u + 1) * 2.6, walk = p.moving ? Math.sin(p.w) : 0, bite = p.bite, gape = Math.max(bite, p.roar ? .95 : 0, asc ? .34 : .14);
    shadow(K, 0, 46 * s, 11 * s);
    g.save(); g.scale(s, s);
    const leg = (x, ph, far) => {
      const lift = Math.max(0, ph) * 6, fx = x + ph * 9, a = far ? mix(back, -.25) : back, b = far ? mix(side, -.4) : side;
      const thigh = () => { g.moveTo(x - 11, -36); g.bezierCurveTo(x - 15, -24, x - 7, -17, x - 1, -15); g.bezierCurveTo(x - 4, -12, fx - 8, -11 - lift, fx - 5, -4 - lift); g.lineTo(fx - 1, -3 - lift); g.bezierCurveTo(fx + 1, -9 - lift, x + 5, -13, x + 7, -16); g.bezierCurveTo(x + 15, -22, x + 12, -36, x + 2, -40); };
      K.mass(thigh, K.lg(x - 10, -40, x + 8, 0, [b, a]), () => { K.soft(x - 1, -29, 9, 12, '#ffffff', far ? .05 : .16, .3); K.soft(x + 7, -22, 7, 12, '#000000', .45); K.scales(x - 14, -40, x + 14, -2, 90, '#000000', '#ffffff', .9, 11); });
      K.fill(() => { g.moveTo(fx - 6, -4 - lift); g.quadraticCurveTo(fx + 2, -5 - lift, fx + 10, -1.5 - lift); g.lineTo(fx + 12, .8 - lift); g.lineTo(fx - 5, .8 - lift); }, K.lg(fx, -5, fx, 1, [b, mix(a, -.2)]));
      for (const d of [2, 7, 11.5]) K.tooth(fx + d, -1.4 - lift, 3.4, 2.6, 1.3, '#2a2018');
    };
    leg(5, -walk, true);
    // cauda, tronco e pescoço numa silhueta anatômica
    const trunk = () => { g.moveTo(-68, -44 + sway); g.bezierCurveTo(-48, -40 + sway * .6, -34, -54 - br, -10, -54 - br); g.bezierCurveTo(6, -54, 12, -52, 18, -60); g.bezierCurveTo(22, -66, 28, -68, 32, -66); g.lineTo(38, -50); g.bezierCurveTo(30, -46, 30, -38, 24, -30); g.bezierCurveTo(14, -19, -4, -18, -15, -25); g.bezierCurveTo(-26, -31, -40, -33 + sway * .4, -52, -38 + sway * .8); g.bezierCurveTo(-58, -41 + sway, -63, -43 + sway, -68, -44 + sway); };
    K.mass(trunk, K.lg(0, -64, 0, -20, [back, side, side, belly]), () => {
      K.soft(-6, -46, 22, 9, '#ffffff', .14); K.soft(6, -24, 22, 9, mix(belly, .25), .65); K.soft(-16, -34, 12, 14, '#000000', .45); K.soft(20, -40, 9, 14, '#000000', .3);
      for (let i = 0; i < 9; i++) { const x = -48 + i * 8; K.fill(() => { g.moveTo(x, -62); g.quadraticCurveTo(x + 8, -48, x + 2, -36 + (i % 2) * 4); g.quadraticCurveTo(x + 3, -48, x - 5, -62); }, rgba('#000000', asc ? .1 : .2)); }
      K.scales(-70, -66, 40, -18, 420, '#000000', '#ffffff', 1, 3);
      for (let i = 0; i < 9; i++) K.line(() => { g.moveTo(-12 + i * 4.4, -19 - i * 1.5); g.quadraticCurveTo(-8 + i * 4.4, -24 - i * 2, -10 + i * 4.6, -29 - i * 2.4); }, .7, rgba('#000000', .22));
    });
    K.line(() => { g.moveTo(-66, -44 + sway); g.bezierCurveTo(-48, -40 + sway * .6, -34, -54 - br, -10, -54 - br); g.bezierCurveTo(6, -54, 12, -52, 18, -60); }, 1.1, rgba(mix(side, .35), .6));   // luz de contorno
    // osteodermas no dorso
    for (let i = 0; i < 12; i++) { const x = -48 + i * 6, y = [-42, -45, -48, -51, -53, -53.5, -54, -54, -53.5, -53, -55, -60][i] + (i < 3 ? sway * .7 : 0), h = (asc ? 9 : n >= 4 ? 5 : n >= 2 ? 3 : 1.8) * (.7 + Math.sin(i / 11 * Math.PI) * .6);
      K.fill(() => { g.moveTo(x - 3, y + 1.6); g.quadraticCurveTo(x - 2, y - h * .6, x - 3.4, y - h); g.quadraticCurveTo(x + 1, y - h * .5, x + 3, y + 1.2); }, K.lg(x, y, x - 3, y - h, [mix(back, .05), asc ? '#7a4030' : mix(belly, -.1)])); }
    if (asc) for (const c of [[[-44, -42], [-34, -46], [-30, -40], [-20, -44]], [[-18, -50], [-8, -42], [-12, -34], [-2, -28]], [[2, -50], [10, -42], [6, -34], [16, -28]], [[20, -58], [26, -50], [23, -44]]]) { const f = () => c.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); K.line(f, 3.4, 'rgba(255,60,0,.28)'); K.line(f, 1.1, '#ff7a1a'); K.line(f, .4, '#ffd27a'); }
    leg(-14, walk, false);
    // bracinhos de dois dedos
    for (const [dx, far] of [[5, true], [0, false]]) {
      K.fill(() => { g.moveTo(20 + dx, -40); g.quadraticCurveTo(28 + dx, -38, 31 + dx, -31); g.lineTo(36 + dx, -28.5); g.lineTo(34 + dx, -26.5); g.lineTo(28 + dx, -28.5); g.quadraticCurveTo(24 + dx, -32, 18 + dx, -33); }, K.lg(20 + dx, -40, 32 + dx, -28, far ? [mix(back, -.3), mix(back, -.3)] : [side, back]));
      K.tooth(35 + dx, -28.4, 3, 2.4, 1, '#2a2018'); K.tooth(33 + dx, -26.8, 2.4, 2.8, .9, '#2a2018');
    }
    // cabeça
    g.save(); g.translate(31 + bite * 8, -62 + br * .6 - (p.roar ? 4 : 0)); g.rotate((p.roar ? -.2 : 0) + bite * .14);
    const jaw = () => { g.moveTo(-5, 3); g.bezierCurveTo(4, 7, 16, 6, 31, 6); g.bezierCurveTo(32, 9, 28, 12, 20, 12.5); g.bezierCurveTo(10, 14, -2, 15, -8, 8); };
    const open = gape * .56;
    if (open > .06) K.fill(() => { g.moveTo(-5, 2); g.lineTo(33, 2); g.lineTo(31 * Math.cos(open) - 2, 31 * Math.sin(open) + 5); }, K.lg(0, 2, 12, 20, ['#1c0306', '#6a121a', '#9c3038']));
    g.save(); g.rotate(open);
    if (open > .15) K.fill(() => { g.moveTo(0, 7); g.quadraticCurveTo(14, 1, 25, 6); g.quadraticCurveTo(14, 9, 0, 9); }, K.lg(0, 2, 0, 9, ['#c05560', '#7a1e2a']));
    K.mass(jaw, K.lg(0, 4, 0, 15, [side, back]), () => { K.soft(2, 8, 9, 6, '#000000', .35); K.scales(-8, 3, 32, 14, 80, '#000000', '#ffffff', .8, 5); });
    for (let i = 0; i < 9; i++) K.tooth(6 + i * 2.9, 6.2, .4, -(2.6 + (i * 5 % 4)) , 1.05);
    K.line(() => { g.moveTo(2, 6.4); g.quadraticCurveTo(16, 7, 30, 6.2); }, 1.3, '#7a2a30');
    g.restore();
    const skull = () => { g.moveTo(-9, -2); g.bezierCurveTo(-10, -12, -3, -16, 5, -14); g.bezierCurveTo(9, -17, 13, -15, 15, -12); g.bezierCurveTo(22, -11, 28, -11, 33, -8); g.bezierCurveTo(37, -6, 37.5, -1, 35, 2); g.bezierCurveTo(28, 3.5, 18, 2.4, 8, 4); g.bezierCurveTo(2, 7, -8, 6, -9, -2); };
    K.mass(skull, K.lg(0, -16, 0, 6, [back, side, mix(side, -.1), belly]), () => {
      K.soft(6, 0, 10, 7, '#000000', .28); K.soft(22, -8, 16, 4, '#ffffff', .18); K.soft(0, -2, 8, 8, '#ffffff', .1);
      K.scales(-10, -16, 38, 5, 150, '#000000', '#ffffff', .85, 9);
      K.line(() => { g.moveTo(11, -8); g.quadraticCurveTo(22, -5.5, 30, -6.5); }, .8, rgba('#000000', .35));
      K.line(() => { g.moveTo(-3, -9); g.quadraticCurveTo(-6, -1, 0, 4); }, 1, rgba('#000000', .3));
    });
    for (let i = 0; i < 11; i++) { const x = 7 + i * 2.6; K.tooth(x, 2.6 + (x > 30 ? -1 : 0), -.3, 2.8 + ((i * 7) % 5) * .8, 1.05); }
    K.line(() => { g.moveTo(4, 3.6); g.bezierCurveTo(14, 2, 26, 3, 35, 1.2); }, 1.2, rgba('#3a0c10', .8));
    K.oval(31, -6, 1.9, 1.1, '#0a0605', -.3);
    K.fill(() => { g.moveTo(0, -10.5); g.bezierCurveTo(3, -15.5, 11, -15, 15, -9.5); g.bezierCurveTo(10, -11.5, 4, -11.5, 0, -10.5); }, K.lg(0, -15, 0, -9, [mix(side, .2), back]));   // arcada do olho
    K.eye(7.4, -8, 2.3, iris, asc || n >= 5);
    if (n >= 3 || asc) for (const [x, y, h] of [[3, -14.5, 5], [12, -13, 3.6]]) K.fill(() => { g.moveTo(x - 3, y + 1.6); g.quadraticCurveTo(x - 2, y - h * .8, x - 4.6, y - h * (asc ? 2 : 1)); g.quadraticCurveTo(x + 2, y - h * .5, x + 3, y + 1); }, K.lg(x, y, x - 4, y - h * 2, [back, '#b7a68a']));
    if (asc) for (const [x, y, lx, ly] of [[-6, -11, -22, -24], [-2, -14, -10, -34], [6, -15, 5, -31]]) K.fill(() => { g.moveTo(x - 3, y); g.quadraticCurveTo((x + lx) / 2 - 5, (y + ly) / 2, lx, ly); g.quadraticCurveTo((x + lx) / 2 + 2, (y + ly) / 2 + 2, x + 4, y - 1); }, K.lg(x, y, lx, ly, ['#140c0a', '#5a463a', '#d8c8a8']));
    // cicatriz
    if (n >= 4 || asc) K.line(() => { g.moveTo(10, -13); g.lineTo(6, -3); g.lineTo(3, 1); }, .9, rgba('#c98a80', .8));
    g.restore();
    g.restore();
  }

  /* ==================== ÁGUA ==================== */
  // [dorso, flanco, ventre, olho]
  const SEA = [['#3a3f36', '#6f7550', '#b4522a', '#d8b020'], ['#33454a', '#8aa0a2', '#dfe6e2', '#c9b030'], ['#3d4a55', '#6d7d89', '#dfe3e2', '#14100c'], ['#07090d', '#141a22', '#e8ecec', '#5a1810'], ['#27333c', '#4f616d', '#d6dcda', '#0c0a0a']];
  /* corpo de peixe predador. L = comprimento, H = altura; o focinho fica em +L/2 */
  function fish(g, K, f) {
    const { L, H, back, side, belly, iris, sw, open } = f, X = v => L * v, Y = v => H * v;
    const fin = (pts, a, b) => K.fill(() => { g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.quadraticCurveTo(pts[6], pts[7], pts[8], pts[9]); }, K.lg(pts[0], pts[1], pts[4], pts[5], [a, b]));
    fin([X(-.06), Y(.1), X(-.1), Y(.4), X(-.2), Y(.56), X(-.06), Y(.4), X(.06), Y(.2)], mix(back, -.35), mix(back, -.2));   // nadadeira do outro lado
    // cauda em meia-lua
    K.fill(() => { g.moveTo(X(-.4), Y(-.07)); g.quadraticCurveTo(X(-.52), Y(-.22), X(-.64), Y(-.72) + sw); g.quadraticCurveTo(X(-.52), Y(-.38) + sw * .5, X(-.5), Y(0) + sw * .3); g.quadraticCurveTo(X(-.52), Y(.22) + sw * .5, X(-.6), Y(.48) + sw); g.quadraticCurveTo(X(-.5), Y(.2), X(-.4), Y(.08)); }, K.lg(X(-.4), 0, X(-.64), 0, [side, back]));
    fin([X(.08), Y(-.34), X(0), Y(-.62), X(-.14), Y(-.84), X(-.08), Y(-.54), X(-.17), Y(-.3)], mix(back, .12), mix(back, -.1));   // dorsal
    fin([X(-.24), Y(-.24), X(-.28), Y(-.36), X(-.35), Y(-.4), X(-.31), Y(-.28), X(-.33), Y(-.18)], back, back);
    const body = () => { g.moveTo(X(.5), Y(-.03)); g.bezierCurveTo(X(.4), Y(-.24), X(.16), Y(-.46), X(-.1), Y(-.38)); g.bezierCurveTo(X(-.24), Y(-.3), X(-.34), Y(-.12), X(-.44), Y(-.08)); g.lineTo(X(-.44), Y(.08)); g.bezierCurveTo(X(-.28), Y(.18), X(-.12), Y(.4), X(.1), Y(.38)); g.bezierCurveTo(X(.24), Y(.36), X(.36), Y(.3), X(.44), Y(.17)); };
    K.mass(body, K.lg(0, Y(-.46), 0, Y(.4), [back, side, side]), () => {
      // ventre claro com borda irregular
      K.fill(() => { g.moveTo(X(.52), Y(.07)); g.bezierCurveTo(X(.34), Y(.11), X(.3), Y(0), X(.16), Y(.07)); g.bezierCurveTo(X(.04), Y(.13), X(-.04), Y(.06), X(-.16), Y(.09)); g.bezierCurveTo(X(-.3), Y(.1), X(-.36), Y(.04), X(-.46), Y(.04)); g.lineTo(X(-.4), Y(.7)); g.lineTo(X(.5), Y(.7)); }, K.lg(0, 0, 0, Y(.42), [belly, mix(belly, -.28)]));
      K.soft(X(.06), Y(-.27), L * .3, H * .1, '#ffffff', .26); K.soft(X(-.02), Y(.34), L * .34, H * .14, '#000000', .34); K.soft(X(-.34), 0, L * .14, H * .16, '#000000', .25);
      K.scales(X(-.44), Y(-.44), X(.46), Y(.2), f.skin || 260, '#000000', '#ffffff', .75, 21);
      if (f.stripes) for (let i = 0; i < 7; i++) { const x = X(.22 - i * .085); K.fill(() => { g.moveTo(x, Y(-.5)); g.lineTo(x + L * .035, Y(-.5)); g.lineTo(x - L * .01, Y(.08)); }, rgba('#000000', .28)); }
      if (f.scars) for (const [x, y] of [[.26, -.2], [.06, -.14], [-.16, -.2]]) { K.line(() => { g.moveTo(X(x), Y(y)); g.lineTo(X(x - .07), Y(y + .16)); }, .8, 'rgba(225,200,195,.75)'); K.line(() => { g.moveTo(X(x + .025), Y(y)); g.lineTo(X(x - .04), Y(y + .14)); }, .5, 'rgba(225,200,195,.5)'); }
    });
    if (f.patch) { K.oval(X(.25), Y(-.14), L * .07, H * .075, 'rgba(236,240,240,.94)', -.35); K.soft(X(-.16), Y(-.18), L * .11, H * .1, '#c8ccd2', .5); }
    for (let i = 0; i < (f.gills === undefined ? 5 : f.gills); i++) K.line(() => { g.moveTo(X(.17 - i * .028), Y(-.12)); g.quadraticCurveTo(X(.145 - i * .028), Y(.03), X(.165 - i * .028), Y(.18)); }, Math.max(.5, L * .006), rgba('#000000', .5));
    // boca: gengiva, interior e duas fileiras de dentes
    const o = .05 + open * .3, hy = Y(.1);
    K.fill(() => { g.moveTo(X(.22), hy); g.quadraticCurveTo(X(.36), Y(.04), X(.485), Y(.01)); g.quadraticCurveTo(X(.43), hy + Y(o * .9), X(.34), hy + Y(o)); g.quadraticCurveTo(X(.27), hy + Y(o * .7), X(.22), hy); }, K.lg(X(.22), 0, X(.48), Y(.3), ['#180205', '#5c1018', '#8a2630']));
    const N = f.teeth || 10;
    for (let i = 0; i < N; i++) { const u = (i + .5) / N, x = X(.235 + u * .235), yt = hy + (Y(.012) - hy) * u * u - Y(.004), th = H * .075 * (.6 + ((i * 7) % 5) / 7) * (f.fang || 1); K.tooth(x, yt, -th * .1, th, th * .32);
      const uy = hy + Y(o) * Math.sin(Math.min(1, u * 1.35) * Math.PI * .72); if (u < .86) K.tooth(x, uy, th * .08, -th * .8, th * .3); }
    K.mass(() => { g.moveTo(X(.22), hy); g.quadraticCurveTo(X(.3), hy + Y(o * .9), X(.36), hy + Y(o)); g.quadraticCurveTo(X(.43), hy + Y(o * .9), X(.46), hy + Y(o * .42)); g.quadraticCurveTo(X(.4), hy + Y(o + .2), X(.24), hy + Y(.2)); g.quadraticCurveTo(X(.19), hy + Y(.1), X(.22), hy); }, K.lg(0, hy, 0, hy + Y(o + .2), [belly, mix(belly, -.36)]));
    K.line(() => { g.moveTo(X(.49), Y(0)); g.quadraticCurveTo(X(.34), Y(.03), X(.21), hy); }, Math.max(.6, L * .007), rgba('#2a0a0e', .75));
    K.line(() => { g.moveTo(X(.46), Y(-.075)); g.lineTo(X(.435), Y(-.06)); }, Math.max(.6, L * .008), '#090606');   // narina
    K.line(() => { g.moveTo(X(.44), Y(-.16)); g.bezierCurveTo(X(.32), Y(-.32), X(.14), Y(-.43), X(-.1), Y(-.375)); }, .9, rgba(mix(side, .4), .55));
    K.eye(X(.33), Y(-.13), Math.max(1.4, H * (f.eyeR || .055)), iris, f.glow);
    // nadadeira peitoral em primeiro plano
    fin([X(.1), Y(.14), X(.02), Y(.5), X(-.14), Y(.7), X(-.03), Y(.42), X(-.03), Y(.17)], mix(side, .06), mix(back, -.15));
    K.line(() => { g.moveTo(X(.09), Y(.17)); g.quadraticCurveTo(X(.0), Y(.46), X(-.12), Y(.67)); }, .6, rgba('#ffffff', .22));
  }
  function foam(K, u, rx, col, n) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = rx * (.35 + (i % 5) / 7), x = Math.cos(a) * r, y = Math.sin(a) * r * .22 + Math.sin(u + i) * 1.4; K.oval(x, y, 1 + (i % 4) * .7, .6 + (i % 3) * .4, i % 3 ? 'rgba(235,245,250,.75)' : col); } }
  function water(g, p) {
    const K = kit(g), n = p.n, asc = p.asc, u = p.u, bite = p.bite;
    const pool = (rx, c) => { K.soft(0, 2, rx, rx * .3, c || '#06222c', .85); for (let i = 0; i < 3; i++) { const k = ((u / TAU) + i / 3) % 1; K.line(() => g.ellipse(0, 2, rx * (.45 + k * .55), rx * (.13 + k * .17), 0, 0, TAU), .9, 'rgba(190,225,235,' + (.35 * (1 - k)).toFixed(2) + ')'); } };
    if (asc) {
      pool(82, '#1a0208');
      for (const [bx, dir, ph] of [[-56, -1, 0], [58, 1, 2], [-26, -1, 4]]) { const f = () => { g.moveTo(bx, 3); g.bezierCurveTo(bx + dir * 16, -14, bx + dir * (2 + Math.sin(u + ph) * 12), -30, bx + dir * (18 + Math.sin(u + ph) * 7), -46); }; K.line(f, 7.5, '#12060c'); K.line(f, 4.4, '#33141e'); K.line(f, 1, 'rgba(190,60,70,.55)'); }
      g.save(); g.translate(bite * 12, -34 - Math.sin(u) * 2.6 - bite * 18); g.rotate(-.12 - bite * .2);
      fish(g, K, { L: 148, H: 66, back: '#050407', side: '#1b141c', belly: '#6d625e', iris: '#ff2a1a', glow: true, sw: Math.sin(u) * 6, open: Math.max(bite, .55), teeth: 15, fang: 1.35, eyeR: .045, scars: true, skin: 620 });
      for (let i = 0; i < 6; i++) { K.line(() => { g.moveTo(9 - i * 8.4, -12); g.quadraticCurveTo(14 - i * 8.4, 0, 7 - i * 8.6, 12); }, 2.4, 'rgba(200,188,165,.85)'); }   // costelas expostas
      for (let i = 0; i < 8; i++) { const x = -48 + i * 11, y = -24 - Math.sin((i + 1) / 9 * Math.PI) * 5, h = 8 + Math.sin((i + 1) / 9 * Math.PI) * 15; K.fill(() => { g.moveTo(x - 4, y + 3); g.quadraticCurveTo(x - 4, y - h * .5, x - 9, y - h); g.quadraticCurveTo(x + 1, y - h * .45, x + 5, y + 2); }, K.lg(x, y, x - 9, y - h, ['#120a10', '#4a2a34', '#c8b49a'])); }
      for (const [x, y, r] of [[38, -13, 1.7], [56, -6, 1.3]]) K.eye(x, y, r, '#ff2a1a', true);
      g.restore(); foam(K, u, 74, 'rgba(200,60,70,.7)', 30); return;
    }
    const [back, side, belly, iris] = SEA[n - 1];
    pool([30, 40, 50, 58, 68][n - 1]);
    const lift = -Math.sin(u) * 2 - bite * 14, tilt = -.06 - bite * .24, sw = Math.sin(u + p.w) * 3;
    if (n === 1) {   // cardume de piranhas
      for (const [x, y, sc, ph] of [[-17, -8, .72, 2], [10, -4, .82, 4], [2, -20, 1, 0]]) { g.save(); g.translate(x + bite * 9, y + Math.sin(u + ph) * 2 - bite * 10); g.rotate(tilt); g.scale(sc, sc); fish(g, K, { L: 30, H: 24, back, side, belly, iris, sw: Math.sin(u + ph) * 2, open: Math.max(bite, .25), teeth: 6, fang: 2, eyeR: .085, gills: 2, skin: 90 }); g.restore(); }
      foam(K, u, 28, 'rgba(160,220,230,.6)', 12); return;
    }
    g.save(); g.translate(bite * 10, [0, -16, -20, -24, -28][n - 1] + lift); g.rotate(tilt);
    if (n === 2) fish(g, K, { L: 82, H: 22, back, side, belly, iris, sw, open: Math.max(bite, .2), teeth: 12, fang: 2, eyeR: .1, stripes: true, gills: 2 });
    else if (n === 3) fish(g, K, { L: 82, H: 34, back, side, belly, iris, sw, open: Math.max(bite, .22), teeth: 10 });
    else if (n === 4) fish(g, K, { L: 96, H: 44, back, side, belly, iris, sw, open: Math.max(bite, .3), teeth: 11, patch: true, gills: 0, eyeR: .045 });
    else fish(g, K, { L: 116, H: 52, back, side, belly, iris, sw, open: Math.max(bite, .45), teeth: 14, fang: 1.15, scars: true, eyeR: .045, skin: 460 });
    g.restore();
    foam(K, u, [28, 36, 44, 52, 62][n - 1], 'rgba(160,220,230,.6)', 10 + n * 3);
  }

  /* ==================== AR ==================== */
  // [escuro, médio, claro, cabeça, bico, olho]
  const AVES = [
    ['#23272f', '#55606f', '#c9c2b2', '#2b2f38', '#d8a828', '#3a2206'], ['#3a2a1a', '#7a5a38', '#d9c6a2', '#b8986c', '#3a3026', '#e0a010'],
    ['#1e130a', '#4e331c', '#8a6636', '#b88a48', '#b9932c', '#c07c10'], ['#0a0a0d', '#222228', '#55505a', '#a8665c', '#b8ab90', '#6a1a10'],
    ['#4a0d04', '#a62c0a', '#ec8a18', '#c4420c', '#e0b030', '#ffcf20']
  ];
  /* pena: folha afilada com raque */
  function feather(g, K, x, y, ang, len, w, a, b) {
    g.save(); g.translate(x, y); g.rotate(ang);
    K.fill(() => { g.moveTo(0, -w * .5); g.bezierCurveTo(len * .4, -w, len * .85, -w * .6, len, w * .1); g.bezierCurveTo(len * .82, w * .75, len * .35, w * .8, 0, w * .5); }, K.lg(0, -w, 0, w, [a, b]));
    K.line(() => { g.moveTo(0, 0); g.quadraticCurveTo(len * .5, -w * .12, len * .92, w * .05); }, .45, 'rgba(255,245,225,.3)');
    g.restore();
  }
  /* asa aberta para trás e para cima; flap em -1..1 */
  function wing(g, K, span, flap, c, far, torn) {
    const [dark, mid, light] = c.map(v => far ? mix(v, -.42) : v);
    const el = [-span * .3, -span * .22 - flap * span * .2], wr = [-span * .62, -span * .26 - flap * span * .42], tip = [-span, -span * .18 - flap * span * .62];
    const on = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (let i = 0; i < 9; i++) { const q = on(wr, tip, i / 9), a = 2.95 - i * .085 - flap * .22 + (i % 2) * .03; if (torn && i % 4 === 2) continue; feather(g, K, q[0], q[1], a, span * (.42 + .1 * Math.sin(i / 9 * Math.PI)), span * .055, mid, dark); }   // primárias
    for (let i = 0; i < 11; i++) { const q = i < 6 ? on([0, -2], el, i / 6) : on(el, wr, (i - 6) / 5); feather(g, K, q[0], q[1], 1.9 + i * .07 - flap * .2, span * (.28 + (i % 3) * .015), span * .06, dark, mix(mid, -.15)); }   // secundárias
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) { const k = i / 10, q = k < .34 ? on([0, -2], el, k * 3) : k < .67 ? on(el, wr, (k - .34) * 3) : on(wr, tip, (k - .67) * 2.2); feather(g, K, q[0], q[1] + row * 2, 2.15 + k * .6 - flap * .2, span * (row ? .11 : .17), span * .05, row ? light : mid, row ? mid : mix(mid, -.25)); }   // coberteiras
    const bone = () => { g.moveTo(2, -1); g.quadraticCurveTo(el[0], el[1] - span * .08, wr[0], wr[1]); g.quadraticCurveTo((wr[0] + tip[0]) / 2, (wr[1] + tip[1]) / 2 - span * .03, tip[0], tip[1]); };
    K.line(bone, span * .085, K.lg(0, 0, wr[0], wr[1], [mid, dark])); K.line(bone, span * .03, rgba(light, .55));
    return { wr, tip };
  }
  function talons(g, K, x, y, len, bite, col, claw) {
    const gx = x + bite * 12 + 2, gy = y + len + bite * 6;
    K.line(() => { g.moveTo(x, y); g.quadraticCurveTo(x - 3, y + len * .5, gx, gy); }, 3.2, K.lg(x, y, gx, gy, [mix(col, -.3), col]));
    for (let i = 0; i < 4; i++) K.line(() => { g.moveTo(x - 2 + i * .1, y + (gy - y) * (.4 + i * .14)); g.lineTo(x + 1.6 + i * .6, y + (gy - y) * (.4 + i * .14)); }, .5, 'rgba(0,0,0,.4)');
    for (const [dx, dy] of [[-6, 3], [3, 5], [8, 2.5]]) { K.line(() => { g.moveTo(gx, gy); g.quadraticCurveTo(gx + dx * .7, gy - 1, gx + dx, gy + dy); }, 2.1, col); K.tooth(gx + dx, gy + dy - .4, dx > 0 ? 1.4 : -1.4, 3.4, 1, claw || '#140e08'); }
  }
  function air(g, p) {
    const K = kit(g), n = p.n, asc = p.asc, u = p.u, bite = p.bite;
    const [dark, mid, light, headC, beak, iris] = asc ? ['#08050c', '#1b1124', '#4a3058', '#c9bfae', '#8a8070', '#c23cff'] : AVES[n - 1];
    const s = asc ? 1 : .62 + n * .075, flap = Math.sin(p.moving ? p.w : u) * .8 + .15, span = asc ? 104 : 60;
    shadow(K, 0, 30 * s * (asc ? 1.4 : 1), 8 * s, .38);
    g.save(); g.translate(bite * 16, -52 * s - (asc ? 22 : 0) - Math.sin(u) * 3 + bite * 26); g.scale(s, s);
    if (asc) for (let i = 0; i < 16; i++) { const k = (u / TAU + i / 16) % 1; K.soft(-20 - k * 60, 6 + Math.sin(i * 2.7 + u) * (6 + k * 16), 10 * (1 - k) + 2, 7 * (1 - k) + 2, i % 3 ? '#5a1c8a' : '#c878ff', (1 - k) * .55); }
    const C = [dark, mid, light];
    g.save(); g.translate(9, -4); g.scale(.86, .86); wing(g, K, span, flap * .85 + .12, C, true, asc); g.restore();
    // cauda em leque
    for (let i = 0; i < 7; i++) { const q = (i - 3) / 3; feather(g, K, -13, 4 + q * 2, Math.PI - .14 - q * .3, (n === 5 || asc ? 44 - Math.abs(q) * 6 : 24 - Math.abs(q) * 3), 4.6, n === 5 && !asc ? light : mid, dark); }
    const body = () => { g.moveTo(-18, 4); g.bezierCurveTo(-12, -11, 6, -15, 18, -13); g.bezierCurveTo(26, -12, 28, -2, 23, 5); g.bezierCurveTo(14, 15, -4, 15, -18, 4); };
    K.mass(body, K.lg(0, -15, 0, 14, [dark, mid, n === 3 && !asc ? mid : light]), () => {
      K.soft(4, -9, 16, 5, '#ffffff', .18); K.soft(-2, 12, 20, 7, '#000000', .4);
      const r = rand(13); for (let i = 0; i < 90; i++) { const x = -16 + r() * 42, y = -10 + r() * 24, w = 1.8 + r() * 1.6; K.line(() => { g.moveTo(x, y); g.quadraticCurveTo(x - w, y + w * .9, x - w * 2.2, y + w * .5); }, .7, r() < .5 ? rgba('#000000', .34) : rgba(light, .4)); }
      if (n === 1 && !asc) for (let i = 0; i < 8; i++) K.line(() => { g.moveTo(2 + i * 2.6, 1 + (i % 2)); g.lineTo(-1 + i * 2.6, 13); }, .8, 'rgba(20,20,24,.45)');
    });
    if (asc) { for (let i = 0; i < 5; i++) K.line(() => { g.moveTo(-1 + i * 4.4, -6 + i * .6); g.quadraticCurveTo(8 + i * 3.6, 3, 0 + i * 4, 11 - i); }, 1.9, 'rgba(206,194,172,.9)'); K.soft(8, 1, 7, 7, '#c23cff', .9); }
    // pescoço e cabeça
    const neck = n === 4 && !asc;
    g.save(); g.translate(24 + bite * 4, -12 + bite * 3);
    if (neck) { K.line(() => { g.moveTo(-9, 5); g.quadraticCurveTo(-2, -6, 4, -3); }, 6.4, K.lg(-9, 5, 4, -5, [mix(headC, -.4), headC])); for (let i = 0; i < 9; i++) feather(g, K, -8 + (i % 3), 2 + i, 2.6 - i * .14, 12, 2.8, '#ded8cc', '#8a847a'); }
    else K.fill(() => { g.moveTo(-12, -1); g.quadraticCurveTo(-3, -11, 6, -9); g.lineTo(8, 5); g.quadraticCurveTo(-4, 11, -11, 8); }, K.lg(-6, -11, 4, 10, [n === 3 && !asc ? light : mid, dark]));
    const owl = n === 2 && !asc;
    const hr = owl ? 11.5 : neck ? 6.6 : 8.6;
    K.mass(() => g.arc(5, -4, hr, 0, TAU), K.lg(-2, -4 - hr, 10, -4 + hr, [mix(headC, .22), headC, mix(headC, -.4)]), () => {
      const r = rand(29); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = r() * hr, x = 5 + Math.cos(a) * d, y = -4 + Math.sin(a) * d; K.line(() => { g.moveTo(x, y); g.lineTo(x - 2.4, y + 1); }, .55, r() < .5 ? rgba('#000000', .3) : rgba('#ffffff', .22)); }
      if (n === 1 && !asc) K.fill(() => { g.moveTo(8, -3); g.quadraticCurveTo(9, 6, 5, 7); g.quadraticCurveTo(4, 1, 8, -3); }, dark);
    });
    if (owl) {
      for (const [x, r] of [[3, 5.6], [11, 4.6]]) { K.oval(x, -4, r, r * 1.08, 'rgba(222,204,170,.85)'); K.soft(x, -4, r, r, '#4a3018', .45); K.eye(x + .6, -4.6, r * .46, iris, false); }
      for (const [x, d] of [[-2, -1], [10, 1]]) K.fill(() => { g.moveTo(x - 3, -13); g.quadraticCurveTo(x + d * 3, -19, x + d * 6, -22); g.quadraticCurveTo(x + d * 1, -15, x + 3, -13); }, K.lg(x, -13, x + d * 6, -22, [mid, dark]));
      K.fill(() => { g.moveTo(6, -3); g.quadraticCurveTo(10, -2, 8.6, 4 + bite * 2); g.quadraticCurveTo(6, 1, 6, -3); }, K.lg(6, -3, 9, 4, [beak, '#0c0a08']));
    } else {
      const bx = 5 + hr * .8, len = n >= 3 ? 12 : 9;
      K.fill(() => { g.moveTo(bx - 2, -7); g.bezierCurveTo(bx + len * .7, -8.4, bx + len * 1.05, -4, bx + len * .85, 3.4); g.bezierCurveTo(bx + len * .66, -1, bx + len * .4, -1.4, bx - 1, -.6); }, K.lg(bx, -8, bx + len, 3, [mix(beak, .2), beak, mix(beak, -.62)]));
      K.fill(() => { g.moveTo(bx - 1, -.4); g.lineTo(bx + len * .62, .2 + bite * 5); g.quadraticCurveTo(bx + len * .3, 3.6 + bite * 4, bx - 2, 2.4); }, K.lg(bx, 0, bx, 4, [mix(beak, -.2), mix(beak, -.55)]));
      K.line(() => { g.moveTo(bx - 1, -.5); g.quadraticCurveTo(bx + len * .4, -1, bx + len * .8, 2); }, .6, 'rgba(0,0,0,.55)');
      K.oval(bx + 2, -5.4, .9, .55, '#1a1008', .3);
      K.eye(bx - 4.6, -6, asc ? 2.3 : 1.9, iris, asc || n === 5);
      K.line(() => { g.moveTo(bx - 9, -9.4); g.quadraticCurveTo(bx - 4, -10.6, bx + .4, -7.6); }, 1.7, mix(headC, -.5));   // sobrancelha de caçador
    }
    if (asc || n === 5) for (let i = 0; i < 5; i++) { const q = i / 4; feather(g, K, 3 - q * 5, -10 + q * 3, -2.1 - q * .75 + Math.sin(u + i) * .06, 17 - i * 1.6, 2.6, asc ? '#c878ff' : '#ffd060', asc ? '#1c0a2a' : '#7a1a04'); }
    g.restore();
    wing(g, K, span, flap, C, false, asc);
    if (n === 5 && !asc) for (let i = 0; i < 12; i++) { const k = (u / TAU + i / 12) % 1; K.soft(-14 - k * 40, 6 + Math.sin(i * 3 + u) * 8, 5 * (1 - k) + 1, 5 * (1 - k) + 1, i % 2 ? '#ff7a10' : '#ffd040', (1 - k) * .7); }
    const claw = asc ? '#e8ddc4' : '#140e08', legC = asc ? '#8a8070' : n === 4 ? '#8a8478' : '#b98a22';
    talons(g, K, -3, 11, asc ? 16 : 13, bite, mix(legC, -.3), claw); talons(g, K, 7, 11, asc ? 18 : 15, bite, legC, claw);
    g.restore();
  }

  /* ==================== guarda de imagens e pintura ==================== */
  const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const MAX = TOUCH ? 90 : 200, cache = new Map();
  // caixa de cada bicho: largura, altura, origem x, origem y
  const BOXES = { land: [200, 124, 100, 104], landA: [234, 172, 112, 146], sea: [160, 108, 82, 82], seaA: [230, 150, 116, 116], air: [170, 150, 96, 126], airA: [270, 230, 140, 196] };
  function frame(beast, n, asc, ph, walk, moving, bite, roar, q) {
    const key = [beast, n, +asc, ph, walk, +moving, bite, +roar, q].join('|');
    let c = cache.get(key);
    if (c) { cache.delete(key); cache.set(key, c); return c; }
    const box = BOXES[(beast === 1 ? 'sea' : beast === 2 ? 'air' : 'land') + (asc ? 'A' : '')];
    c = document.createElement('canvas'); c.width = Math.round(box[0] * q); c.height = Math.round(box[1] * q); c.box = box;
    const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, box[2] * q, box[3] * q);
    const p = { n, asc, u: ph / 8 * TAU, w: walk / 8 * TAU, moving, bite: bite / 4, roar };
    (beast === 1 ? water : beast === 2 ? air : rex)(g, p);
    if (window.QZ_REAL) window.QZ_REAL.finish(c, { desat: .08, grain: .34, light: .8 });
    cache.set(key, c);
    if (cache.size > MAX) cache.delete(cache.keys().next().value);
    return c;
  }

  window.QZ_DINO_ART = {
    paint(g, o) {
      const beast = o.beast === 1 || o.beast === 2 ? o.beast : 0, asc = !!o.paragon, n = asc ? 5 : Math.max(1, Math.min(5, o.tier || 1)), t = o.t || 0;
      const m = g.getTransform ? g.getTransform() : { a: 2, b: 0 };
      const q = Math.max(1, Math.min(TOUCH ? 2 : 3.5, Math.ceil(Math.hypot(m.a, m.b) * 2) / 2));
      const moving = !!o.moving, ph = Math.floor(t * (asc ? 7 : 6)) & 7, walk = moving ? Math.floor((o.walk || 0) * .55 / TAU * 8) & 7 : 0;
      const bite = Math.round(Math.sin(Math.max(0, Math.min(1, o.bite || 0)) * Math.PI) * 4), roar = o.roar > 0;
      // andando ou mordendo, a respiração não conta: menos poses para pintar e guardar
      const c = frame(beast, n, asc, moving || bite ? 0 : ph, bite ? 0 : walk, moving, bite, roar, q), b = c.box;
      g.save();
      if (asc) {   // chão aceso e fumaça por trás, sempre em movimento
        const col = ['#ff4a10', '#c0102a', '#8a1cd0'][beast], gr = g.createRadialGradient(0, 0, 4, 0, 0, 66);
        gr.addColorStop(0, col + '88'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 1, 66, 19, 0, 0, TAU); g.fill();
        for (let i = 0; i < 9; i++) { const k = (t * .4 + i * .173) % 1; g.globalAlpha = (1 - k) * .34; g.fillStyle = '#0a0508'; g.beginPath(); g.arc(Math.sin(i * 2.6) * 38 + Math.sin(t + i) * 4, -8 - k * 52, 5 + k * 12, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
      }
      g.imageSmoothingEnabled = true;
      g.drawImage(c, -b[2], -b[3], b[0], b[1]);
      if (asc) for (let i = 0; i < 8; i++) { const k = (t * .7 + i * .131) % 1; g.globalAlpha = 1 - k; g.fillStyle = [['#ffb020', '#ff3a12'], ['#ff8a9a', '#c0102a'], ['#e0a0ff', '#8a1cd0']][beast][i & 1]; g.beginPath(); g.arc(-52 + i * 14 + Math.sin(t * 3 + i) * 4, -14 - k * 76, 1.5 * (1 - k) + .4, 0, TAU); g.fill(); }
      g.restore();
    }
  };
})();
