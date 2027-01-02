/* Ascensões: cada torre ganha um trono próprio e uma composição gigante exclusiva.
 * Coordenadas de tela: (0,0) é o centro da base, y negativo sobe. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#141b26', GOLD = '#ffd55a', GOLD2 = '#b9861d', DARK = '#242d45', HULL = '#48557a', STEEL = '#a9b6d4';

  /* ---------- formas ---------- */
  function poly(g, pts, fill, line, w) {
    g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath();
    if (line !== false) { g.lineWidth = w || 1.8; g.strokeStyle = line || OUT; g.lineJoin = 'round'; g.stroke(); }
    g.fillStyle = fill; g.fill();
  }
  function line(g, pts, col, w) {
    g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = col; g.stroke();
  }
  const beam = (g, pts, col, w) => { line(g, pts, OUT, w + 2.4); line(g, pts, col, w); };
  const light = (g, pts, col, w) => { line(g, pts, col + '45', w * 3.2); line(g, pts, col, w); line(g, pts, '#ffffff', w * .4); };
  function glow(g, x, y, r, col) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function orb(g, x, y, r, col, dark) {
    const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, col); gr.addColorStop(1, dark || DARK);
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = 1.8; g.strokeStyle = OUT; g.stroke(); g.fillStyle = gr; g.fill();
  }
  function ring(g, x, y, rx, ry, col, w, rot, a0, a1) {
    for (const [lw, c] of [[w + 2.2, OUT], [w, col], [w * .35, '#ffffffaa']]) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, a0 || 0, a1 === undefined ? TAU : a1); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); }
  }
  function shard(g, x, y, h, w, col, lean) {
    const tx = x + (lean || 0);
    poly(g, [[x - w, y], [x - w * .7, y - h * .65], [tx, y - h], [x + w * .7, y - h * .65], [x + w, y]], col);
    poly(g, [[x, y], [x, y - h * .7], [tx, y - h], [x + w * .7, y - h * .65], [x + w, y]], 'rgba(255,255,255,.35)', false);
  }
  const mirror = fn => { fn(-1); fn(1); };
  // asa de lâminas: penas em leque para cada lado
  function wings(g, y, n, len, col, edge) {
    mirror(s => {
      for (let i = n - 1; i >= 0; i--) {
        const a = -1.25 + i * (1.5 / n), L = len - i * len * .09, bx = s * 9, by = y + i * 3;
        const ex = bx + s * Math.cos(a) * L, ey = by + Math.sin(a) * L;
        poly(g, [[bx, by - 3], [ex, ey], [bx + s * Math.cos(a + .35) * L * .55, by + Math.sin(a + .35) * L * .55], [bx, by + 4]], i % 2 ? edge : col);
        light(g, [[bx + s * 3, by], [ex - s * 2, ey + 1]], col, .8);
      }
    });
  }
  function banner(g, x, y, col) {
    beam(g, [[x, y], [x, y - 22]], GOLD2, 1.4); orb(g, x, y - 23.5, 2, GOLD, GOLD2);
    poly(g, [[x, y - 21], [x + 10 * Math.sign(x || 1), y - 19], [x + 9 * Math.sign(x || 1), y - 8], [x + 5 * Math.sign(x || 1), y - 12], [x, y - 9]], col, OUT, 1.2);
    line(g, [[x + Math.sign(x || 1), y - 17], [x + 7 * Math.sign(x || 1), y - 15.5]], GOLD, 1.2);
  }

  /* ---------- trono comum a todas, com a cor da torre ---------- */
  function hexPad(g, y, rx, ry, h, top, side) {
    const pts = []; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; pts.push([Math.cos(a) * rx, y + Math.sin(a) * ry]); }
    const low = pts.map(p => [p[0], p[1] + h]);
    poly(g, [pts[3], pts[2], pts[1], pts[0], pts[7], low[7], low[0], low[1], low[2], low[3], low[4], pts[4]], side);
    poly(g, pts, top);
  }
  function dais(g, col) {
    g.fillStyle = 'rgba(4,6,14,.5)'; g.beginPath(); g.ellipse(4, 12, 34, 17, 0, 0, TAU); g.fill();
    glow(g, 0, 4, 44, col);
    hexPad(g, 5, 29, 16, 6, '#1a2134', '#0d111d');
    ring(g, 0, 5, 25, 13.4, GOLD, 1.5);
    hexPad(g, -1, 21, 11.6, 5, '#333f62', '#1c2540');
    ring(g, 0, -1, 15.5, 8.4, col, 1.6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; orb(g, Math.cos(a) * 25, 5 + Math.sin(a) * 13.4, 1.6, i % 2 ? col : GOLD, i % 2 ? DARK : GOLD2); }
  }
  function obelisk(g, x, y, h, col) {
    poly(g, [[x - 3.4, y], [x - 2.2, y - h], [x, y - h - 4], [x + 2.2, y - h], [x + 3.4, y]], '#2a3453');
    poly(g, [[x, y], [x, y - h - 4], [x + 2.2, y - h], [x + 3.4, y]], '#1a2138', false);
    light(g, [[x, y - 3], [x, y - h + 2]], col, .9); glow(g, x, y - h - 7, 6, col); orb(g, x, y - h - 7, 2.3, col);
    line(g, [[x - 3.4, y - 1], [x + 3.4, y - 1]], GOLD, 1.4);
  }

  /* ---------- composições: back(atrás do herói), front(na frente), live(animado) ---------- */
  const gatling = (g, x, y, s, col) => {
    poly(g, [[x - 7, y - 7], [x + 7, y - 7], [x + 8, y + 7], [x - 8, y + 7]], HULL);
    for (const dy of [-4.6, -1.5, 1.6, 4.7]) beam(g, [[x + s * 4, y + dy], [x + s * 21, y + dy - 1]], STEEL, 2);
    ring(g, x + s * 21, y - 1, 2.4, 7, col, 1.6); ring(g, x + s * 13, y - .5, 2.2, 6.6, GOLD, 1.2); light(g, [[x - 4, y - 7], [x + 4, y - 7]], col, 1.2);
  };
  const A = {
    gunner: { back(g, c) { beam(g, [[-22, -22], [0, -34], [22, -22]], HULL, 5); orb(g, 0, -44, 11, '#3a4a3a'); ring(g, 0, -44, 8, 8, c, 1.4); light(g, [[-6, -44], [6, -44]], c, 1); },
      front(g, c) { mirror(s => gatling(g, s * 20, -14, s, c)); for (let i = 0; i < 7; i++) orb(g, -12 + i * 4, 3 + Math.sin(i) * 1.5, 2, GOLD, GOLD2); } },
    sniper: { back(g, c) { ring(g, 0, -34, 27, 27, c, 2.4); ring(g, 0, -34, 20, 20, GOLD, .9); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; beam(g, [[Math.cos(a) * 21, -34 + Math.sin(a) * 21], [Math.cos(a) * 34, -34 + Math.sin(a) * 34]], GOLD, 1.8); } },
      front(g, c) { beam(g, [[-18, -6], [40, -30]], HULL, 7); beam(g, [[-2, -12], [52, -35]], STEEL, 3); for (const t of [.3, .5, .7]) ring(g, -2 + 54 * t, -12 - 23 * t, 3, 6, c, 1.5, -.4); orb(g, 4, -24, 5, c); light(g, [[-16, -8], [24, -25]], c, 1.4); beam(g, [[8, -14], [2, 4]], DARK, 2.4); beam(g, [[10, -15], [20, 2]], DARK, 2.4); glow(g, 52, -35, 9, c); },
      live(g, c, tm) { g.setLineDash([3, 5]); g.lineDashOffset = -tm * 14; line(g, [[52, -35], [68, -42]], c, 1); g.setLineDash([]); } },
    archer: { back(g, c) { for (let i = -4; i <= 4; i++) { const a = -TAU / 4 + i * .3, x = Math.cos(a) * 38, y = -18 + Math.sin(a) * 38; beam(g, [[Math.cos(a) * 12, -18 + Math.sin(a) * 12], [x, y]], '#6b5320', 1.6); poly(g, [[x + Math.cos(a) * 7, y + Math.sin(a) * 7], [x - Math.sin(a) * 3, y + Math.cos(a) * 3], [x + Math.sin(a) * 3, y - Math.cos(a) * 3]], i % 2 ? c : GOLD); } },
      front(g, c) { g.beginPath(); g.moveTo(14, -46); g.quadraticCurveTo(46, -14, 14, 14); for (const [w, col] of [[8, OUT], [5, GOLD], [1.8, c]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(); } light(g, [[14, -46], [2, -16], [14, 14]], c, .9); beam(g, [[-6, -16], [38, -16]], STEEL, 2); poly(g, [[46, -16], [36, -21], [36, -11]], c); glow(g, 44, -16, 10, c); mirror(s => shard(g, 14, s < 0 ? -44 : 20, 9, 3, GOLD)); } },
    shotgun: { back(g, c) { poly(g, [[-22, -38], [0, -52], [22, -38], [16, -18], [-16, -18]], '#2b1a1c'); light(g, [[-16, -36], [0, -46], [16, -36]], c, 1.4); mirror(s => { orb(g, s * 6, -38, 3.2, c); shard(g, s * 20, -36, 16, 4, GOLD, s * 8); }); },
      front(g, c) { mirror(s => { poly(g, [[s * 16, -30], [s * 33, -24], [s * 31, 4], [s * 23, 12], [s * 14, 5]], '#39415f'); poly(g, [[s * 19, -24], [s * 28, -20], [s * 27, 1], [s * 22, 6], [s * 18, 2]], '#5a2a30'); light(g, [[s * 23, -18], [s * 23, -1]], c, 1.6); }); for (const [x, y] of [[-8, -6], [8, -6], [-8, 3], [8, 3]]) { orb(g, x, y, 5, STEEL); orb(g, x, y, 2.6, c, '#200'); } } },
    boomerang: { back(g, c) { ring(g, 0, -28, 30, 30, '#1f3a44', 3); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - .5; g.save(); g.translate(Math.cos(a) * 26, -28 + Math.sin(a) * 26); g.rotate(a + 1.57); poly(g, [[-16, 3], [-9, -7], [0, -10], [9, -7], [16, 3], [6, -2], [0, -3], [-6, -2]], c); light(g, [[-10, -4], [0, -7], [10, -4]], GOLD, 1); g.restore(); } },
      front(g, c) { mirror(s => { beam(g, [[s * 8, -8], [s * 26, 0]], HULL, 4); g.save(); g.translate(s * 30, -3); g.scale(s, 1); poly(g, [[-3, -14], [9, -6], [10, 5], [-3, 13], [3, 3], [3, -5]], STEEL); light(g, [[1, -9], [7, -1], [1, 8]], c, 1); g.restore(); }); },
      live(g, c, tm) { for (let i = 0; i < 3; i++) { const a = tm * 2.6 + i * TAU / 3; orb(g, Math.cos(a) * 36, -20 + Math.sin(a) * 14, 3, c); glow(g, Math.cos(a - .3) * 36, -20 + Math.sin(a - .3) * 14, 5, c); } } },
    flame: { back(g, c) { wings(g, -26, 5, 40, '#ff8a1e', '#d6361a'); shard(g, 0, -30, 24, 6, GOLD); shard(g, 0, -32, 16, 3.5, '#ff5a1a'); },
      front(g, c) { mirror(s => { orb(g, s * 22, -8, 9, '#c0461c'); line(g, [[s * 15, -9], [s * 29, -9]], GOLD, 2); beam(g, [[s * 22, -4], [s * 33, 2]], STEEL, 4); glow(g, s * 37, 4, 10, '#ffb02a'); }); },
      live(g, c, tm) { mirror(s => { for (let i = 0; i < 3; i++) { const t = (tm * 1.6 + i / 3) % 1; glow(g, s * (36 + t * 9), 4 - t * 16, 7 * (1 - t) + 2, i % 2 ? '#ffe066' : '#ff6a14'); } }); } },
    mortar: { back(g, c) { for (const [x, top] of [[-17, -46], [0, -60], [17, -46]]) { beam(g, [[x * .6, -10], [x, top]], HULL, 11); for (const t of [.45, .75]) ring(g, x * (.6 + .4 * t), -10 + (top + 10) * t, 8, 3, GOLD, 1.6); orb(g, x, top, 6.5, DARK, '#05070d'); glow(g, x, top - 2, 9, c); } },
      front(g, c) { mirror(s => { for (let i = 0; i < 3; i++) { poly(g, [[s * (20 + i * 5) - 2, 6], [s * (20 + i * 5) - 2, -4], [s * (20 + i * 5), -8], [s * (20 + i * 5) + 2, -4], [s * (20 + i * 5) + 2, 6]], GOLD); line(g, [[s * (20 + i * 5) - 2, -1], [s * (20 + i * 5) + 2, -1]], '#c22', 1.6); } }); },
      live(g, c, tm) { for (let i = 0; i < 3; i++) { const t = (tm * .8 + i * .33) % 1, x = [-17, 0, 17][i]; g.globalAlpha = 1 - t; orb(g, x, [-46, -60, -46][i] - t * 14, 2 + t * 3, '#c9c2b8', '#6b645c'); g.globalAlpha = 1; } } },
    tesla: { noHero: 1, back(g, c) { poly(g, [[-11, 0], [-5, -46], [5, -46], [11, 0]], '#2a3453'); light(g, [[0, -4], [0, -44]], c, 2); for (const [y, r] of [[-12, 19], [-28, 15], [-43, 11]]) { ring(g, 0, y, r, r * .36, GOLD, 3.4); } orb(g, 0, -57, 11, c, '#123a66'); mirror(s => { beam(g, [[s * 22, 4], [s * 30, -30]], HULL, 3.4); ring(g, s * 27, -18, 5, 2, GOLD, 1.6); orb(g, s * 30, -33, 5.4, c, '#123a66'); }); },
      live(g, c, tm) { mirror(s => { const pts = [[0, -57]]; for (let i = 1; i < 5; i++) pts.push([s * 30 * i / 5 + Math.sin(tm * 31 + i * 7 * s) * 4, -57 + 24 * i / 5 + Math.cos(tm * 27 + i * 5) * 5]); pts.push([s * 30, -33]); light(g, pts, c, 1.1); }); glow(g, 0, -57, 17 + Math.sin(tm * 9) * 3, c); } },
    ice: { noHero: 1, back(g, c) { for (const [x, h, w, l] of [[-23, 30, 6, -8], [23, 30, 6, 8], [-13, 48, 7, -5], [13, 48, 7, 5], [0, 66, 10, 0]]) shard(g, x, 1, h, w, x ? '#7fd4ff' : c, l); orb(g, 0, -30, 7, '#dff6ff', '#2b6a9a'); ring(g, 0, -30, 13, 5, GOLD, 1.6); },
      front(g, c) { for (const [x, h, w, l] of [[-20, 15, 4, -3], [-9, 10, 3, 0], [10, 12, 3.4, 2], [21, 16, 4, 3]]) shard(g, x, 9, h, w, '#c9efff', l); },
      live(g, c, tm) { for (let i = 0; i < 5; i++) { const a = tm * 1.1 + i * TAU / 5, x = Math.cos(a) * 32, y = -34 + Math.sin(a) * 13; for (let k = 0; k < 3; k++) { const b = k * TAU / 6 + tm; line(g, [[x - Math.cos(b) * 3.4, y - Math.sin(b) * 3.4], [x + Math.cos(b) * 3.4, y + Math.sin(b) * 3.4]], '#ffffff', 1); } } } },
    poison: { back(g, c) { for (const [x, y, bx] of [[-30, -34, -16], [2, -55, -12], [30, -36, 18]]) { g.beginPath(); g.moveTo(x * .3, -6); g.quadraticCurveTo(bx, y * .55, x, y); for (const [w, col] of [[10, OUT], [7.4, '#3f6b28'], [2, c]]) { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); } const s = x < 0 ? -1 : 1; poly(g, [[x - 6, y - 4], [x + s * 3, y - 9], [x + s * 12, y - 2], [x + s * 5, y], [x + s * 11, y + 5], [x, y + 6], [x - 6, y + 2]], '#52842f'); orb(g, x + s * 1, y - 3, 2.4, '#ffe14a', '#a33'); glow(g, x + s * 11, y + 1, 7, c); } },
      front(g, c) { mirror(s => { orb(g, s * 22, 0, 8, c, '#1d3a10'); line(g, [[s * 15, -1], [s * 29, -1]], GOLD, 1.8); }); },
      live(g, c, tm) { for (let i = 0; i < 6; i++) { const t = (tm * .7 + i / 6) % 1; g.globalAlpha = 1 - t; orb(g, -28 + i * 11 + Math.sin(tm * 2 + i) * 3, 4 - t * 26, 1.4 + t * 2, c, '#1d3a10'); g.globalAlpha = 1; } } },
    acid: { back(g, c) { mirror(s => { beam(g, [[s * 12, 0], [s * 30, -24], [s * 20, -50]], HULL, 5); poly(g, [[s * 20, -55], [s * 9, -52], [s * 19, -46]], GOLD); }); orb(g, 0, -36, 19, c, '#2a4a08'); ring(g, 0, -36, 20, 6, GOLD, 2.2); ring(g, 0, -36, 7, 20, GOLD, 1.4); poly(g, [[-7, -57], [7, -57], [4, -51], [-4, -51]], HULL); },
      front(g, c) { mirror(s => { beam(g, [[s * 8, -24], [s * 26, -4], [s * 34, -2]], STEEL, 4); orb(g, s * 35, -2, 4, c, '#2a4a08'); }); },
      live(g, c, tm) { for (let i = 0; i < 4; i++) { const t = (tm + i / 4) % 1; orb(g, Math.sin(i * 2.4) * 10, -26 - t * 22, 2.2 * (1 - t) + .8, '#f8ffb0', c); } mirror(s => { const t = (tm * 1.3) % 1; orb(g, s * 35, 1 + t * 9, 2, c, '#2a4a08'); }); } },
    antitank: { back(g, c) { poly(g, [[-26, -20], [-18, -40], [18, -40], [26, -20]], '#333f62'); light(g, [[-16, -36], [16, -36]], c, 2); mirror(s => { for (let i = 0; i < 3; i++) shard(g, s * (10 + i * 6), -38, 12 - i * 2, 2.4, GOLD, s * 3); }); },
      front(g, c) { mirror(s => { poly(g, [[s * 19, -6], [s * 34, -6], [s * 36, 10], [s * 30, 16], [s * 17, 12]], '#1a2134'); for (let i = 0; i < 3; i++) orb(g, s * (22 + i * 5), 9 - i * .6, 2.8, STEEL); line(g, [[s * 19, -5], [s * 33, -5]], GOLD, 2); }); for (const y of [-27, -15]) { beam(g, [[-16, y + 8], [34, y - 5]], HULL, 10); beam(g, [[6, y + 2], [42, y - 7]], STEEL, 5); poly(g, [[39, y - 13], [50, y - 15], [52, y - 3], [41, y - 1]], GOLD2); glow(g, 53, y - 10, 7, c); } orb(g, -12, -14, 8, c, '#4a2008'); } },
    engineer: { back(g, c) { g.save(); g.translate(0, -34); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); poly(g, [[-5, -30], [-3, -37], [3, -37], [5, -30]], GOLD2); } g.restore(); ring(g, 0, -34, 29, 29, GOLD, 5); ring(g, 0, -34, 20, 20, HULL, 3); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; beam(g, [[0, -34], [Math.cos(a) * 20, -34 + Math.sin(a) * 20]], HULL, 2.6); } },
      front(g, c) { mirror(s => { for (const [ex, ey, hx, hy] of [[36, -30, 40, -12], [32, -4, 30, 10]]) { beam(g, [[s * 8, -14], [s * ex, ey], [s * hx, hy]], '#d8962a', 4.4); orb(g, s * ex, ey, 3.4, STEEL); beam(g, [[s * hx, hy], [s * (hx + 6), hy + 3]], STEEL, 1.8); beam(g, [[s * hx, hy], [s * (hx + 1), hy + 7]], STEEL, 1.8); glow(g, s * (hx + 4), hy + 4, 5, c); } }); },
      live(g, c, tm) { for (let i = 0; i < 5; i++) { const a = i * 2.1 + Math.floor(tm * 9) * 1.7; line(g, [[-40, -9], [-40 + Math.cos(a) * 7, -9 + Math.sin(a) * 7]], '#fff2a8', 1); } } },
    radar: { back(g, c) { beam(g, [[0, -4], [0, -40]], HULL, 7); g.save(); g.translate(0, -44); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 32, 17, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); g.fillStyle = '#c9d6ee'; g.fill(); ring(g, 0, 0, 32, 17, GOLD, 2); ring(g, 0, 0, 20, 10.5, c, 1.2); ring(g, 0, 0, 9, 4.8, c, 1); g.restore(); beam(g, [[0, -44], [10, -62]], STEEL, 1.6); orb(g, 10, -63, 3.6, c); },
      front(g, c) { mirror(s => { beam(g, [[s * 12, 0], [s * 28, -14]], HULL, 3); g.save(); g.translate(s * 31, -19); g.rotate(s * .5); poly(g, [[-9, -5], [9, -5], [9, 5], [-9, 5]], '#1d3f7a'); for (const x of [-4.5, 0, 4.5]) line(g, [[x, -4], [x, 4]], c, .8); g.restore(); }); },
      live(g, c, tm) { for (let i = 0; i < 3; i++) { const t = (tm * .6 + i / 3) % 1; g.globalAlpha = (1 - t) * .8; g.beginPath(); g.arc(10, -63, 5 + t * 24, -2.4, .4); g.lineWidth = 1.4; g.strokeStyle = c; g.stroke(); g.globalAlpha = 1; } } },
    drone: { back(g, c) { glow(g, 0, -28, 26, c); },
      front() {},
      live(g, c, tm) { const y = -46 + Math.sin(tm * 2.4) * 3; line(g, [[0, y + 8], [0, -20]], c + '55', 12); ring(g, 0, y + 3, 34, 11, HULL, 6); poly(g, [[-22, y], [-10, y - 10], [10, y - 10], [22, y], [10, y + 8], [-10, y + 8]], '#333f62'); orb(g, 0, y - 8, 7.5, c, '#0c3a4a'); light(g, [[-18, y + 1], [18, y + 1]], c, 1.4); for (let i = 0; i < 4; i++) { const a = tm * 1.7 + i * TAU / 4, x = Math.cos(a) * 38, yy = y + 6 + Math.sin(a) * 15; poly(g, [[x - 6, yy], [x, yy - 4], [x + 6, yy], [x, yy + 4]], HULL); orb(g, x, yy, 2, c); line(g, [[x - 9, yy - 4], [x - 3, yy - 4]], '#eef8ff', 1); line(g, [[x + 3, yy - 4], [x + 9, yy - 4]], '#eef8ff', 1); } } },
    demolition: { back(g, c) { mirror(s => { poly(g, [[s * 12, -10], [s * 35, -22], [s * 37, -46], [s * 14, -36]], '#6b2430'); line(g, [[s * 14, -33], [s * 35, -43]], GOLD, 2); for (let i = 0; i < 4; i++) { const x = s * (16 + i * 6), y = -36 - i * 3; poly(g, [[x - 2.6, y], [x - 2.6, y - 10], [x, y - 17], [x + 2.6, y - 10], [x + 2.6, y]], '#e3ebfc'); poly(g, [[x - 2.6, y - 10], [x, y - 17], [x + 2.6, y - 10]], c); } }); poly(g, [[-8, -24], [-8, -48], [0, -64], [8, -48], [8, -24]], STEEL); poly(g, [[-8, -48], [0, -64], [8, -48]], c); line(g, [[-8, -36], [8, -36]], GOLD, 2.4); },
      front(g, c) { mirror(s => { orb(g, s * 24, 2, 7.5, '#3a2a30'); line(g, [[s * 24, -5], [s * 28, -10]], GOLD, 1.4); glow(g, s * 28, -11, 5, '#ffd23f'); }); } },
    railgun: { back(g, c) { orb(g, 0, -44, 12, '#1a0830', '#000'); ring(g, 0, -44, 25, 7, c, 3, -.25); ring(g, 0, -44, 18, 5, '#ffffff', 1, -.25); g.beginPath(); g.arc(0, -44, 12, 0, TAU); g.fillStyle = '#05000c'; g.fill(); ring(g, 0, -44, 13, 13, c, 1.4); mirror(s => { shard(g, s * 24, -14, 30, 5, '#3b2a66', s * 10); light(g, [[s * 25, -18], [s * 31, -40]], c, 1); }); },
      front(g, c) { for (const y of [-22, -8]) { beam(g, [[-22, y + 5], [48, y - 12]], '#4a3a80', 6); light(g, [[-10, y + 2], [46, y - 11]], c, 1.6); } for (const t of [.2, .45, .7, .92]) ring(g, -22 + 70 * t, -10 - 17 * t, 4.4, 12, GOLD, 1.8, -.24); },
      live(g, c, tm) { for (let i = 0; i < 6; i++) { const t = (tm * .9 + i / 6) % 1, a = i * 1.05 + tm; orb(g, Math.cos(a) * (32 - t * 22), -44 + Math.sin(a) * (20 - t * 14), 1.6, c); } glow(g, 48, -34, 6 + Math.sin(tm * 12) * 3, c); } },
    medstation: { back(g, c) { wings(g, -28, 4, 36, '#eafff4', '#7fe8b8'); beam(g, [[0, -8], [0, -52]], GOLD, 4); ring(g, 0, -60, 11, 4, GOLD, 2.4); },
      front(g, c) { poly(g, [[-5, -48], [5, -48], [5, -41], [12, -41], [12, -31], [5, -31], [5, -24], [-5, -24], [-5, -31], [-12, -31], [-12, -41], [-5, -41]], c, '#ffffff', 2); mirror(s => { orb(g, s * 24, 0, 7, '#eafff4', '#3a6a5a'); line(g, [[s * 24, -4], [s * 24, 4]], '#1fae6a', 2.4); line(g, [[s * 20, 0], [s * 28, 0]], '#1fae6a', 2.4); }); },
      live(g, c, tm) { glow(g, 0, -36, 22 + Math.sin(tm * 3) * 4, c); for (let i = 0; i < 5; i++) { const t = (tm * .5 + i / 5) % 1, x = -26 + i * 13, y = 2 - t * 40; g.globalAlpha = 1 - t; line(g, [[x - 2.4, y], [x + 2.4, y]], c, 1.6); line(g, [[x, y - 2.4], [x, y + 2.4]], c, 1.6); g.globalAlpha = 1; } } },
    nanomed: { back(g, c) { for (const [x, y] of [[-24, -34], [-24, -48], [-12, -55], [24, -34], [24, -48], [12, -55], [0, -62]]) { const p = []; for (let i = 0; i < 6; i++) p.push([x + Math.cos(i * TAU / 6) * 7, y + Math.sin(i * TAU / 6) * 7]); poly(g, p, '#16403a'); orb(g, x, y, 3, c, '#0c2a24'); } },
      front(g, c) { mirror(s => { beam(g, [[s * 16, 2], [s * 30, -12]], '#eafff4', 3.4); orb(g, s * 31, -15, 6, c, '#0c2a24'); ring(g, s * 31, -15, 9, 3, GOLD, 1.2); }); },
      live(g, c, tm) { for (let i = 0; i < 9; i++) { const y = -8 - i * 5, a = tm * 2.4 + i * .7, x = Math.sin(a) * 11; line(g, [[x, y], [-x, y]], '#ffffff55', .8); orb(g, x, y, 2, c, '#0c2a24'); orb(g, -x, y, 2, GOLD, GOLD2); } } },
    beacon: { noHero: 1, back(g, c) { for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 28 : 38; poly(g, [[Math.cos(a - .1) * 16, -46 + Math.sin(a - .1) * 16], [Math.cos(a) * r, -46 + Math.sin(a) * r], [Math.cos(a + .1) * 16, -46 + Math.sin(a + .1) * 16]], i % 2 ? '#ff9d2e' : GOLD); } poly(g, [[-12, 2], [-6, -34], [6, -34], [12, 2]], '#333f62'); light(g, [[0, -2], [0, -30]], c, 2); ring(g, 0, -14, 14, 5, GOLD, 2.4); orb(g, 0, -46, 16, '#ffd84a', '#c2560a'); ring(g, 0, -46, 20, 20, GOLD, 1.8); },
      live(g, c, tm) { glow(g, 0, -46, 30 + Math.sin(tm * 2) * 5, '#ffd84a'); for (const s of [0, Math.PI]) { const a = tm * 1.5 + s; poly(g, [[0, -46], [Math.cos(a - .14) * 58, -46 + Math.sin(a - .14) * 30], [Math.cos(a + .14) * 58, -46 + Math.sin(a + .14) * 30]], 'rgba(255,236,160,.25)', false); } } },
    supplydepot: { noHero: 1, back(g, c) { poly(g, [[-24, 0], [-24, -34], [0, -46], [24, -34], [24, 0]], '#333f62'); poly(g, [[-28, -33], [0, -50], [28, -33], [24, -29], [0, -43], [-24, -29]], GOLD); orb(g, 0, -20, 13, '#c9d6ee'); ring(g, 0, -20, 13, 13, GOLD, 2.6); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; beam(g, [[0, -20], [Math.cos(a) * 9, -20 + Math.sin(a) * 9]], GOLD2, 1.6); } orb(g, 0, -20, 3.4, GOLD, GOLD2); orb(g, 0, -55, 6, GOLD, GOLD2); mirror(s => banner(g, s * 31, -2, '#c0303a')); },
      front(g, c) { mirror(s => { for (const [dx, dy] of [[14, 8], [24, 8], [19, 3]]) poly(g, [[s * dx - 5, dy], [s * dx - 3.4, dy - 4.6], [s * dx + 3.4, dy - 4.6], [s * dx + 5, dy]], GOLD); }); },
      live(g, c, tm) { for (let i = 0; i < 5; i++) { const t = (tm * .8 + i / 5) % 1, x = Math.sin(i * 2.7) * 24 * t, y = -55 - Math.sin(t * Math.PI) * 14 + t * 16; g.save(); g.translate(x, y); g.scale(Math.abs(Math.cos(tm * 5 + i)) + .15, 1); orb(g, 0, 0, 3.4, GOLD, GOLD2); g.restore(); } } },
    cryogen: { noHero: 1, back(g, c) { for (const [x, h, l] of [[-22, 34, -12], [22, 34, 12], [-12, 22, -4], [12, 22, 4]]) shard(g, x, 0, h, 5, '#8b5cf6', l); beam(g, [[0, 0], [0, -20]], HULL, 10); ring(g, 0, -38, 27, 9, GOLD, 2.6, .5); ring(g, 0, -38, 27, 9, STEEL, 2.6, -.5); ring(g, 0, -38, 8, 27, GOLD, 1.6); orb(g, 0, -38, 14, c, '#26104a'); },
      live(g, c, tm) { glow(g, 0, -38, 24 + Math.sin(tm * 4) * 4, c); ring(g, 0, -38, 33, 12, '#7dd3fc', 1.2, tm * .9); for (let i = 0; i < 3; i++) { const a = tm * 2 + i * TAU / 3; shard(g, Math.cos(a) * 31, -38 + Math.sin(a) * 12 + 5, 10, 2.6, '#e0d4ff'); } } },
    dartgun: { back(g, c) { mirror(s => { for (let i = 0; i < 3; i++) poly(g, [[s * 9, -22 - i * 9], [s * (38 - i * 5), -34 - i * 11], [s * (28 - i * 4), -22 - i * 9], [s * 10, -16 - i * 9]], i % 2 ? HULL : '#1d4a6e'); light(g, [[s * 12, -24], [s * 32, -33]], c, 1.2); light(g, [[s * 11, -38], [s * 24, -50]], c, 1); }); orb(g, 0, -46, 8, c, '#06283a'); },
      front(g, c) { for (const [y, len] of [[-28, 40], [-17, 52], [-6, 40]]) { beam(g, [[-10, y + 5], [len, y - 7]], HULL, 7); light(g, [[-4, y + 3], [len - 3, y - 6]], c, 1.8); ring(g, len, y - 7, 2.6, 5, GOLD, 1.6, -.22); glow(g, len + 3, y - 8, 7, c); } orb(g, -14, -12, 9, '#c9d6ee'); ring(g, -14, -12, 9, 9, GOLD, 2); } },
    dino: { back(g, c) { for (let i = 0; i < 4; i++) { mirror(s => { g.beginPath(); g.moveTo(s * 6, -10 - i * 8); g.quadraticCurveTo(s * (36 - i * 4), -20 - i * 10, s * (26 - i * 3), -40 - i * 9); for (const [w, col] of [[6.4, OUT], [4.4, '#e8dcc0']]) { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); } }); } orb(g, 0, -48, 9, c, '#5a2a04'); g.fillStyle = OUT; g.beginPath(); g.ellipse(0, -48, 2, 7, 0, 0, TAU); g.fill(); },
      front(g, c) { mirror(s => { banner(g, s * 31, 4, '#5a3a14'); shard(g, s * 20, 12, 12, 4, '#e8dcc0', s * 5); }); },
      live(g, c, tm) { glow(g, 0, -48, 15 + Math.sin(tm * 3) * 3, c); } },
    minefactory: { back(g, c) { mirror(s => { beam(g, [[s * 18, -2], [s * 18, -40]], '#4a3a30', 10); line(g, [[s * 14, -38], [s * 22, -38]], GOLD, 3); glow(g, s * 18, -44, 9, '#ff7a1a'); }); beam(g, [[-18, -40], [0, -58], [18, -40]], '#d8962a', 4); beam(g, [[0, -58], [0, -46]], STEEL, 1.4); orb(g, 0, -37, 10, '#ff5a4a', '#3a0808'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; beam(g, [[Math.cos(a) * 10, -37 + Math.sin(a) * 10], [Math.cos(a) * 15, -37 + Math.sin(a) * 15]], STEEL, 1.6); } },
      front(g, c) { mirror(s => { for (const [x, y] of [[26, 2], [20, 10]]) { orb(g, s * x, y, 5.4, '#3a4260'); orb(g, s * x, y - 2, 2, '#ff4a4a', '#500'); } }); },
      live(g, c, tm) { mirror(s => { const t = (tm * .7 + (s > 0 ? .5 : 0)) % 1; g.globalAlpha = (1 - t) * .8; orb(g, s * 18, -44 - t * 18, 3 + t * 5, '#b9aea4', '#4a423c'); g.globalAlpha = 1; }); if ((tm * 3 | 0) % 2) glow(g, 0, -37, 16, '#ff4a4a'); } },
    portal: { noHero: 1, back(g, c) { ring(g, 0, -32, 27, 34, HULL, 9); ring(g, 0, -32, 31, 38, GOLD, 2); ring(g, 0, -32, 22.5, 29.5, GOLD, 1.4); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; orb(g, Math.cos(a) * 27, -32 + Math.sin(a) * 34, 3.2, c, '#26104a'); } g.save(); g.translate(0, -32); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 29); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, c); gr.addColorStop(1, '#1a0840'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 21, 28, 0, 0, TAU); g.fill(); g.restore(); mirror(s => shard(g, s * 34, 4, 22, 6, '#3b2a66', s * 5)); },
      live(g, c, tm) { g.save(); g.translate(0, -32); g.strokeStyle = '#f5f0ff'; g.lineWidth = 1.3; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(0, 0, 5 + i * 4.6, 8 + i * 5.6, 0, tm * (4 - i) + i * 2, tm * (4 - i) + i * 2 + 2.2); g.stroke(); } g.restore(); for (let i = 0; i < 4; i++) { const a = tm * .9 + i * TAU / 4; shard(g, Math.cos(a) * 40, -30 + Math.sin(a) * 16, 8, 3.4, '#8b7ab8'); } } }
  };

  /* parte fixa (vai para o sprite): trono, obeliscos e composição. hero(g) desenha a torre-base no meio. */
  function paint(g, key, col, hero) {
    const a = A[key] || A.gunner;
    dais(g, col);
    mirror(s => obelisk(g, s * 24, 0, 13, col));
    g.save(); g.translate(0, -3); if (a.back) a.back(g, col); g.restore();
    if (!a.noHero && hero) hero(g);
    g.save(); g.translate(0, -3); if (a.front) a.front(g, col); g.restore();
    mirror(s => obelisk(g, s * 17, 13, 7, col));
  }
  function live(g, key, col, tm) {
    const a = A[key] || A.gunner;
    g.save(); g.translate(0, -3); if (a.live) a.live(g, col, tm); g.restore();
    // poeira dourada subindo do trono
    for (let i = 0; i < 4; i++) { const t = (tm * .45 + i / 4) % 1; g.globalAlpha = (1 - t) * .9; g.fillStyle = GOLD; g.fillRect(Math.sin(i * 4.2 + tm * .6) * 24, 6 - t * 44, 1.8, 1.8); g.globalAlpha = 1; }
  }
  /* aura de poder das ascensões: back = atrás da torre, senão na frente. Origem no pé da torre. */
  function aura(g, col, tm, back) {
    const pulse = .5 + .5 * Math.sin(tm * 4);
    const ell = (rx, ry, y) => { g.beginPath(); g.ellipse(0, y || 0, rx, ry, 0, 0, TAU); };
    g.save(); g.lineCap = 'round';
    if (back) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 3; i >= 1; i--) { g.globalAlpha = .07 + .03 * pulse; g.fillStyle = col; ell(18 + i * 9 + pulse * 3, 9 + i * 4.5 + pulse * 1.5, 4); g.fill(); }
      // coluna de luz
      const beamG = g.createLinearGradient(0, 4, 0, -78); beamG.addColorStop(0, col); beamG.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = beamG; g.globalAlpha = .2 + .1 * pulse;
      g.beginPath(); g.moveTo(-23, 4); g.lineTo(-13, -78); g.lineTo(13, -78); g.lineTo(23, 4); g.closePath(); g.fill();
      // labaredas de energia
      for (let i = 0; i < 9; i++) {
        const x = -28 + i * 7, h = (22 + 16 * Math.abs(Math.sin(tm * 5 + i * 1.7))) * (1 - Math.abs(x) / 55), sway = Math.sin(tm * 7 + i) * 4;
        g.globalAlpha = .34; g.fillStyle = i % 2 ? col : '#ffd84a';
        g.beginPath(); g.moveTo(x - 5, 5); g.quadraticCurveTo(x - 6 + sway, -h * .5, x + sway, -h - 6); g.quadraticCurveTo(x + 6 + sway * .4, -h * .45, x + 5, 5); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      // selo no chão girando
      g.globalAlpha = .9; g.strokeStyle = '#ffd84a'; g.lineWidth = 1.6; ell(30, 15, 5); g.stroke();
      g.strokeStyle = col; g.lineWidth = 1.2; ell(36 + pulse * 2, 18 + pulse, 5); g.stroke();
      for (let i = 0; i < 8; i++) {
        const a = tm * .9 + i * TAU / 8, x = Math.cos(a) * 33, y = 5 + Math.sin(a) * 16.5;
        g.fillStyle = i % 2 ? col : '#fff1a8'; g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + 2.4, y); g.lineTo(x, y + 3); g.lineTo(x - 2.4, y); g.closePath(); g.fill();
      }
    } else {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {   // faíscas subindo
        const u = (tm * .6 + i * .137) % 1, x = Math.sin(i * 2.9 + tm) * (26 - u * 10);
        g.globalAlpha = (1 - u) * .95; g.fillStyle = i % 3 ? col : '#ffe88a'; g.fillRect(x, 8 - u * 62, 2, 2 + u * 3);
      }
      // raios curtos de aura
      if (Math.sin(tm * 2.3) > .4) {
        g.globalAlpha = .85; g.strokeStyle = '#fff7c2'; g.lineWidth = 1.2;
        for (const s of [-1, 1]) { g.beginPath(); let x = s * 24, y = 2; g.moveTo(x, y); for (let j = 1; j <= 4; j++) { x += s * Math.sin(tm * 31 + j * 5 + s) * 5; y -= 9; g.lineTo(x, y); } g.stroke(); }
      }
      for (let i = 0; i < 3; i++) {   // orbes em órbita
        const a = tm * 2.6 + i * TAU / 3, x = Math.cos(a) * 30, y = -16 + Math.sin(a) * 12;
        g.globalAlpha = .35; g.fillStyle = col; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill();
        g.globalAlpha = 1; g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  /* pedestal nobre a partir do nível 3: aro metálico, cravos na cor da linha e estandartes no topo */
  function plinth(g, col, tier, tm) {
    if (tier < 3) return;
    g.save(); g.lineJoin = 'round';
    const rx = 21 + (tier - 3) * 2, ry = rx * .48;
    const oct = (dy) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx, dy + Math.sin(a) * ry); } g.closePath(); };
    oct(9); g.fillStyle = '#141a26'; g.fill();
    oct(5); const m = g.createLinearGradient(-rx, 0, rx, 0);
    const gold = tier >= 5; m.addColorStop(0, gold ? '#8a5a08' : '#4a566c'); m.addColorStop(.45, gold ? '#ffe58a' : '#c3d0e4'); m.addColorStop(1, gold ? '#a8700c' : '#56637a');
    g.fillStyle = m; g.fill(); g.lineWidth = 1.1; g.strokeStyle = '#05070d'; g.stroke();
    g.beginPath(); g.ellipse(0, 5, rx - 5, ry - 2.6, 0, 0, TAU); g.fillStyle = '#222b3d'; g.fill();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; g.fillStyle = col; g.globalAlpha = .65 + .35 * Math.sin(tm * 3 + i); g.beginPath(); g.arc(Math.cos(a) * (rx - 2.6), 5 + Math.sin(a) * (ry - 1.4), 1.5, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    if (tier >= 5) for (const s of [-1, 1]) {
      const x = s * (rx - 1), wave = Math.sin(tm * 3 + s) * 2;
      g.strokeStyle = '#05070d'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 7); g.lineTo(x, -22); g.stroke();
      g.strokeStyle = '#ffe58a'; g.lineWidth = 1.3; g.stroke();
      g.fillStyle = col; g.beginPath(); g.moveTo(x, -22); g.lineTo(x + s * 11, -19 + wave); g.lineTo(x + s * 8, -14 + wave); g.lineTo(x, -12); g.closePath(); g.fill(); g.strokeStyle = '#05070d'; g.lineWidth = .9; g.stroke();
    }
    g.restore();
  }

  window.QZ_ASCENSION_ART = { paint, live, aura, dais: plinth, keys: Object.keys(A) };
})();
