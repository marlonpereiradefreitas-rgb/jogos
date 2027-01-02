/* Quarentena Z — o corpo de cada torre (bastião alto com detalhe próprio) e a Domadora de Feras.
 * Espaço local: centro do chão em (0,0), y negativo sobe. Tudo desenhado por código.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#080b12';
  const TH = () => root.QZ_THEMES;
  const mix = (hex, f) => { const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f); return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) + (t - ((n >> s) & 255)) * p).toString(16).padStart(2, '0')).join(''); };

  function kit(g) {
    const lg = (x0, y0, x1, y1, c) => { const r = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => r.addColorStop(i / (c.length - 1), v)); return r; };
    const ink = w => { g.lineWidth = w; g.strokeStyle = OUT; g.stroke(); };
    const poly = (pts, fill, w) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); if (w !== 0) ink(w || 1.2); };
    const blob = (fn, fill, w) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); if (w !== 0) ink(w || 1.3); };
    const oval = (x, y, rx, ry, fill, w) => { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); g.fillStyle = fill; g.fill(); if (w) ink(w); };
    const line = (pts, w, c) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    const rod = (x0, y0, x1, y1, w, c) => { line([[x0, y0], [x1, y1]], w + 1.8, OUT); line([[x0, y0], [x1, y1]], w, c); };
    const glow = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c + 'cc'); gr.addColorStop(1, c + '00'); oval(x, y, r, r, gr); };
    const lamp = (x, y, r, c) => { glow(x, y, r * 3.2, c); oval(x, y, r, r, c, .9); oval(x - r * .3, y - r * .3, r * .35, r * .35, '#ffffff'); };
    const tank = (x, y, r, h, c) => { poly([[x - r, y], [x - r, y - h], [x + r, y - h], [x + r, y]], lg(x - r, 0, x + r, 0, [mix(c, -.15), mix(c, .45), mix(c, -.45)])); oval(x, y - h, r, r * .5, mix(c, .35), 1); line([[x - r, y - h * .35], [x + r, y - h * .35]], 1.4, OUT); };
    const skull = (x, y, s, eye) => { blob(() => g.arc(x, y - s * .25, s, 0, TAU), lg(x - s, y - s, x + s, y + s, ['#f7f0da', '#b9ac8a']), 1); poly([[x - s * .55, y + s * .45], [x + s * .55, y + s * .45], [x + s * .35, y + s * 1.2], [x - s * .35, y + s * 1.2]], '#cfc3a2', .9); for (const d of [-1, 1]) { oval(x + d * s * .38, y - s * .2, s * .27, s * .3, OUT); if (eye) oval(x + d * s * .38, y - s * .2, s * .11, s * .11, eye); } };
    return { lg, ink, poly, blob, oval, line, rod, glow, lamp, tank, skull };
  }

  /* enfeite próprio de cada torre no corpo. h = altura, W = meia largura no chão, c = cor do tema */
  const DETAIL = {
    gunner(g, K, h, c) { for (let i = 0; i < 4; i++) K.blob(() => g.ellipse(-11 + i * 7.4, 6 - (i % 2), 4.6, 2.8, 0, 0, TAU), '#a8956a', 1); for (let i = 0; i < 7; i++) K.poly([[-14 + i * 1.4, -h + 5 + i * 2], [-11 + i * 1.4, -h + 4 + i * 2], [-9.6 + i * 1.4, -h + 7 + i * 2], [-12.6 + i * 1.4, -h + 8 + i * 2]], '#e8b652', .7); },
    sniper(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 17, 7, s * 9, -h, 2, '#59647e'); K.rod(s * 17, 7, s * -2, -h * .45, 1, '#8c99b8'); } K.rod(-13, -h * .35, 13, -h * .35, 1.4, '#8c99b8'); K.lamp(0, -h * .35, 2, c); },
    mortar(g, K, h, c) { for (const x of [-15, -10.5, 10.5, 15]) { K.poly([[x - 2.2, 6], [x - 2.2, -3], [x, -7.5], [x + 2.2, -3], [x + 2.2, 6]], K.lg(x - 2, 0, x + 2, 0, ['#8a6420', '#f6d27a', '#6a4a14']), .9); K.line([[x - 2.2, 1], [x + 2.2, 1]], 1.4, '#c0392b'); } },
    flame(g, K, h, c) { K.tank(-15, 7, 4.6, h + 6, '#c0431c'); K.tank(15, 7, 4.6, h + 6, '#c0431c'); K.line([[-15, -h - 1], [-8, -h - 5], [-4, -h]], 2.4, '#5a606c'); K.line([[15, -h - 1], [8, -h - 5], [4, -h]], 2.4, '#5a606c'); K.lamp(-15, -h * .5, 1.5, '#ffd23f'); K.lamp(15, -h * .5, 1.5, '#ffd23f'); },
    tesla(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 15, 6, s * 15, -h - 6, 2.4, '#8c99b8'); for (let i = 0; i < 4; i++) K.oval(s * 15, -i * (h / 4), 4.4 - i * .4, 1.8, '#d79a4a', .9); K.lamp(s * 15, -h - 9, 2.8, c); } K.line([[-15, -h - 9], [-7, -h - 3], [-2, -h - 12], [5, -h - 5], [15, -h - 9]], 1.1, '#e8f7ff'); },
    ice(g, K, h, c) { for (const [x, y, s] of [[-15, 7, 1], [14, 8, .85], [-9, 9, .55]]) K.poly([[x - 4 * s, y], [x - 2 * s, y - 13 * s], [x + s, y - 19 * s], [x + 4 * s, y - 9 * s], [x + 4 * s, y]], K.lg(x - 5, y - 18, x + 5, y, ['#ffffff', c, '#3a7aa8']), 1); for (let i = -10; i <= 10; i += 4) K.poly([[i - 1.6, -h + 2], [i + 1.6, -h + 2], [i, -h + 7 + (i % 8 ? 3 : 0)]], '#eafaff', .6); },
    poison(g, K, h, c) { for (const s of [-1, 1]) { K.tank(s * 15, 7, 4.8, h * .75, '#3c6a2a'); K.oval(s * 15, 7 - h * .75 - 5, 4.4, 4.4, c + 'dd', 1); K.oval(s * 15 - 1.4, 7 - h * .75 - 6.4, 1.3, 1.3, '#ffffff'); K.line([[s * 14, -h * .6], [s * 9, -h * .9]], 2.2, '#86a85a'); } K.blob(() => g.ellipse(4, 8, 6, 2.4, 0, 0, TAU), c, 1); },
    antitank(g, K, h, c) { for (const s of [-1, 1]) { K.poly([[s * 10, 10], [s * 20, 6], [s * 19, -h * .7], [s * 11, -h * .5]], K.lg(s * 10, 0, s * 20, 0, ['#8a7460', '#4a3a2a']), 1.2); for (const y of [4, -h * .4]) K.oval(s * 15, y, 1.2, 1.2, '#e8d8b8', .6); } K.line([[-16, 1], [-11, -2], [-16, -5]], 1.6, '#ffd23f'); },
    archer(g, K, h, c) { for (const s of [-1, 1]) K.rod(s * 14, 8, s * 11, -h, 2.6, '#7a5a34'); K.rod(-13, 4, 12, -h + 4, 1.4, '#9a7444'); K.rod(13, 4, -12, -h + 4, 1.4, '#9a7444'); K.poly([[12, 6], [19, 4], [17, -9], [11, -7]], '#6a3a1e', 1.1); for (let i = 0; i < 3; i++) { K.rod(13 + i * 2, -8, 14 + i * 3, -17, .7, '#d8c8a0'); K.poly([[13 + i * 3, -17], [16 + i * 3, -16], [14.6 + i * 3, -20]], c, .6); } },
    boomerang(g, K, h, c) { for (const [x, y, a] of [[-15, -2, .4], [15, -3, 2.6], [0, 7, 1.5]]) { g.save(); g.translate(x, y); g.rotate(a); K.blob(() => { g.moveTo(-8, 3); g.quadraticCurveTo(0, -8, 8, 3); g.quadraticCurveTo(0, -2, -8, 3); }, K.lg(-8, -6, 8, 3, ['#ffffff', c, '#1a6a60']), 1); g.restore(); } },
    engineer(g, K, h, c) { const gear = (x, y, r) => { const pts = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, q = i % 2 ? r : r * .74; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } K.poly(pts, K.lg(x - r, y - r, x + r, y + r, ['#ffe08a', '#a8761a']), 1); K.oval(x, y, r * .3, r * .3, '#2a2418', .8); }; gear(-14, 2, 7); gear(-9, -h * .55, 4.5); K.rod(13, 8, 17, -h * .7, 2, '#b8c2d4'); K.poly([[14, -h * .7], [15, -h * .7 - 6], [17, -h * .7 - 3], [19, -h * .7 - 6], [20, -h * .7]], '#d8e0ee', 1); },
    radar(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 12, -h * .3, s * 18, -h * .7, 1.6, '#8c99b8'); K.blob(() => g.ellipse(s * 18, -h * .8, 3.4, 6, s * .5, 0, TAU), K.lg(s * 14, -h, s * 22, -h * .6, ['#eef6ff', '#6a7a9a']), 1); K.lamp(s * 18, -h * .8, 1.2, c); } for (let i = -2; i <= 2; i++) K.lamp(i * 4.5, 3, .9, i % 2 ? c : '#ffffff'); },
    shotgun(g, K, h, c) { for (const x of [-16, -8, 8, 16]) { K.poly([[x - 4, 9], [x - 4, -4 - (Math.abs(x) > 10 ? 3 : 0)], [x, -8 - (Math.abs(x) > 10 ? 3 : 0)], [x + 4, -4 - (Math.abs(x) > 10 ? 3 : 0)], [x + 4, 9]], K.lg(x - 4, 0, x + 4, 0, ['#7a4444', '#c98080', '#4a2424']), 1.1); K.line([[x - 3, 1], [x + 3, 1]], 1.6, '#f2c230'); } },
    demolition(g, K, h, c) { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) K.tank(s * (12 + i * 3.4), 8 - (i === 1 ? 2 : 0), 1.9, 11, '#d03a2a'); K.line([[s * 11, 1], [s * 21, 1]], 2.2, '#2a2a2a'); K.line([[s * 15, -4], [s * 17, -10], [s * 13, -13]], 1, '#d8c8a0'); K.lamp(s * 13, -13, 1.4, '#ffd23f'); } },
    railgun(g, K, h, c) { for (const s of [-1, 1]) { K.poly([[s * 11, 8], [s * 19, 5], [s * 19, -h * .8], [s * 11, -h * .8 + 3]], K.lg(s * 11, 0, s * 19, 0, ['#3a4270', '#1c2244']), 1.2); for (let i = 0; i < 4; i++) K.line([[s * 12.5, 3 - i * h * .22], [s * 17.5, 1 - i * h * .22]], 1.6, c); K.lamp(s * 15, -h * .8 - 2, 1.8, c); } },
    medstation(g, K, h, c) { K.poly([[-17, -h + 5], [0, -h - 3], [17, -h + 5], [13, -h + 9], [0, -h + 3], [-13, -h + 9]], K.lg(-17, 0, 17, 0, ['#d8e8e8', '#ffffff', '#a8c0c0']), 1.2); K.oval(0, -h * .38, 6.4, 6.4, '#ffffff', 1.1); K.poly([[-1.8, -h * .38 - 5], [1.8, -h * .38 - 5], [1.8, -h * .38 - 1.8], [5, -h * .38 - 1.8], [5, -h * .38 + 1.8], [1.8, -h * .38 + 1.8], [1.8, -h * .38 + 5], [-1.8, -h * .38 + 5], [-1.8, -h * .38 + 1.8], [-5, -h * .38 + 1.8], [-5, -h * .38 - 1.8], [-1.8, -h * .38 - 1.8]], '#e0344a', .8); },
    acid(g, K, h, c) { for (const [x, y] of [[-15, 8], [-10, 10], [15, 8]]) { K.tank(x, y, 3.8, 10, '#5c642a'); K.oval(x, y - 10, 2.4, 1.2, c); } K.blob(() => { g.moveTo(-6, -h + 4); g.quadraticCurveTo(-2, -h + 16, 0, -h + 5); g.quadraticCurveTo(3, -h + 11, 6, -h + 4); }, c, .8); K.blob(() => g.ellipse(5, 9, 7, 2.6, 0, 0, TAU), c, .9); },
    beacon(g, K, h, c) { for (let i = 0; i < 3; i++) K.poly([[-12 + i, 4 - i * h * .34], [12 - i, 4 - i * h * .34], [11.4 - i, -h * .14 - i * h * .34], [-11.4 + i, -h * .14 - i * h * .34]], K.lg(-12, 0, 12, 0, ['#c0392b', '#ff7a5a', '#7a1c14']), .9); for (const s of [-1, 1]) { K.rod(s * 17, 6, s * 17, -h, 1.4, '#c9a44a'); K.poly([[s * 17, -h], [s * 17 + s * 9, -h + 3], [s * 17, -h + 7]], c, 1); } },
    supplydepot(g, K, h, c) { const crate = (x, y, s) => { K.poly([[x - s, y], [x - s, y - s * 1.5], [x + s, y - s * 1.5], [x + s, y]], K.lg(x - s, 0, x + s, 0, ['#c89a54', '#7a5a2a']), 1); K.line([[x - s, y], [x + s, y - s * 1.5]], .9, OUT); }; crate(-14, 9, 5); crate(-13, 1, 3.8); crate(15, 9, 4.6); for (const [x, y] of [[8, 10], [11, 8], [5, 11]]) K.oval(x, y, 3, 1.9, '#ffd24a', .9); },
    cryogen(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 16, 8, s * 16, -h - 4, 1.6, '#b9a8e8'); K.poly([[s * 16 - 4, -h + 2], [s * 16 + 4, -h + 2], [s * 16 - 4, -h + 14], [s * 16 + 4, -h + 14]], c + 'bb', 1); K.lamp(s * 16, -h - 6, 2, c); } g.beginPath(); g.ellipse(0, -h * .45, 18, 6, 0, 0, Math.PI); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); },
    nanomed(g, K, h, c) { const hex = (x, y, r) => { const pts = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } K.poly(pts, K.lg(x - r, y - r, x + r, y + r, ['#e8fff0', c, '#1f6a3a']), 1); }; for (const s of [-1, 1]) { hex(s * 15, 4, 5); hex(s * 17, -5, 3.6); hex(s * 12, -h * .75, 3); } },
    dartgun(g, K, h, c) { for (const s of [-1, 1]) { K.poly([[s * 10, 6], [s * 19, 3], [s * 19, -h * .65], [s * 10, -h * .65 + 3]], K.lg(s * 10, 0, s * 19, 0, ['#5a7aa0', '#2a4060']), 1.2); for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { K.oval(s * (12.5 + i * 4), -r * 5.2 + 1 - i, 1.6, 1.6, OUT); K.oval(s * (12.5 + i * 4), -r * 5.2 + 1 - i, .8, .8, c); } } },
    minefactory(g, K, h, c) { K.tank(-15, 6, 4, h + 10, '#6a6458'); for (let i = 0; i < 3; i++) K.oval(-15 - i * 2.4, -h - 9 - i * 5, 3 + i, 2.4 + i * .8, 'rgba(190,190,200,' + (.5 - i * .13) + ')'); K.poly([[6, 6], [21, 10], [21, 13], [6, 9]], '#3a3a42', 1); for (const x of [10, 16.5]) { K.oval(x, 6.5 + (x - 10) * .27, 3, 2, '#5a606c', 1); K.lamp(x, 5 + (x - 10) * .27, .8, '#ff3b3b'); } },
    portal(g, K, h, c) { for (const [x, y, s] of [[-17, 6, 1], [17, 6, 1], [-11, 11, .7], [11, 11, .7]]) { K.poly([[x - 3.4 * s, y], [x - 2.6 * s, y - 15 * s], [x, y - 19 * s], [x + 2.6 * s, y - 15 * s], [x + 3.4 * s, y]], K.lg(x - 3, y - 18, x + 3, y, ['#6a5290', '#2a1a48']), 1); K.line([[x, y - 14 * s], [x - s, y - 9 * s], [x + s, y - 5 * s]], 1.1, c); K.glow(x, y - 9 * s, 6 * s, c); } }
  };

  /* bastião comum: três faces em perspectiva, cinta, ameias e seteiras; depois o detalhe da torre */
  function height(tier) { return 12 + Math.min(5, tier) * 2.2; }
  function body(g, key, tier) {
    const t = TH().get(key), K = kit(g), h = height(tier), c = t.c1, st = t.c2, gold = tier >= 5;
    g.save(); g.lineJoin = 'round';
    const b = 15, u = 12 + (tier >= 3 ? .8 : 0), trim = gold ? '#ffd84a' : c;
    const faces = [[[-b, 0], [-b * .5, 6], [-u * .5, -h + 4], [-u, -h]], [[-b * .5, 6], [b * .5, 6], [u * .5, -h + 4], [-u * .5, -h + 4]], [[b * .5, 6], [b, 0], [u, -h], [u * .5, -h + 4]]];
    faces.forEach((f, i) => K.poly(f, K.lg(0, -h, 0, 6, [mix(st, [.42, .22, -.12][i]), mix(st, [.08, -.12, -.42][i])]), 1.4));
    // fiadas e seteiras acesas
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .9;
    for (const q of [.34, .68]) { const y = -h * q, w = b + (u - b) * q; g.beginPath(); g.moveTo(-w, y); g.lineTo(-w * .5, y + 5); g.lineTo(w * .5, y + 5); g.lineTo(w, y); g.stroke(); }
    for (const x of [-10.4, 0, 10.4]) { const y = -h * .5 + (x ? 1.5 : 4); K.glow(x, y, 6, c); K.poly([[x - 1.5, y + 4], [x - 1.5, y - 2], [x, y - 4], [x + 1.5, y - 2], [x + 1.5, y + 4]], mix(c, .5), .8); }
    // cinta de baixo e coroamento
    K.line([[-b, 0], [-b * .5, 6], [b * .5, 6], [b, 0]], 2.6, mix(st, -.5));
    const top = [[-u - 2.5, -h - 1], [-u * .55, -h - 6], [u * .55, -h - 6], [u + 2.5, -h - 1], [u * .55, -h + 5], [-u * .55, -h + 5]];
    K.poly(top.map(p => [p[0], p[1] + 3]), mix(st, -.4), 1.2);
    K.poly(top, K.lg(-u, -h - 6, u, -h + 5, [mix(st, .55), mix(st, .1)]), 1.3);
    K.line([top[3], top[4], top[5], top[0]], 1.8, trim);
    if (tier >= 2) for (const [x, y] of [[-u - 1.5, -h], [u + 1.5, -h], [-u * .55, -h + 4.6], [u * .55, -h + 4.6]]) K.poly([[x - 2, y + 2], [x - 2, y - 3.4], [x, y - 5.4], [x + 2, y - 3.4], [x + 2, y + 2]], mix(st, .4), 1);
    if (tier >= 4) { K.poly([[-4.6, -h + 7], [4.6, -h + 7], [4.6, -h + 17], [0, -h + 21], [-4.6, -h + 17]], mix(c, -.5), 1); TH().glyph(g, t.el, 0, -h + 13, 4.2, trim); }
    if (DETAIL[key]) DETAIL[key](g, K, h, c);
    g.restore();
  }

  /* ---------- a Domadora de Feras ---------- */
  function rock(g, K, w, h, c1, c2) {
    K.blob(() => { g.moveTo(-w, 6); g.lineTo(-w * .82, -h * .5); g.lineTo(-w * .45, -h); g.lineTo(w * .4, -h * 1.06); g.lineTo(w * .85, -h * .45); g.lineTo(w, 6); g.quadraticCurveTo(0, 14, -w, 6); }, K.lg(-w, -h, w, 8, [c1, c2]), 1.5);
    K.line([[-w * .45, -h], [-w * .28, -h * .45], [-w * .5, 3]], 1, 'rgba(0,0,0,.35)'); K.line([[w * .4, -h], [w * .22, -h * .55], [w * .45, 4]], 1, 'rgba(0,0,0,.35)');
  }
  /* a guerreira, olhando para +x. o = {tier, col, rec, dread} */
  function huntress(g, K, o) {
    const n = o.tier, col = o.col, D = o.dread;
    const armor = D ? ['#4a1018', '#12050a'] : n >= 5 ? ['#fff0b0', '#9a6a10'] : n >= 3 ? ['#c9d4e8', '#46526a'] : ['#b9793c', '#5a3416'];
    const trim = D ? '#ff2a3a' : n >= 5 ? '#fff7c8' : '#ffd24a', skin = D ? '#c9b8c0' : '#d99a6c';
    // capa de pele ao vento
    K.blob(() => { g.moveTo(-3, -27); g.bezierCurveTo(-13, -24, -14, -10, -18 - n * .7, 1); g.lineTo(-13, -2); g.lineTo(-12, 3); g.lineTo(-7, -2); g.lineTo(-4, 2); g.quadraticCurveTo(-2, -12, 3, -26); }, K.lg(-18, -27, 0, 3, D ? ['#6a0a14', '#170205'] : n >= 4 ? ['#8a1c2c', '#2a050c'] : ['#6a4a2a', '#2a1a0c']), 1.3);
    // pernas e botas
    K.rod(-2.5, -13, -4, -1, 3.4, mix(armor[1], .1)); K.rod(2.5, -13, 5, -1, 3.4, armor[1]);
    for (const x of [-4.4, 5.4]) K.poly([[x - 2.4, -5], [x + 2, -5], [x + 4.4, .8], [x - 2.4, .8]], K.lg(x - 2, -5, x + 3, 1, armor), 1);
    // saiote, tronco e couraça
    K.poly([[-5.6, -15], [5.6, -15], [7, -9], [2, -11], [0, -7], [-2, -11], [-7, -9]], K.lg(-6, -15, 6, -8, [mix(armor[1], .25), armor[1]]), 1.1);
    K.blob(() => { g.moveTo(-4.4, -15); g.quadraticCurveTo(-6.4, -22, -5.6, -26); g.lineTo(5.8, -26); g.quadraticCurveTo(6.4, -21, 4.4, -15); }, K.lg(-6, -26, 6, -15, armor), 1.3);
    K.line([[-4.6, -16], [4.6, -16]], 2, trim); K.poly([[-2.4, -24], [2.8, -24], [.4, -19]], D ? '#ff2a3a' : col, .8);
    // braço de trás com chicote enrolado
    K.rod(-5, -24, -10, -17, 2.4, skin); g.beginPath(); g.ellipse(-11, -13, 3.6, 4.6, .3, 0, TAU); g.lineWidth = 2.6; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 1.4; g.strokeStyle = D ? '#ff2a3a' : '#a8682a'; g.stroke();
    // ombreiras
    for (const s of [-1, 1]) {
      K.blob(() => g.ellipse(s * 6.2, -25.4, 3.8 + (n >= 3 ? .9 : 0), 3.1, s * .3, 0, TAU), K.lg(s * 3, -29, s * 10, -22, armor), 1.1);
      if (n >= 2 || D) K.poly([[s * 7, -27], [s * (11 + n * .9), -31 - n * 1.1], [s * 10, -25]], K.lg(0, -34, 0, -25, ['#fff8e4', '#a89470']), 1);
    }
    // cabelo, rosto
    K.blob(() => { g.moveTo(-4.4, -33); g.bezierCurveTo(-9, -31, -8, -24, -11, -19); g.quadraticCurveTo(-5, -21, -3, -27); }, D ? '#e8e0f0' : '#8a2a18', 1);
    K.oval(.4, -31.4, 4.6, 4.9, K.lg(-4, -36, 5, -27, [mix(skin, .22), skin]), 1.2);
    K.blob(() => { g.moveTo(-4.6, -31); g.quadraticCurveTo(-5.4, -38.4, 1, -37.4); g.quadraticCurveTo(5.8, -36.6, 5, -32.6); g.quadraticCurveTo(1.4, -35.6, -1.4, -33.4); g.quadraticCurveTo(-3, -31, -4.6, -31); }, D ? '#e8e0f0' : '#a8361c', 1);
    for (const x of [1.4, 4]) { if (D) K.glow(x, -31.4, 3.4, '#ff1a2a'); K.oval(x, -31.4, .85, .7, D ? '#ff2a3a' : OUT); }
    K.line([[.4, -29.8], [1.8, -28.6]], .8, '#c0392b');
    // diadema: chifres que crescem
    const horn = (s, len) => K.blob(() => { g.moveTo(s * 2.6, -35.6); g.quadraticCurveTo(s * (6 + len * .45), -38 - len * .35, s * (4.5 + len * .5), -40 - len); g.quadraticCurveTo(s * (3 + len * .15), -39 - len * .3, s * .6, -36.4); }, K.lg(0, -36, s * 6, -40 - len, D ? ['#3a0a10', '#ff5a4a'] : ['#8a744a', '#fff8e4']), 1);
    const len = D ? 15 : 2 + n * 1.5; horn(-1, len); horn(1, len);
    K.poly([[-3.4, -35.4], [0, -39 - (n >= 5 || D ? 4 : 0)], [3.4, -35.4]], K.lg(0, -42, 0, -35, ['#fff3a0', '#b8860b']), .9); K.oval(0, -36.6, 1.1, 1.1, D ? '#ff2a3a' : col);
    // cajado-lança erguido, com a pedra da fera
    const lift = (o.rec || 0) * 4;
    K.rod(5.5, -23, 11.5, -21 - lift, 2.6, skin);
    K.rod(10.4, -3, 13.6, -45 - lift, 1.7, D ? '#1c0a10' : '#7a5230');
    K.skull(13.7, -46 - lift, D ? 3.6 : 2.6, D ? '#ff2a3a' : null);
    for (const s of [-1, 1]) K.blob(() => { g.moveTo(13.7, -49 - lift); g.quadraticCurveTo(13.7 + s * 8, -52 - lift, 13.7 + s * 6, -60 - n - lift); g.quadraticCurveTo(13.7 + s * 3, -54 - lift, 13.7, -52 - lift); }, K.lg(13, -49, 13 + s * 6, -60, ['#8a744a', '#fff8e4']), 1);
    K.lamp(13.9, -55.5 - lift, 2.4 + n * .15, D ? '#ff2a3a' : col);
    K.oval(11.8, -21 - lift, 2, 2, skin, 1);
  }
  /* torre da domadora: rochedo com presas e estandarte; ela no alto. o = {tier, col, ang, rec} */
  function tamer(g, o) {
    const K = kit(g), n = Math.min(5, o.tier || 0), col = o.col || '#ff9a3c', face = Math.cos(o.ang || 0) >= 0 ? 1 : -1, h = 11 + n * 1.8;
    g.save(); g.lineJoin = 'round';
    // estandarte atrás
    if (n >= 1) for (const s of n >= 3 ? [-1, 1] : [-face]) { K.rod(s * 15, -2, s * 15, -44 - n * 2, 1.4, '#c9a44a'); K.poly([[s * 15, -44 - n * 2], [s * 27, -41 - n * 2], [s * 23, -35 - n * 2], [s * 27, -29 - n * 2], [s * 15, -31 - n * 2]], K.lg(s * 15, -44, s * 27, -30, [mix(col, -.2), mix(col, -.62)]), 1.1); TH().glyph(g, 'nature', s * 20, -37 - n * 2, 3.4, '#ffe9b0'); }
    rock(g, K, 18, h, '#a89a86', '#3e352a');
    // presas gigantes abraçando o rochedo
    for (const s of [-1, 1]) K.blob(() => { g.moveTo(s * 13, 8); g.quadraticCurveTo(s * (25 + n), -h * .2, s * (19 + n), -h - 8 - n * 2); g.quadraticCurveTo(s * 19, -h * .35, s * 9, 7); }, K.lg(s * 8, 8, s * 24, -h - 8, ['#8a744a', '#fff8e4']), 1.3);
    K.skull(0, -h * .38, 4.4 + n * .3, n >= 3 ? col : null);
    g.save(); g.translate(0, -h + 1); g.scale(face * 1.02, 1.02); huntress(g, K, { tier: n, col, rec: o.rec, dread: false }); g.restore();
    g.restore();
  }
  /* ascensão: a Rainha das Feras no trono de crânios, com asas de osso */
  function queen(g, o) {
    const K = kit(g), face = Math.cos(o.ang || 0) >= 0 ? 1 : -1, col = '#ff2a3a';
    g.save(); g.lineJoin = 'round';
    K.glow(0, -44, 58, '#7a0010');
    // asas de ossos com membrana
    for (const s of [-1, 1]) {
      K.blob(() => { g.moveTo(s * 6, -34); g.quadraticCurveTo(s * 30, -96, s * 68, -84); g.quadraticCurveTo(s * 54, -72, s * 62, -56); g.quadraticCurveTo(s * 46, -58, s * 48, -38); g.quadraticCurveTo(s * 32, -46, s * 30, -24); g.quadraticCurveTo(s * 18, -34, s * 6, -24); }, K.lg(0, -20, s * 60, -90, ['#1a0208', '#6a0a18', '#2a0208']), 2);
      for (const [x, y] of [[68, -84], [62, -56], [48, -38], [30, -24]]) K.line([[s * 6, -34], [s * x * .55, y - 14], [s * x, y]], 2.4, '#d8cdb0');
      K.poly([[s * 28, -70], [s * 34, -90], [s * 38, -72]], '#e8dfc4', 1.2);
    }
    // obeliscos de espinhos
    for (const s of [-1, 1]) { K.poly([[s * 28, 12], [s * 33, -22], [s * 36, -44], [s * 40, -20], [s * 44, 12]], K.lg(s * 28, -44, s * 44, 12, ['#5a2a30', '#14060a']), 1.6); K.skull(s * 36, -48, 5, col); }
    rock(g, K, 29, 20, '#5a4448', '#12080a');
    // pilha de crânios
    for (const [x, y, s] of [[-19, 2, 5], [19, 2, 5], [-9, 6, 5.6], [9, 6, 5.6], [0, 0, 7.4], [-12, -9, 4.2], [12, -9, 4.2]]) K.skull(x, y, s, col);
    // presas imensas
    for (const s of [-1, 1]) K.blob(() => { g.moveTo(s * 20, 12); g.quadraticCurveTo(s * 46, -8, s * 30, -46); g.quadraticCurveTo(s * 32, -12, s * 13, 10); }, K.lg(s * 12, 12, s * 34, -46, ['#6a5636', '#fff4d8']), 1.6);
    K.glow(0, -46, 30, '#ff3a2a'); K.glow(0, -46, 30, '#ff3a2a');
    g.save(); g.translate(0, -19); g.scale(face * 1.32, 1.32); huntress(g, K, { tier: 5, col, rec: o.rec, dread: true }); g.restore();
    g.restore();
  }

  const api = { body, height, tamer, queen };
  root.QZ_FORGE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
