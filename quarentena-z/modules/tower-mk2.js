/* Quarentena Z — torres normais (não ascendidas), segunda geração.
 * Cada torre é uma máquina própria; as três linhas de upgrade (a, b, c = 0..5) mudam
 * peças diferentes dela a cada compra. O visual da ascensão continua em tower-art.js.
 * Espaço: +x é a frente, y os lados, z a altura; o topo do pedestal fica em z = 8.
 */
(function () {
  'use strict';
  const art = window.QZ_TOWER_ART, kit = art && art.kit;
  if (!kit) return;
  const { halo, neon, ringFlat, core, TAU, OUT } = kit;

  const BLK = '#1b2033', HULL = '#4a587c', HULL2 = '#7080a8', STEEL = '#b4c2e0', LITE = '#eef4ff', GOLD = '#ffd23f';
  const PN = ['#ff8a3d', '#3fd0ff', '#c46bff'];

  /* desenha as peças de trás para a frente, conforme o ângulo */
  function parts(S, list) {
    list.sort((p, q) => (S.depth(p[0], p[1]) + p[2] * 2.2) - (S.depth(q[0], q[1]) + q[2] * 2.2));
    for (const p of list) p[3]();
  }
  const g5 = (n, c) => n >= 5 ? GOLD : c;
  const both = fn => [-1, 1].forEach(fn);
  /* cano com anéis: comprimento e calibre visíveis */
  function barrel(S, x0, x1, y, z, r, col, rings, ringCol, muzzle) {
    S.tube([x0, y, z], [x1, y, z], r, col, muzzle || BLK);
    for (let i = 0; i < rings; i++) { const x = x0 + (x1 - x0) * (i + 1) / (rings + 1); S.tube([x, y, z], [x + 1.4, y, z], r + 1.1, ringCol); }
  }
  /* aletas de ventilação */
  function vents(S, x, y, z, n, col) { for (let i = 0; i < n; i++) neon(S, [x + i * 2.2, y, z], [x + i * 2.2, y, z + 4.4], col, .8); }
  /* cristal facetado */
  function gem(S, x, y, z, r, h, col) {
    const g = S.g, t = S.P(x, y, z + h), b = S.P(x, y, z), l = S.P(x, y, z + h * .45), m = S.P(x, y, z + h * .36);
    const f = (pts, c) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = .8; g.strokeStyle = OUT; g.stroke(); };
    f([t, [l[0] - r, l[1]], b], col); f([t, [l[0] + r, l[1]], b], col + 'bb'); f([t, [m[0] + r * .2, m[1] + r * .4], b], '#ffffffaa');
  }
  function mast(S, x, y, h, col, r) { S.tube([x, y, 8], [x, y, h], .8, STEEL); core(S, x, y, h + 1, r || 1.5, col); }

  const D = {};

  /* ----- metralhadora: a calibre, b canos, c mira/tambor ----- */
  D.gunner = (S, c, a, b, t) => {
    const n = c.neon, cans = [1, 2, 3, 4, 6, 8][b], len = 20 + a * 2, L = [];
    L.push([-2, 0, 0, () => { S.ngon(0, 0, 8, 8, 8, 4, HULL, { fixed: true }); }]);
    L.push([-4, 0, 1, () => { S.box(-3, 0, 14, 11, 12, 9, a >= 3 ? HULL2 : HULL); neon(S, [-9, 5.7, 16], [3, 5.7, 16], n, 1); if (a >= 4) S.box(-4, 0, 9, 8, 21, 3, BLK); }]);
    L.push([14, 0, 2, () => {
      for (let i = 0; i < cans; i++) {
        const an = i / cans * TAU, rr = cans === 1 ? 0 : 2.4 + cans * .22;
        barrel(S, 2 - c.rc, len - c.rc, Math.cos(an) * rr, 16.5 + Math.sin(an) * rr, 1 + a * .16, STEEL, 0, n, a >= 5 ? GOLD : BLK);
      }
      if (cans > 1) S.tube([len - 6 - c.rc, 0, 16.5], [len - 3.6 - c.rc, 0, 16.5], 3.6 + cans * .3, g5(b, HULL2));
    }]);
    L.push([-3, 10, 1, () => { S.cyl(-4, 9.6, 4 + a * .3, 9, 9, BLK, a ? PN[0] : HULL2); for (let i = 0; i < Math.min(4, a); i++) core(S, -4 + Math.cos(i * 1.6) * 2.4, 9.6 + Math.sin(i * 1.6) * 2.4, 19, 1, g5(a, PN[0])); }]);
    if (b >= 2) L.push([-9, -9, 1, () => { S.box(-7, -9, 7, 5, 9, 5 + b, BLK); vents(S, -9, -11.8, 10, Math.min(4, b - 1), g5(b, PN[1])); }]);
    if (t >= 1) L.push([-4, 0, 6, () => { S.tube([-6, -3, 21], [-6, -3, 24 + t], 1.1, STEEL); barrel(S, -9, 2 + t, -3, 25 + t, 1.6 + t * .15, HULL2, t >= 3 ? 1 : 0, g5(t, PN[2]), PN[2]); if (t >= 4) { halo(S, 4 + t, -3, 25 + t, 6, PN[2]); neon(S, [4 + t, -3, 25 + t], [24, -3, 18], PN[2], .5); } }]);
    if (t >= 2) L.push([-11, 4, 3, () => mast(S, -10, 4, 22 + t * 2.4, g5(t, PN[2]))]);
    parts(S, L);
  };

  /* ----- sniper: a calibre, b ferrolho/pente, c óptica ----- */
  D.sniper = (S, c, a, b, t) => {
    const n = c.neon, len = 30 + a * 2.4, L = [];
    L.push([0, 0, 0, () => { for (const [x, y] of [[-13, -10], [-13, 10], [11, -8], [11, 8]]) { S.tube([-1, 0, 16], [x, y, 8.5], 1.5, STEEL); S.ball(x, y, 9, 1.9, BLK); } S.cyl(-1, 0, 4.4, 8, 9, HULL); }]);
    L.push([-2, 0, 2, () => { S.box(-6 - c.rc, 0, 15, 7, 16, 6, a >= 3 ? HULL2 : HULL); S.box(-16 - c.rc, 0, 7, 5, 15, 5, BLK); neon(S, [-12 - c.rc, 3.7, 19], [0 - c.rc, 3.7, 19], n, .9); }]);
    L.push([18, 0, 3, () => {
      barrel(S, 1 - c.rc, len - c.rc, 0, 19, 1.3 + a * .14, STEEL, Math.min(3, a), g5(a, PN[0]));
      if (a >= 2) S.box(len - 1 - c.rc, 0, 4 + a, 4 + a * .6, 17 - a * .2, 4 + a * .3, BLK);
      if (a >= 4) both(s => neon(S, [8 - c.rc, s * 3, 19], [len - 5 - c.rc, s * 2, 19], g5(a, PN[0]), 1));
      if (a >= 5) halo(S, len + 2 - c.rc, 0, 19, 9, GOLD);
    }]);
    if (b) L.push([-5, 6, 3, () => { S.box(-5, 6, 5, 3.4, 10, 5 + b * 1.6, BLK); for (let i = 0; i < b; i++) core(S, -5, 7.9, 12 + i * 2, .8, g5(b, PN[1])); if (b >= 3) S.tube([-9 - c.rc, 3, 20], [-12 - c.rc, 8, 20], 1.1, STEEL); if (b >= 4) S.cyl(3, 4.6, 3, 13, 5, HULL2, PN[1]); }]);
    L.push([-4, 0, 6, () => { barrel(S, -10 - c.rc, 4 + t * 1.2 - c.rc, 0, 25.5, 2 + t * .3, BLK, t >= 2 ? 2 : 1, t ? g5(t, PN[2]) : HULL2, t ? PN[2] : n); if (t >= 3) { S.tube([-7, 0, 27], [-9, -7, 33], .8, STEEL); ringFlat(S, -9, -7, 33, 3 + t * .5, g5(t, PN[2]), 1); } if (t >= 4) halo(S, 8 + t, 0, 25.5, 8, PN[2]); }]);
    parts(S, L);
  };

  /* ----- balista: a ponta, b braços, c aljava/runas ----- */
  D.archer = (S, c, a, b, t) => {
    const n = c.neon, span = 13 + b * 1.8, L = [];
    L.push([-2, 0, 0, () => { S.ngon(0, 0, 9, 6, 8, 3, '#6a4a2a', { fixed: true }); S.tube([-2, 0, 10], [-2, 0, 18], 2.8, HULL); S.box(-1, 0, 22, 6, 17, 4, '#8a5f34'); neon(S, [-10, 3.2, 19], [8, 3.2, 19], n, .8); }]);
    L.push([9, 0, 2, () => {
      const rows = b >= 4 ? [0, 4.5] : [0];
      for (const dz of rows) both(s => { S.tube([8, s * 2, 21 + dz], [10, s * span * .62, 22 + dz], 2, b >= 2 ? STEEL : '#8a5f34'); S.tube([10, s * span * .62, 22 + dz], [4 - b * .6, s * span, 21 + dz], 1.3, b >= 3 ? g5(b, PN[1]) : '#8a5f34'); core(S, 4 - b * .6, s * span, 21 + dz, b >= 5 ? 2 : 1.3, b ? g5(b, PN[1]) : n); neon(S, [4 - b * .6, s * span, 21 + dz], [-6 - c.rc * 2, 0, 21.6], '#ffffff', .4); });
    }]);
    L.push([14, 0, 4, () => {
      const tip = 19 + a * 1.6 - c.rc * 2;
      S.tube([-8 - c.rc * 2, 0, 22], [tip, 0, 22], .9 + a * .12, a >= 2 ? STEEL : '#d8b878');
      gem(S, tip + 1, 0, 18.5 - a * .4, 2.2 + a * .5, 6 + a, a ? g5(a, PN[0]) : LITE);
      if (a >= 3) halo(S, tip + 2, 0, 22, 6 + a, g5(a, PN[0]));
      if (a >= 4) both(s => gem(S, tip - 5, s * 4, 19, 1.8, 6, PN[0]));
    }]);
    L.push([-9, 8, 1, () => { S.cyl(-9, 9, 3.4 + t * .2, 8, 12, BLK, HULL2); for (let i = 0; i < 2 + t; i++) { const x = -9 + Math.cos(i * 2.4) * 2.2, y = 9 + Math.sin(i * 2.4) * 2.2; S.tube([x, y, 20], [x - .6, y, 26], .5, LITE); core(S, x - .6, y, 26.6, 1, t ? g5(t, PN[2]) : n); } }]);
    if (t >= 2) L.push([-8, -9, 2, () => { for (let i = 0; i < t - 1; i++) gem(S, -10 + i * 3.4, -11 + i * .6, 14 + i * 3, 2, 7 + i, g5(t, PN[2])); }]);
    parts(S, L);
  };

  /* ----- escopeta: a bocas, b tambor, c escudo ----- */
  D.shotgun = (S, c, a, b, t) => {
    const n = c.neon, rows = [[0], [-3, 3], [-4.4, 0, 4.4], [-4.4, 0, 4.4], [-5.4, -1.8, 1.8, 5.4], [-5.4, -1.8, 1.8, 5.4]][a], L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 10, 6, 8, 5, '#6a2f36', { fixed: true }); S.box(-3, 0, 13, 13, 13, 7, HULL); vents(S, -8, 6.8, 13, 4, n); }]);
    L.push([13, 0, 2, () => {
      rows.forEach(y => barrel(S, 0 - c.rc, 17 + a * .8 - c.rc, y, 18, a ? 2.1 : 3.4, HULL2, 1, g5(a, a ? PN[0] : STEEL), a >= 3 ? PN[0] : BLK));
      if (a >= 3) rows.slice(0, 3).forEach(y => barrel(S, 0 - c.rc, 15 - c.rc, y, 22.5, 1.7, STEEL, 0, n));
      if (a >= 5) S.box(8 - c.rc, 0, 3, 15, 14, 11, GOLD);
    }]);
    L.push([-8, 0, 4, () => { S.cyl(-9, 0, 4.6 + b * .5, 20, 5 + b, BLK, b ? g5(b, PN[1]) : HULL2); for (let i = 0; i < 3 + b; i++) { const an = i / (3 + b) * TAU; S.ball(-9 + Math.cos(an) * (3 + b * .4), Math.sin(an) * (3 + b * .4), 26 + b, 1.2, '#d0505c'); } if (b >= 4) core(S, -9, 0, 29 + b, 2.2, PN[1]); }]);
    both(s => { if (t) L.push([4, s * 12, 3, () => { const h = 8 + t * 1.8; S.prism([[1, s * 9], [9, s * (10 + t * .6)], [7, s * (13 + t * .8)], [-2, s * 11.5]], 8, h, t >= 3 ? HULL2 : HULL); neon(S, [8, s * (10.6 + t * .6), 9 + h], [-1, s * 11.4, 9 + h], g5(t, PN[2]), 1.4); if (t >= 4) for (const x of [1, 6]) S.tube([x, s * (11 + t * .6), 8 + h], [x + 1, s * (13 + t), 13 + h], 1, STEEL); }]); });
    parts(S, L);
  };

  /* ----- bumerangue: a lâminas, b rotor, c ímã ----- */
  D.boomerang = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    const blade = (x, y, z, ang, r, col) => { const p = [x + Math.cos(ang) * r, y + Math.sin(ang) * r, z], q = [x + Math.cos(ang + 1.9) * r, y + Math.sin(ang + 1.9) * r, z]; S.tube([x, y, z], p, 1.5, HULL2); S.tube([x, y, z], q, 1.5, HULL2); neon(S, [x, y, z + 1.4], [p[0], p[1], z + 1.4], col, 1.2); neon(S, [x, y, z + 1.4], [q[0], q[1], z + 1.4], col, 1.2); };
    L.push([0, 0, 0, () => { S.cyl(0, 0, 9, 8, 4, '#1f4a52', HULL); ringFlat(S, 0, 0, 12.6, 7, n, 1.2); S.tube([0, 0, 12], [0, 0, 22], 3, HULL); }]);
    const arms = 2 + Math.floor(b / 2);
    if (b >= 3) L.push([0, 0, 1, () => ringFlat(S, 0, 0, 16, 11 + b, g5(b, PN[1]), 1.4)]);
    for (let i = 0; i < arms; i++) {
      const an = -1.1 + i * (2.2 / Math.max(1, arms - 1)) + (i === 0 && arms === 1 ? 1.1 : 0), x = Math.cos(an) * 12, y = Math.sin(an) * 14;
      L.push([x, y, 3, () => { S.tube([0, 0, 19], [x * .7 - c.rc, y * .7, 23], 2, STEEL); S.ball(x * .7 - c.rc, y * .7, 23, 2.4, g5(b, b ? PN[1] : HULL2)); blade(x - c.rc, y, 24, an + .2, 6 + a * 1.3, a ? g5(a, PN[0]) : n); if (a >= 4) halo(S, x - c.rc, y, 24, 8, PN[0]); }]);
    }
    L.push([0, 0, 8, () => { S.ball(0, 0, 25, 4 + t * .3, HULL2); core(S, 0, 0, 28 + t * .3, 1.6 + t * .25, t ? g5(t, PN[2]) : n); for (let i = 0; i < Math.min(3, t); i++) ringFlat(S, 0, 0, 31 + i * 4, 5 + i * 2.4, g5(t, PN[2]), 1.1); if (t >= 4) blade(0, 0, 42, 1.2, 8, GOLD); }]);
    parts(S, L);
  };

  /* ----- lança-chamas: a bico, b bomba, c tanques ----- */
  D.flame = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 10, 8, 8, 4, '#6a3018', { fixed: true }); S.cyl(0, 0, 7, 12, 6, HULL, HULL2); for (let i = 0; i < 3; i++) ringFlat(S, 0, 0, 13 + i * 2, 7.4, n, .6); }]);
    L.push([13, 0, 2, () => {
      const ys = a >= 4 ? [-4.4, 0, 4.4] : a >= 2 ? [-3, 3] : [0];
      ys.forEach(y => { barrel(S, 0 - c.rc, 15 + a - c.rc, y, 20, 2.3 + a * .18, STEEL, 1, n); S.tube([15 + a - c.rc, y, 20], [20 + a * 1.3 - c.rc, y, 20], 3 + a * .35, g5(a, a >= 3 ? PN[0] : HULL), n); });
      halo(S, 22 + a * 1.3 - c.rc, 0, 20, 4 + a * 1.4, g5(a, n));
      if (a >= 3) both(s => S.quad([[2, s * 7, 17], [14 + a, s * (8 + a * .5), 22], [3, s * 7, 25]], HULL2));
    }]);
    L.push([-7, 0, 5, () => { S.cyl(-5, 0, 4 + b * .5, 18, 4 + b * .8, BLK, b ? PN[1] : HULL2); for (let i = 0; i < b; i++) { const an = i * TAU / 5; S.tube([-5 + Math.cos(an) * 5, Math.sin(an) * 5, 20], [4, Math.sin(an) * 2, 21], .9, g5(b, PN[1])); } if (b >= 3) core(S, -5, 0, 24 + b, 2, g5(b, PN[1])); }]);
    both(s => L.push([-11, s * 7, 2, () => { const h = 10 + t * 2; S.cyl(-11, s * 6.6, 3.8 + t * .3, 8, h, t >= 3 ? HULL2 : HULL, n); S.cyl(-11, s * 6.6, 4.2 + t * .3, 8 + h * .5, 2.2, t ? g5(t, PN[2]) : n); S.tube([-11, s * 6.6, 8 + h], [-4, s * 2, 20], 1.1, STEEL); if (t >= 4) { core(S, -11, s * 6.6, 11 + h, 2.4, g5(t, PN[2])); halo(S, -11, s * 6.6, 16 + h, 8, n); } }]));
    parts(S, L);
  };

  /* ----- morteiro: a calibre, b carregador, c estabilizadores ----- */
  D.mortar = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 11, 8, 8, 4, HULL, { fixed: true }); ringFlat(S, 0, 0, 12.4, 9, n, 1); }]);
    L.push([2, 0, 3, () => {
      const tubes = a >= 4 ? [-5.6, 5.6] : [0], r = a >= 4 ? 4.6 + (a - 4) : 5.6 + a * .8;
      tubes.forEach(y => { S.tube([-7, y, 12], [7 - c.rc, y, 27 + a - c.rc * .5], r, a >= 2 ? HULL2 : HULL, OUT); for (let i = 0; i < 2; i++) { const k = .45 + i * .4, x = -7 + (14 - c.rc) * k, z = 12 + (15 + a) * k; S.tube([x, y, z], [x + 1.2, y, z + 1.3], r + 1.2, a ? g5(a, PN[0]) : BLK); } halo(S, 7 - c.rc, y, 28 + a, r * 1.4, n); });
    }]);
    both(s => L.push([-3, s * 10, 2, () => { S.tube([-8, s * 8, 10], [1, s * 5, 21], 2.2, STEEL); core(S, -8, s * 8, 11, 2, n); }]));
    if (b) L.push([-12, 0, 2, () => { S.box(-13, 0, 7, 9 + b, 8, 6 + b * 1.4, BLK); for (let i = 0; i < b; i++) { const y = -4 - b * .4 + i * (8 + b * .8) / Math.max(1, b - 1 || 1); S.ball(-13, b === 1 ? 0 : y, 16 + b * 1.4, 2.3, g5(b, PN[1])); } neon(S, [-17, -4, 11], [-17, 4, 11], PN[1], 1.2); }]);
    if (t) { const pts = [[11, -10], [11, 10], [-6, -13], [-6, 13]].slice(0, t >= 3 ? 4 : 2); pts.forEach(([x, y]) => L.push([x, y, 1, () => { S.tube([0, 0, 11], [x, y, 8], 1.8, HULL2); S.cyl(x, y, 2.4 + t * .2, 4, 6 + t, BLK, g5(t, PN[2])); if (t >= 4) mast(S, x, y, 18 + t, PN[2], 1.3); }])); }
    if (t >= 5) L.push([0, 0, 9, () => ringFlat(S, 2, 0, 38, 10, GOLD, 1.4)]);
    parts(S, L);
  };

  /* ----- tesla: a esfera, b anéis, c hastes ----- */
  D.tesla = (S, c, a, b, t) => {
    const n = c.neon, rings = 3 + Math.floor(b / 2), top = 30 + b * 1.6, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 11, 8, 8, 4, HULL, { fixed: true }); S.cyl(0, 0, 3.6, 12, top - 16, HULL2); for (let i = 0; i < rings; i++) { const z = 14 + i * ((top - 20) / rings), r = 9.6 - i * 1.1; S.cyl(0, 0, r, z, 2, BLK, b ? g5(b, PN[1]) : HULL2); ringFlat(S, 0, 0, z + 2.4, r * .78, b >= 3 ? PN[1] : n, 1.1); } }]);
    L.push([0, 0, 9, () => { const r = 5 + a * 1.1; halo(S, 0, 0, top + 2, r * 2.4, n); S.ball(0, 0, top + 2, r, a >= 3 ? HULL2 : '#3a9fe0'); ringFlat(S, 0, 0, top + 2, r + 1.4, a ? g5(a, PN[0]) : LITE, .9); core(S, 0, 0, top + 2 + r * .4, r * .4, a >= 5 ? GOLD : n); if (a >= 2) for (let i = 0; i < a; i++) { const an = i / a * TAU; S.tube([Math.cos(an) * r, Math.sin(an) * r, top + 2], [Math.cos(an) * (r + 4), Math.sin(an) * (r + 4), top + 5], .9, g5(a, PN[0])); } }]);
    const posts = 3 + t;
    for (let i = 0; i < posts; i++) { const an = i / posts * TAU + .5, x = Math.cos(an) * 12.5, y = Math.sin(an) * 12.5; L.push([x, y, 2, () => { S.tube([x, y, 8], [x * .82, y * .82, 17 + t * 2], 1.6, STEEL); core(S, x * .82, y * .82, 18 + t * 2, 1.6 + t * .2, t ? g5(t, PN[2]) : n); if (t >= 3) neon(S, [x * .82, y * .82, 18 + t * 2], [0, 0, top], PN[2], .45); }]); }
    parts(S, L);
  };

  /* ----- gelo: a cristal central, b coroa de cristais, c emissores ----- */
  D.ice = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 12, 6, 8, 4, HULL, { fixed: true }); ringFlat(S, 0, 0, 12.4, 9.4, n, 1.4); }]);
    L.push([0, 0, 5, () => { halo(S, 0, 0, 26, 17 + a * 2, n); gem(S, 0, 0, 13, 7 + a * .9, 24 + a * 3, a >= 4 ? '#6fd8ff' : '#9fe4ff'); if (a >= 2) both(s => gem(S, s * 5, 2, 12, 3.4, 13 + a, a ? g5(a, PN[0]) : n)); if (a >= 5) gem(S, 0, 0, 44, 3, 9, GOLD); }]);
    const k = 3 + b;
    for (let i = 0; i < k; i++) { const an = i / k * TAU + .3, x = Math.cos(an) * 11.5, y = Math.sin(an) * 11.5; L.push([x, y, 1.6, () => gem(S, x, y, 9, 2.6 + b * .25, 9 + b * 1.6 + (i % 2) * 3, b >= 3 ? '#4fb8ff' : '#7ad1f7')]); }
    if (t) for (let i = 0; i < t; i++) { const an = i / t * TAU - 1.2, x = Math.cos(an) * 17, y = Math.sin(an) * 17; L.push([x, y, 6, () => { S.tube([x * .6, y * .6, 10], [x, y, 24], .9, STEEL); S.ball(x, y, 26, 2.8, HULL2); core(S, x, y, 28, 1.4, g5(t, PN[2])); neon(S, [x, y, 26], [0, 0, 34], PN[2], .35); }]); }
    parts(S, L);
  };

  /* ----- veneno: a cuba, b bicos, c destilaria ----- */
  D.poison = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([-1, 0, 0, () => { S.box(-1, 0, 18, 16, 8, 4, BLK); neon(S, [-9, 8.2, 10], [7, 8.2, 10], n, 1); }]);
    L.push([-4, 0, 4, () => { const r = 6.4 + a * .7, h = 12 + a * 1.6; S.cyl(-4, 0, r + .8, 11, 3, HULL); halo(S, -4, 0, 20, r * 2.4, n); S.cyl(-4, 0, r, 14, h, a >= 4 ? '#8fd61e' : '#5fb41e', '#d6ff9a'); for (let i = 0; i < 2 + a; i++) S.ball(-4 + Math.cos(i * 2) * r * .5, r * .5 + Math.sin(i) * 2, 17 + (i * 3.3) % h, 1.1, '#eaffc8'); S.cyl(-4, 0, r + .8, 14 + h, 2.6, g5(a, a ? PN[0] : HULL2)); if (a >= 3) S.ball(-4, 0, 18 + h, 3.6, PN[0]); }]);
    L.push([11, 0, 2, () => { const ys = b >= 4 ? [-6, -2, 2, 6] : b >= 2 ? [-4.6, 0, 4.6] : [-3, 3]; ys.forEach(y => barrel(S, 3 - c.rc, 17 + b - c.rc, y, 14, 1.8 + b * .12, HULL2, 1, b ? g5(b, PN[1]) : STEEL, n)); if (b >= 3) S.box(6 - c.rc, 0, 5, 16, 16.4, 3, PN[1]); }]);
    if (t) both(s => L.push([-6, s * 11, 3, () => { for (let i = 0; i < Math.min(3, t); i++) { const x = -10 + i * 5; S.cyl(x, s * 11, 2.2, 8, 7 + t * 1.4 - i, BLK, g5(t, PN[2])); core(S, x, s * 11, 17 + t * 1.4 - i, 1, n); } if (t >= 4) S.tube([-10, s * 11, 18 + t], [-4, s * 3, 30], 1.2, PN[2]); }]));
    parts(S, L);
  };

  /* ----- ácido: a canhão, b bombas, c reservatório ----- */
  D.acid = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    both(s => L.push([0, s * 10, 0, () => { S.box(0, s * 9.4, 22, 5.4, 7, 5, BLK); for (let i = 0; i < 4; i++) S.ball(-8 + i * 5.4, s * 12.2, 9.6, 2, HULL2); }]));
    L.push([0, 0, 1, () => S.box(-2, 0, 18, 13, 10, 6, HULL)]);
    L.push([14, 0, 3, () => { const r = 3.6 + a * .5; barrel(S, -1 - c.rc, 18 + a * 1.4 - c.rc, 0, 20, r, HULL2, 1 + Math.min(2, a), a ? g5(a, PN[0]) : BLK); S.tube([18 + a * 1.4 - c.rc, 0, 20], [23 + a * 1.4 - c.rc, 0, 20], r + 1.6, STEEL, n); if (a >= 3) both(s => S.tube([2 - c.rc, s * (r + 2), 20], [18 - c.rc, s * r, 20], 1.4, PN[0], n)); if (a >= 4) halo(S, 26 + a - c.rc, 0, 20, 8 + a, n); }]);
    if (b) both(s => L.push([-4, s * 7, 4, () => { S.cyl(-4, s * 6.6, 2.6 + b * .2, 16, 4 + b * 1.2, BLK, g5(b, PN[1])); S.tube([-4, s * 6.6, 20 + b], [6, s * 3, 23], 1, PN[1]); if (b >= 4) core(S, -4, s * 6.6, 23 + b * 1.2, 1.8, g5(b, PN[1])); }]));
    L.push([-12, 0, 6, () => { const r = 5 + t * .7; halo(S, -12, 0, 22, r * 2.4, n); S.ball(-12, 0, 20 + t, r, '#b4d021'); ringFlat(S, -12, 0, 20 + t, r + 1, t ? g5(t, PN[2]) : HULL2, 1.4); if (t >= 2) S.tube([-12, 0, 20 + t + r], [-12, 0, 26 + t * 3], 1, STEEL), core(S, -12, 0, 27 + t * 3, 1.6, PN[2]); if (t >= 4) ringFlat(S, -12, 0, 26 + t, r - 1, GOLD, 1); }]);
    parts(S, L);
  };

  /* ----- antitanque: a canhão, b carregador, c blindagem ----- */
  D.antitank = (S, c, a, b, t) => {
    const n = c.neon, len = 30 + a * 2.2, L = [];
    both(s => L.push([0, s * 12, 0, () => { S.box(0, s * 11, 26, 6, 6, 7 + (t >= 3 ? 2 : 0), BLK); for (let i = 0; i < 5; i++) S.ball(-10 + i * 5, s * 14.2, 9, 2.2, STEEL); neon(S, [-11, s * 14, 13], [11, s * 14, 13], n, .8); }]));
    L.push([-2, 0, 1, () => S.prism([[-14, -9], [6, -9], [13, -4], [13, 4], [6, 9], [-14, 9]], 11, 5, t >= 2 ? HULL2 : HULL)]);
    L.push([-4, 0, 4, () => { S.prism([[-12, -7], [2, -7], [6, -3], [6, 3], [2, 7], [-12, 7]], 16, 7, a >= 3 ? HULL2 : HULL); core(S, -8, 0, 25, 2.4, n); if (a >= 4) S.box(-6, 0, 8, 10, 23, 3, g5(a, PN[0])); }]);
    L.push([18, 0, 6, () => { barrel(S, 4 - c.rc, len - c.rc, 0, 20, 2.4 + a * .45, STEEL, a >= 2 ? 2 : 1, a ? g5(a, PN[0]) : HULL2); S.box(len - c.rc, 0, 4 + a * .6, 7 + a, 17 - a * .3, 6 + a * .6, BLK); if (a >= 3) neon(S, [8 - c.rc, 0, 24 + a * .4], [len - 4 - c.rc, 0, 23 + a * .4], PN[0], 1.6); if (a >= 5) halo(S, len + 4 - c.rc, 0, 20, 12, GOLD); }]);
    if (b) both(s => L.push([-10, s * 9, 7, () => { S.box(-10, s * 8, 9, 4.6, 17, 3 + b * 1.4, BLK); for (let i = 0; i < b; i++) S.tube([-13, s * 8, 20 + i * 1.5 + b], [-7, s * 8, 20 + i * 1.5 + b], .9, g5(b, PN[1])); }]));
    if (t) both(s => L.push([8, s * 11, 5, () => { S.prism([[2, s * 8], [13, s * 6], [13 + t, s * 9], [4, s * (12 + t * .6)]], 14, 2 + t * 1.3, HULL2); neon(S, [3, s * 9, 16 + t * 1.3], [12 + t, s * 8, 16 + t * 1.3], g5(t, PN[2]), 1.3); if (t >= 4) for (let i = 0; i < 3; i++) core(S, 4 + i * 3.4, s * 11, 17 + t * 1.3, 1, PN[2]); }]));
    parts(S, L);
  };

  /* ----- engenheiro: a braços, b impressora, c antena ----- */
  D.engineer = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([-2, 0, 0, () => { S.box(-2, 0, 18, 16, 8, 6, '#8a5a1c'); for (let i = -7; i <= 7; i += 3.5) neon(S, [i - 3, 8.2, 9.4], [i - 1, 8.2, 12.6], GOLD, .8); }]);
    const arms = a >= 4 ? [-9, -4, 4, 9] : [-8, 8];
    arms.forEach(y => L.push([8, y, 3, () => { const j = [5 - c.rc, y * 1.25, 24 + a], h = [17 + a - c.rc, y * .5, 16]; S.tube([-2, y * .7, 14], j, 2 + a * .14, '#d8941e'); S.ball(j[0], j[1], j[2], 2.8, HULL2); S.tube(j, h, 1.6 + a * .1, STEEL); if (a >= 2) { S.tube(h, [h[0] + 4, h[1] + 2.4, h[2] - 1], .9, g5(a, PN[0])); S.tube(h, [h[0] + 4, h[1] - 2.4, h[2] - 1], .9, g5(a, PN[0])); } core(S, h[0] + 1, h[1], h[2], 1.4 + a * .2, a ? g5(a, PN[0]) : n); }]));
    L.push([-4, 0, 4, () => { S.cyl(-4, 0, 5.4 + b * .3, 14, 4 + b, HULL, HULL2); halo(S, -4, 0, 21 + b, 9 + b, n); S.ball(-4, 0, 20 + b, 4 + b * .4, '#3a9fe0'); for (let i = 0; i < b; i++) ringFlat(S, -4, 0, 16 + i * 2.6, 8 + b * .5, g5(b, PN[1]), .8); }]);
    L.push([-12, 6, 5, () => { const h = 26 + t * 3; mast(S, -11, 6, h, t ? g5(t, PN[2]) : n, 1.6 + t * .25); for (let i = 0; i < t; i++) neon(S, [-11, 2.6 + i * .3, h - 3 - i * 3.6], [-11, 9.4 - i * .3, h - 3 - i * 3.6], PN[2], .8); if (t >= 3) { S.ball(-11, -7, 22, 3, HULL2); ringFlat(S, -11, -7, 22, 6, g5(t, PN[2]), 1); S.tube([-10, -6, 12], [-11, -7, 22], 1, STEEL); } }]);
    parts(S, L);
  };

  /* ----- radar: a armas, b prato, c sensores ----- */
  D.radar = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 11, 6, 8, 5, HULL, { fixed: true }); S.cyl(-2, 0, 4, 13, 12, HULL2); }]);
    const ys = a >= 3 ? [-10, -6, 6, 10] : [-7, 7];
    ys.forEach(y => L.push([10, y, 2, () => { S.box(0 - c.rc, y, 8, 3.4, 12, 4, BLK); barrel(S, 3 - c.rc, 16 + a * 1.4 - c.rc, y, 14.4, 1.2 + a * .14, STEEL, a >= 2 ? 1 : 0, g5(a, PN[0]), n); if (a >= 4) core(S, -3, y, 18, 1.4, g5(a, PN[0])); }]));
    L.push([-3, 0, 7, () => { const r = 7 + b * 1.3; S.tube([-2, 0, 24], [-2, 0, 28], 1.8, STEEL); const p = S.P(-3, 0, 30 + b), g = S.g; g.beginPath(); g.ellipse(p[0], p[1], r, r * .78, -.35, 0, TAU); g.fillStyle = b >= 3 ? HULL2 : HULL; g.fill(); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke(); for (let i = 1; i <= 1 + Math.min(3, b); i++) { g.beginPath(); g.ellipse(p[0], p[1], r * i / 4.6, r * .78 * i / 4.6, -.35, 0, TAU); g.lineWidth = 1; g.strokeStyle = b ? g5(b, PN[1]) : n; g.stroke(); } core(S, -1, 0, 32 + b, 1.8 + b * .2, '#ff3b5c'); }]);
    for (let i = 0; i < t; i++) { const an = 1.9 + i * .62, x = Math.cos(an) * 13, y = Math.sin(an) * 13; L.push([x, y, 2, () => { mast(S, x, y, 20 + t * 2 + (i % 2) * 4, g5(t, PN[2]), 1.4); if (t >= 4) ringFlat(S, x, y, 16, 3, PN[2], .8); }]); }
    parts(S, L);
  };

  /* ----- heliporto de drones: a armas, b motores, c enxame (o drone voa por cima) ----- */
  D.drone = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 13, 8, 8, 2.6, BLK, { fixed: true }); ringFlat(S, 0, 0, 11, 9.4, n, 1.4); neon(S, [-3.4, -3.6, 11], [-3.4, 3.6, 11], n, 1); neon(S, [3.4, -3.6, 11], [3.4, 3.6, 11], n, 1); neon(S, [-3.4, 0, 11], [3.4, 0, 11], n, 1); }]);
    if (a) for (let i = 0; i < Math.min(4, a); i++) { const x = [12, 12, -12, -12][i], y = [-9, 9, -9, 9][i]; L.push([x, y, 2, () => { S.cyl(x, y, 3, 9, 5, HULL, HULL2); barrel(S, x, x + 6 + a, y, 16, 1.1 + a * .12, STEEL, 0, n, g5(a, PN[0])); }]); }
    for (let i = 0; i < b + 1; i++) { const an = i / (b + 1) * TAU + .7, x = Math.cos(an) * 14, y = Math.sin(an) * 14; L.push([x, y, 1, () => { S.cyl(x, y, 2, 6, 5 + b, HULL2, b ? g5(b, PN[1]) : n); core(S, x, y, 12 + b, 1.2, b ? PN[1] : n); }]); }
    for (let i = 0; i < t; i++) { const an = i / t * TAU - .5, x = Math.cos(an) * 19, y = Math.sin(an) * 19, z = 20 + (i % 2) * 8; L.push([x, y, 8, () => { S.ball(x, y, z, 3.4, HULL2); neon(S, [x, y - 6, z + 1.4], [x, y + 6, z + 1.4], STEEL, .9); core(S, x, y, z, 1.5, g5(t, PN[2])); halo(S, x, y, z - 7, 5, PN[2]); }]); }
    parts(S, L);
  };

  /* ----- demolição: a ogivas, b trilhos, c blindagem ----- */
  D.demolition = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 10, 6, 8, 4, HULL, { fixed: true }); S.cyl(0, 0, 4, 12, 8, BLK); }]);
    const rows = 1 + (b >= 2 ? 1 : 0) + (b >= 4 ? 1 : 0);
    both(s => L.push([0, s * 9, 3, () => {
      const h = rows * 5 + 2;
      S.box(-2 - c.rc, s * 8.4, 17, 8.4, 18, h, t >= 3 ? HULL2 : HULL);
      S.box(-7 - c.rc, s * 8.4, 3, 9.2, 17.6, h + .8, '#a82f3e');
      neon(S, [-9 - c.rc, s * 12.8, 18 + h], [6 - c.rc, s * 12.8, 18 + h], b ? g5(b, PN[1]) : n, 1.2);
      for (let r = 0; r < rows; r++) for (const dy of [-2, 2]) {
        const y = s * 8.4 + dy, z = 21 + r * 5;
        S.tube([5 - c.rc, y, z], [9 + a - c.rc, y, z], 1.6 + a * .12, STEEL);
        S.tube([9 + a - c.rc, y, z], [12 + a * 1.7 - c.rc, y, z], 1 + a * .18, a ? g5(a, PN[0]) : '#d0505c');
      }
      if (a >= 4) halo(S, 14 + a - c.rc, s * 8.4, 22, 8, PN[0]);
    }]));
    L.push([-6, 0, 6, () => { core(S, -5, 0, 28 + rows * 2, 2.4, n); S.tube([-5, 0, 20], [-5, 0, 28 + rows * 2], 1.4, STEEL); if (t >= 2) { mast(S, -12, 0, 26 + t * 2.4, g5(t, PN[2])); } }]);
    if (t) both(s => L.push([9, s * 13, 2, () => { S.prism([[6, s * 7], [12, s * 9], [8, s * (13 + t * .6)], [2, s * 12]], 8, 3 + t * 1.4, HULL2); neon(S, [11, s * 9.4, 11 + t * 1.4], [4, s * 12, 11 + t * 1.4], g5(t, PN[2]), 1.2); }]));
    parts(S, L);
  };

  /* ----- canhão elétrico: a trilhos, b capacitores, c núcleo ----- */
  D.railgun = (S, c, a, b, t) => {
    const n = c.neon, len = 30 + a * 2.4, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 11, 8, 8, 4, BLK, { fixed: true }); S.cyl(-3, 0, 6, 12, 6, HULL); }]);
    L.push([-8, 0, 3, () => { S.box(-9, 0, 15, 14, 17, 9, '#3a2a68'); neon(S, [-15, 7.2, 22], [-3, 7.2, 22], n, 1); }]);
    L.push([16, 0, 5, () => { neon(S, [-2 - c.rc, 0, 21], [len - 2 - c.rc, 0, 21], n, 2 + a * .3); both(s => { S.prism([[-2 - c.rc, s * 3], [len - c.rc, s * 3], [len - 4 - c.rc, s * (5 + a * .5)], [-2 - c.rc, s * (6 + a * .6)]], 19, 3.4 + a * .3, a >= 3 ? STEEL : HULL2); neon(S, [0 - c.rc, s * 3, 23 + a * .3], [len - 3 - c.rc, s * 3, 23 + a * .3], a ? g5(a, PN[0]) : n, 1); if (a >= 4) S.tube([len - c.rc, s * 4, 21], [len + 7 - c.rc, s * 1.6, 21], 1, g5(a, PN[0])); }); if (a >= 5) halo(S, len + 6 - c.rc, 0, 21, 12, n); }]);
    for (let i = 0; i < b; i++) { const x = 3 + i * 5; L.push([x, 0, 8, () => { S.box(x - c.rc, 0, 2.6, 15 + b * .6, 16, 2.6, g5(b, PN[1])); both(s => core(S, x - c.rc, s * 7, 20.4, 1.2, PN[1])); }]); }
    L.push([-11, 0, 9, () => { const r = 3.6 + t * .7; core(S, -10, 0, 30 + t, r, t ? g5(t, PN[2]) : n); ringFlat(S, -10, 0, 30 + t, r + 3, t >= 2 ? PN[2] : HULL2, 1.2); if (t >= 3) ringFlat(S, -10, 0, 35 + t, r, PN[2], .9); if (t >= 4) both(s => S.tube([-10, s * 7, 25], [-14, s * 10, 40], 1.2, GOLD)); }]);
    parts(S, L);
  };

  /* ----- enfermaria: a geradores, b braços, c domo ----- */
  D.medstation = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 13, 8, 8, 9 + a, '#dfe8f4', { fixed: true }); ringFlat(S, 0, 0, 12, 11.4, n, 1.4); S.ngon(0, 0, 10, 8, 17 + a, 3, HULL, { fixed: true }); }]);
    L.push([0, 0, 5, () => { const r = 6 + t * .8; halo(S, 0, 0, 24 + a, r * 2.2, n); S.ball(0, 0, 21 + a, r, t >= 3 ? '#7dffc4' : '#58d6a4'); neon(S, [-3.6, 0, 22 + a + r], [3.6, 0, 22 + a + r], '#ffffff', 2); neon(S, [0, -3.6, 22 + a + r], [0, 3.6, 22 + a + r], '#ffffff', 2); if (t >= 2) ringFlat(S, 0, 0, 22 + a, r + 3, g5(t, PN[2]), 1); if (t >= 4) ringFlat(S, 0, 0, 30 + a, r, GOLD, 1.2); }]);
    for (let i = 0; i < Math.min(4, a); i++) { const x = [10, -10, 10, -10][i], y = [10, 10, -10, -10][i]; L.push([x, y, 2, () => { S.cyl(x, y, 2.8, 8, 10 + a * 1.4, BLK, g5(a, PN[0])); neon(S, [x, y + 3, 10], [x, y + 3, 16 + a * 1.4], PN[0], 1); }]); }
    for (let i = 0; i < b; i++) { const an = i / Math.max(2, b) * TAU + .4, x = Math.cos(an) * 16, y = Math.sin(an) * 16; L.push([x, y, 4, () => { S.tube([x * .55, y * .55, 18], [x, y, 27], 1.3, STEEL); S.tube([x, y, 27], [x * 1.1, y * 1.1, 20], 1, STEEL); core(S, x * 1.1, y * 1.1, 19, 1.7, g5(b, PN[1])); }]); }
    parts(S, L);
  };

  /* ----- nano-médica: a casulo, b satélites, c anéis ----- */
  D.nanomed = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.cyl(0, 0, 12, 8, 4, '#dfe8f4'); ringFlat(S, 0, 0, 12.6, 10, n, 1.3); const pods = 3 + a; for (let i = 0; i < pods; i++) { const an = i / pods * TAU; S.tube([Math.cos(an) * 9, Math.sin(an) * 9, 12], [Math.cos(an) * 6, Math.sin(an) * 6, 20 + a], 1.5, a ? g5(a, PN[0]) : STEEL); } }]);
    L.push([0, 0, 5, () => { const r = 7 + a * .7; halo(S, 0, 0, 24, r * 2.6, n); S.ball(0, 0, 23, r, a >= 3 ? '#a8ffe0' : '#66e0b8'); for (let i = 0; i < 6; i++) core(S, Math.cos(i * 1.1) * r * .6, Math.sin(i * 1.1) * r * .6, 23 + (i % 3 - 1) * 4, .7, '#ffffff'); }]);
    for (let i = 0; i < b; i++) { const an = i / b * TAU + 1, x = Math.cos(an) * 15, y = Math.sin(an) * 15; L.push([x, y, 6, () => { core(S, x, y, 27 + (i % 2) * 5, 2.4, g5(b, PN[1])); neon(S, [x, y, 27 + (i % 2) * 5], [0, 0, 23], PN[1], .35); }]); }
    L.push([0, 0, 10, () => { for (let i = 0; i < t; i++) ringFlat(S, 0, 0, 16 + i * 4.4, 13.4 - i * 1.4, g5(t, PN[2]), 1); if (t >= 4) { S.tube([0, 0, 30], [0, 0, 38], .9, STEEL); core(S, 0, 0, 39, 2.6, GOLD); } }]);
    parts(S, L);
  };

  /* ----- farol: a canhão de luz, b lanterna, c estandartes ----- */
  D.beacon = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 10.4, 8, 8, 8, HULL, { fixed: true }); S.ngon(0, 0, 8, 8, 16, 9 + b, HULL2, { fixed: true }); S.ngon(0, 0, 6.4, 8, 25 + b, 6 + b, HULL, { fixed: true }); for (let i = 0; i < 1 + Math.min(3, b); i++) ringFlat(S, 0, 0, 16 + i * 6, 9.6 - i, b ? g5(b, PN[1]) : n, 1.3); }]);
    L.push([0, 0, 9, () => { const z = 36 + b * 2; S.cyl(0, 0, 7 + b * .5, z - 3, 2, BLK); halo(S, 0, 0, z + 3, 14 + b * 2, n); core(S, 0, 0, z + 3, 4.6 + b * .5, b >= 5 ? GOLD : n); S.cyl(0, 0, 6 + b * .4, z + 8, 2, HULL2); if (b >= 3) S.tube([0, 0, z + 10], [0, 0, z + 17], .9, GOLD), core(S, 0, 0, z + 18, 1.6, '#ff4fd8'); }]);
    if (a) both(s => L.push([9, s * 8, 4, () => { S.box(2, s * 8, 6, 5, 14, 5, BLK); barrel(S, 4 - c.rc, 13 + a * 1.6 - c.rc, s * 8, 17, 1.3 + a * .2, STEEL, a >= 3 ? 1 : 0, g5(a, PN[0]), PN[0]); }]));
    if (t) for (let i = 0; i < Math.min(4, t); i++) { const x = [-12, -12, 10, 10][i], y = [-10, 10, -12, 12][i]; L.push([x, y, 3, () => { const h = 22 + t * 2; S.tube([x, y, 8], [x, y, h], .8, STEEL); S.quad([[x, y, h], [x, y + (y > 0 ? 8 : -8), h - 2], [x, y + (y > 0 ? 7 : -7), h - 9], [x, y, h - 8]], g5(t, PN[2])); core(S, x, y, h + 1, 1.2, LITE); }]); }
    parts(S, L);
  };

  /* ----- depósito: a contêineres, b guindaste, c cofre ----- */
  D.supplydepot = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    const crate = (x, y, s, z, col, lc) => { S.box(x, y, s, s, z, s * .8, col); neon(S, [x - s / 2 + 1, y + s / 2 + .3, z + s * .42], [x + s / 2 - 1, y + s / 2 + .3, z + s * .42], lc, .9); };
    L.push([0, 0, 0, () => S.ngon(0, 0, 13.4, 4, 8, 2.4, BLK, { fixed: true })]);
    L.push([-6, -4, 2, () => { S.box(-6, -5, 15, 10, 10, 13, HULL); S.box(-6, -5, 17, 12, 23, 2.4, a >= 3 ? PN[0] : BLK); for (let i = 0; i < 3; i++) neon(S, [-11 + i * 4.4, .2, 14], [-11 + i * 4.4, .2, 20], i === 1 ? '#ff4fd8' : '#4af2ff', 1.2); }]);
    const spots = [[7, -4, 8], [-7, 8, 9], [5, 8, 8], [-4, 7, 6], [8, 3, 6]];
    spots.slice(0, 2 + Math.min(3, a)).forEach(([x, y, s], i) => L.push([x, y, 2 + (i > 2 ? 4 : 0), () => crate(x, y, s, i > 2 ? 17 : 10.4, i % 2 ? '#80692e' : HULL2, a ? g5(a, PN[0]) : n)]));
    L.push([10, -10, 6, () => { const h = 28 + b * 3; S.tube([10, -10, 9], [10, -10, h], 1.4 + b * .15, g5(b, b ? PN[1] : STEEL)); S.tube([10, -10, h], [-2 + c.rc, 4, h], 1.2, STEEL); S.tube([0, 2, h], [0, 2, h - 8], .5, LITE); S.box(0, 2, 5, 5, h - 13, 5, '#6a5a2c'); if (b >= 3) core(S, 10, -10, h + 2, 2, PN[1]); if (b >= 4) S.tube([10, -10, h], [14, -16, h - 2], 1.2, STEEL), S.ball(14, -16, h - 2, 3, HULL); }]);
    if (t) L.push([-12, 9, 5, () => { for (let i = 0; i < t; i++) S.cyl(-12, 10, 3.6, 10 + i * 3, 2.2, GOLD, '#fff0a0'); if (t >= 3) core(S, -12, 10, 14 + t * 3, 2, PN[2]); if (t >= 4) ringFlat(S, -12, 10, 12, 7, PN[2], 1); }]);
    parts(S, L);
  };

  /* ----- estase: a núcleo, b braços, c horizonte ----- */
  D.cryogen = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 12, 8, 8, 4, '#2c2866', { fixed: true }); ringFlat(S, 0, 0, 12.4, 9.4, n, 1.3); }]);
    const k = 3 + b;
    for (let i = 0; i < k; i++) { const an = i / k * TAU + .2, x = Math.cos(an) * 11, y = Math.sin(an) * 11; L.push([x, y, 2.5, () => { S.tube([x, y, 10], [x * 1.15, y * 1.15, 24 + b], 2, b >= 3 ? HULL2 : HULL); S.tube([x * 1.15, y * 1.15, 24 + b], [x * .55, y * .55, 33 + b * 1.6], 1.3, STEEL); core(S, x * .55, y * .55, 34 + b * 1.6, 1.6, b ? g5(b, PN[1]) : n); }]); }
    L.push([0, 0, 5, () => { const r = 6 + a * 1; halo(S, 0, 0, 24, r * 3, n); S.ball(0, 0, 23, r, a >= 3 ? '#5a2aa8' : '#8a5ae0'); core(S, 0, 0, 25, r * .42, g5(a, a ? PN[0] : LITE)); for (let i = 0; i < Math.floor(a / 2); i++) gem(S, 0, 0, 31 + a + i * 6, 2.6, 8, PN[0]); }]);
    L.push([0, 0, 8, () => { for (let i = 0; i < t; i++) { const g = S.g, p = S.P(0, 0, 23); g.save(); g.translate(p[0], p[1]); g.rotate(i * 1.25 - .5); g.beginPath(); g.ellipse(0, 0, 13 + i * 1.8, 4 + i * .5, 0, 0, TAU); g.lineWidth = 1.2; g.strokeStyle = g5(t, PN[2]); g.stroke(); g.restore(); } }]);
    parts(S, L);
  };

  /* ----- direcional: a canos, b rotor, c estabilizador ----- */
  D.dartgun = (S, c, a, b, t) => {
    const n = c.neon, len = 24 + a * 2, L = [];
    const feet = t >= 3 ? [[-14, -11], [-14, 11], [14, -8], [14, 8]] : [[-14, -10], [-14, 10], [14, 0]];
    feet.forEach(([x, y]) => L.push([x, y, 0, () => { S.tube([0, 0, 16], [x, y, 8.6], 1.8, t >= 2 ? g5(t, PN[2]) : STEEL); S.ball(x, y, 9, 2 + t * .2, BLK); }]));
    L.push([0, 0, 2, () => S.cyl(0, 0, 5, 12, 6, BLK)]);
    L.push([-4, 0, 4, () => { S.box(-5 - c.rc, 0, 15, 13, 18, 9, a >= 3 ? HULL2 : HULL); both(s => neon(S, [-11 - c.rc, s * 6.6, 22], [2 - c.rc, s * 6.6, 22], n, 1.2)); core(S, -7 - c.rc, 0, 30, 2.4, n); }]);
    L.push([14, 0, 5, () => { const cnt = 3 + b; for (let i = 0; i < cnt; i++) { const an = i / cnt * TAU, r = 3 + b * .25; barrel(S, 2 - c.rc, len - c.rc, Math.cos(an) * r, 22 + Math.sin(an) * r, 1 + a * .14, STEEL, 0, n, a ? g5(a, PN[0]) : BLK); } for (let i = 0; i <= Math.floor(b / 2); i++) S.tube([9 + i * 5 - c.rc, 0, 22], [11 + i * 5 - c.rc, 0, 22], 5 + b * .3, b ? g5(b, PN[1]) : HULL2); if (a >= 4) halo(S, len + 3 - c.rc, 0, 22, 9, PN[0]); }]);
    if (t) L.push([-10, 0, 8, () => { S.box(-12 - c.rc, 0, 5, 8 + t, 27, 3 + t * .6, BLK); for (let i = 0; i < t; i++) core(S, -12 - c.rc, -4 - t * .5 + i * 2.6, 32 + t * .6, 1, g5(t, PN[2])); if (t >= 4) mast(S, -13, 0, 42, PN[2], 2); }]);
    parts(S, L);
  };

  /* ----- domador: a sela de comando, b sinalizadores, c totem (o T-Rex anda solto) ----- */
  D.dino = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 12.4, 6, 8, 5, '#2f4a3a', { fixed: true }); ringFlat(S, 0, 0, 13.4, 9.6, n, 1); }]);
    L.push([-2, 0, 3, () => { S.box(-4, 0, 13, 13, 13, 11 + a, '#3a5646'); S.box(-4, 0, 16, 16, 24 + a, 2.6, a >= 3 ? g5(a, PN[0]) : BLK); S.quad([[2.8, -4, 16], [2.8, 4, 16], [2.8, 4, 22], [2.8, -4, 22]], '#ffb53a'); neon(S, [-10.6, 6.8, 18], [2, 6.8, 18], n, 1.1); }]);
    L.push([-4, 0, 7, () => { const z = 30 + a; S.ball(-5, 0, z, 4.6 + a * .5, '#d9d0b4'); S.tube([-3, 0, z], [5 + a, 0, z - 2], 2.4, '#d9d0b4'); core(S, -2, 2.4, z + 1.6, 1.2, a ? g5(a, PN[0]) : '#9dff3a'); for (let i = 0; i < 3; i++) S.tube([i * 2.6, 0, z - 3.4], [i * 2.6 + .6, 0, z - 6], .7, LITE); if (a >= 2) both(s => S.tube([-7, s * 3.4, z + 2], [-13 - a, s * (6 + a), z + 8 + a], 1.4, g5(a, '#e8dfc4'))); }]);
    for (let i = 0; i < b; i++) { const x = [9, 9, -12, -12, 12][i], y = [-10, 10, -10, 10, 0][i]; L.push([x, y, 2, () => { S.tube([x, y, 9], [x, y, 19 + b], 1.2, STEEL); core(S, x, y, 20 + b, 2, g5(b, PN[1])); halo(S, x, y, 24 + b, 6, PN[1]); }]); }
    if (t) L.push([-12, 0, 8, () => { const h = 28 + t * 3.4; S.tube([-13, 0, 8], [-13, 0, h], 1.6, '#6a4a2a'); for (let i = 0; i < t; i++) { const z = h - i * 4; both(s => S.tube([-13, 0, z], [-13, s * (7 - i * .6), z + 2.4], 1, '#e8dfc4')); } core(S, -13, 0, h + 2, 2.4, g5(t, PN[2])); }]);
    parts(S, L);
  };

  /* ----- usina de minas: a prensa, b esteira, c bobinas ----- */
  D.minefactory = (S, c, a, b, t) => {
    const n = c.neon, L = [];
    L.push([-5, 0, 1, () => { S.box(-5, 0, 17, 18, 8, 13, a >= 3 ? HULL2 : HULL); S.box(-5, 0, 19, 20, 21, 2.6, '#8a6a14'); for (let i = -7; i <= 7; i += 4.6) neon(S, [i - 5, 10.2, 22], [i - 3, 10.2, 23.6], GOLD, 1.4); }]);
    L.push([-6, -5, 5, () => { for (let i = 0; i < 1 + (a >= 2 ? 1 : 0) + (a >= 4 ? 1 : 0); i++) { const y = -5 + i * 6; S.cyl(-9, y, 2.8 + a * .15, 23, 9 + a * 1.6, HULL2, BLK); S.cyl(-9, y, 3.6, 30 + a * 1.6, 2, g5(a, a ? PN[0] : BLK)); } }]);
    L.push([3, 4, 6, () => { const bounce = Math.max(0, .8 - c.rec) * 4; S.tube([0, 3, 23], [0, 3, 30 + a + bounce], 1.6, STEEL); S.cyl(0, 3, 4.6 + a * .4, 30 + a + bounce, 3.4, a ? g5(a, PN[0]) : BLK); core(S, 0, 3, 35 + a + bounce, 1.8, '#ff3b5c'); }]);
    L.push([12, 0, 2, () => { const len = 13 + b * 1.6; S.box(len / 2 + 3, 0, len, 10, 8, 4, BLK); both(s => neon(S, [4, s * 5.2, 12], [3 + len, s * 5.2, 12], b ? g5(b, PN[1]) : n, 1)); for (let i = 0; i <= Math.min(3, b); i++) { const x = 6 + i * 4.4; S.cyl(x, 0, 2.8, 12, 2.6, STEEL, '#c23a4a'); core(S, x, 0, 16, .9, b >= 3 ? PN[1] : n); } }]);
    if (t) { const pts = [[-13, -12], [-13, 12], [8, -12], [8, 12]].slice(0, t >= 3 ? 4 : 2); pts.forEach(([x, y]) => L.push([x, y, 3, () => { const h = 18 + t * 2.6; S.tube([x, y, 8], [x, y, h], 1.2, STEEL); for (let i = 0; i < Math.min(4, t); i++) ringFlat(S, x, y, 13 + i * 3.4, 3.2, g5(t, PN[2]), 1); core(S, x, y, h + 1, 1.6, PN[2]); }])); }
    parts(S, L);
  };

  /* ----- portal: a arco, b cristais de fase, c âncoras ----- */
  D.portal = (S, c, a, b, t) => {
    const n = c.neon, R = 13 + a * 1.1, L = [];
    L.push([0, 0, 0, () => { S.ngon(0, 0, 13, 8, 8, 3, BLK, { fixed: true }); ringFlat(S, 0, 0, 11.4, 9, n, 1.2); }]);
    L.push([0, 0, 4, () => { const pts = []; for (let i = 0; i <= 12; i++) { const an = -.35 + (Math.PI + .7) * i / 12; pts.push([0, Math.cos(an) * R, 24 + Math.sin(an) * (R + 3)]); } for (let i = 0; i < 12; i++) S.tube(pts[i], pts[i + 1], 2.6 + a * .3, i % 2 ? (a >= 3 ? HULL2 : HULL) : (a >= 4 ? g5(a, PN[0]) : HULL2)); for (let i = 1; i < 12; i += 2) core(S, pts[i][0], pts[i][1], pts[i][2], 1.2 + a * .15, a ? g5(a, PN[0]) : n); halo(S, 0, 0, 24, R * 1.3, n); if (a >= 5) gem(S, 0, 0, 24 + R + 4, 3.4, 10, GOLD); }]);
    both(s => L.push([0, s * R, 1, () => { S.box(0, s * R, 8, 8, 8, 8 + a, BLK); core(S, 0, s * R, 18 + a, 2, '#4af2ff'); }]));
    for (let i = 0; i < b; i++) { const an = i / b * TAU + .6, x = Math.cos(an) * 17, y = Math.sin(an) * 17; L.push([x, y, 6, () => gem(S, x, y, 22 + (i % 2) * 9, 2.4 + b * .2, 9, g5(b, PN[1]))]); }
    if (t) { const pts = [[13, -9], [13, 9], [-13, -9], [-13, 9]].slice(0, t >= 3 ? 4 : 2); pts.forEach(([x, y]) => L.push([x, y, 2, () => { S.tube([x, y, 8], [x * .8, y * .8, 18 + t * 2], 1.4 + t * .15, STEEL); core(S, x * .8, y * .8, 19 + t * 2, 1.6, g5(t, PN[2])); neon(S, [x * .8, y * .8, 19 + t * 2], [0, y * .3, 24], PN[2], .4); }])); }
    parts(S, L);
  };

  /* pedestal: coroa giratória sobre três apoios; a cor da linha dominante marca a evolução */
  function base(S, g, o) {
    const col = o.tier >= 2 && o.dom >= 0 ? PN[o.dom] : o.neon;
    g.fillStyle = 'rgba(3,5,12,.5)'; g.beginPath(); g.ellipse(4, 7, 23, 14, 0, 0, TAU); g.fill();
    halo(S, 0, 0, 0, 24 + o.tier * 2, col);
    [[14, 10], [-14, 10], [0, -17]].sort((p, q) => p[1] - q[1]).forEach(([x, y]) => { S.box(x, y, 9, 8, -2, 5, BLK); neon(S, [x - 3, y + 4.1, 1], [x + 3, y + 4.1, 1], col, 1); });
    S.cyl(0, 0, 17, 0, 5, o.tier >= 4 ? HULL : BLK, o.tier >= 4 ? HULL2 : HULL);
    S.cyl(0, 0, 14, 5, 3, o.tier >= 3 ? HULL2 : HULL, '#39456a');
    ringFlat(S, 0, 0, 5.4, 16, col, 1.1 + o.tier * .2);
    if (o.tier >= 3) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; core(S, Math.cos(a) * 15.4, Math.sin(a) * 15.4, 6, .9, o.tier >= 5 ? GOLD : col); }
    if (o.tier >= 5) ringFlat(S, 0, 0, 8.2, 13.4, GOLD, 1.2);
  }

  art.mk2 = {
    has: k => !!D[k],
    base,
    body(S, c, key, paths) { D[key](S, c, Math.min(5, paths[0] || 0), Math.min(5, paths[1] || 0), Math.min(5, paths[2] || 0)); }
  };
})();
