/* Quarentena Z — os apetrechos de cada tropa e a Domadora de Feras.
 * Espaço local: centro do chão em (0,0), y negativo sobe. Tudo desenhado por código.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#080b12';
  const TH = () => root.QZ_THEMES;
  const mix = (hex, f) => { const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f); return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) + (t - ((n >> s) & 255)) * p).toString(16).padStart(2, '0')).join(''); };

  function kit(g) {
    const lg = (x0, y0, x1, y1, c) => { const r = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => r.addColorStop(i / (c.length - 1), v)); return r; };
    const ink = w => { g.lineWidth = Math.min(.6, w * .4); g.strokeStyle = 'rgba(8,8,10,.5)'; g.stroke(); };
    const poly = (pts, fill, w) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); if (w !== 0) ink(w || 1.2); };
    const blob = (fn, fill, w) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); if (w !== 0) ink(w || 1.3); };
    const oval = (x, y, rx, ry, fill, w) => { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); g.fillStyle = fill; g.fill(); if (w) ink(w); };
    const line = (pts, w, c) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    const rod = (x0, y0, x1, y1, w, c) => { line([[x0, y0], [x1, y1]], w + .6, 'rgba(8,8,10,.55)'); line([[x0, y0], [x1, y1]], w, c); };
    const glow = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c + 'cc'); gr.addColorStop(1, c + '00'); oval(x, y, r, r, gr); };
    const lamp = (x, y, r, c) => { glow(x, y, r * 3.2, c); oval(x, y, r, r, c, .9); oval(x - r * .3, y - r * .3, r * .35, r * .35, '#ffffff'); };
    const tank = (x, y, r, h, c) => { poly([[x - r, y], [x - r, y - h], [x + r, y - h], [x + r, y]], lg(x - r, 0, x + r, 0, [mix(c, -.15), mix(c, .45), mix(c, -.45)])); oval(x, y - h, r, r * .5, mix(c, .35), 1); line([[x - r, y - h * .35], [x + r, y - h * .35]], 1.4, OUT); };
    const skull = (x, y, s, eye) => { blob(() => g.arc(x, y - s * .25, s, 0, TAU), lg(x - s, y - s, x + s, y + s, ['#f7f0da', '#b9ac8a']), 1); poly([[x - s * .55, y + s * .45], [x + s * .55, y + s * .45], [x + s * .35, y + s * 1.2], [x - s * .35, y + s * 1.2]], '#cfc3a2', .9); for (const d of [-1, 1]) { oval(x + d * s * .38, y - s * .2, s * .27, s * .3, OUT); if (eye) oval(x + d * s * .38, y - s * .2, s * .11, s * .11, eye); } };
    return { lg, ink, poly, blob, oval, line, rod, glow, lamp, tank, skull };
  }

  /* apetrechos de cada tropa, no chão. h = altura deles, c = cor do tema */
  const DETAIL = {
    gunner(g, K, h, c) { for (let i = 0; i < 4; i++) K.blob(() => g.ellipse(-11 + i * 7.4, 6 - (i % 2), 4.6, 2.8, 0, 0, TAU), '#a8956a', 1); for (let i = 0; i < 7; i++) K.oval(9 + i * 1.9, 9 - (i % 3), 1.5, 1.1, '#e8b652', .6); },
    sniper(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 17, 7, s * 9, -h, 2, '#59647e'); K.rod(s * 17, 7, s * -2, -h * .45, 1, '#8c99b8'); } K.rod(-13, -h * .35, 13, -h * .35, 1.4, '#8c99b8'); K.lamp(0, -h * .35, 2, c); },
    mortar(g, K, h, c) { for (const x of [-15, -10.5, 10.5, 15]) { K.poly([[x - 2.2, 6], [x - 2.2, -3], [x, -7.5], [x + 2.2, -3], [x + 2.2, 6]], K.lg(x - 2, 0, x + 2, 0, ['#8a6420', '#f6d27a', '#6a4a14']), .9); K.line([[x - 2.2, 1], [x + 2.2, 1]], 1.4, '#c0392b'); } },
    flame(g, K, h, c) { K.tank(-15, 7, 4.6, h + 6, '#c0431c'); K.tank(15, 7, 4.6, h + 6, '#c0431c'); K.line([[-15, -h - 1], [-8, -h - 5], [-4, -h]], 2.4, '#5a606c'); K.line([[15, -h - 1], [8, -h - 5], [4, -h]], 2.4, '#5a606c'); K.lamp(-15, -h * .5, 1.5, '#ffd23f'); K.lamp(15, -h * .5, 1.5, '#ffd23f'); },
    tesla(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 15, 6, s * 15, -h - 6, 2.4, '#8c99b8'); for (let i = 0; i < 4; i++) K.oval(s * 15, -i * (h / 4), 4.4 - i * .4, 1.8, '#d79a4a', .9); K.lamp(s * 15, -h - 9, 2.8, c); } K.line([[-15, -h - 9], [-7, -h - 3], [-2, -h - 12], [5, -h - 5], [15, -h - 9]], 1.1, '#e8f7ff'); },
    ice(g, K, h, c) { for (const [x, y, s] of [[-15, 7, 1], [14, 8, .85], [-9, 9, .55]]) K.poly([[x - 4 * s, y], [x - 2 * s, y - 13 * s], [x + s, y - 19 * s], [x + 4 * s, y - 9 * s], [x + 4 * s, y]], K.lg(x - 5, y - 18, x + 5, y, ['#ffffff', c, '#3a7aa8']), 1); },
    poison(g, K, h, c) { for (const s of [-1, 1]) { K.tank(s * 15, 7, 4.8, h * .75, '#3c6a2a'); K.oval(s * 15, 7 - h * .75 - 5, 4.4, 4.4, c + 'dd', 1); K.oval(s * 15 - 1.4, 7 - h * .75 - 6.4, 1.3, 1.3, '#ffffff'); K.line([[s * 14, -h * .6], [s * 9, -h * .9]], 2.2, '#86a85a'); } K.blob(() => g.ellipse(4, 8, 6, 2.4, 0, 0, TAU), c, 1); },
    antitank(g, K, h, c) { for (const s of [-1, 1]) { K.poly([[s * 10, 10], [s * 20, 6], [s * 19, -h * .7], [s * 11, -h * .5]], K.lg(s * 10, 0, s * 20, 0, ['#8a7460', '#4a3a2a']), 1.2); for (const y of [4, -h * .4]) K.oval(s * 15, y, 1.2, 1.2, '#e8d8b8', .6); } K.line([[-16, 1], [-11, -2], [-16, -5]], 1.6, '#ffd23f'); },
    archer(g, K, h, c) { for (const s of [-1, 1]) K.rod(s * 14, 8, s * 11, -h, 2.6, '#7a5a34'); K.rod(-13, 4, 12, -h + 4, 1.4, '#9a7444'); K.rod(13, 4, -12, -h + 4, 1.4, '#9a7444'); K.poly([[12, 6], [19, 4], [17, -9], [11, -7]], '#6a3a1e', 1.1); for (let i = 0; i < 3; i++) { K.rod(13 + i * 2, -8, 14 + i * 3, -17, .7, '#d8c8a0'); K.poly([[13 + i * 3, -17], [16 + i * 3, -16], [14.6 + i * 3, -20]], c, .6); } },
    boomerang(g, K, h, c) { for (const [x, y, a] of [[-15, -2, .4], [15, -3, 2.6], [0, 7, 1.5]]) { g.save(); g.translate(x, y); g.rotate(a); K.blob(() => { g.moveTo(-8, 3); g.quadraticCurveTo(0, -8, 8, 3); g.quadraticCurveTo(0, -2, -8, 3); }, K.lg(-8, -6, 8, 3, ['#ffffff', c, '#1a6a60']), 1); g.restore(); } },
    engineer(g, K, h, c) { const gear = (x, y, r) => { const pts = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, q = i % 2 ? r : r * .74; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } K.poly(pts, K.lg(x - r, y - r, x + r, y + r, ['#ffe08a', '#a8761a']), 1); K.oval(x, y, r * .3, r * .3, '#2a2418', .8); }; gear(-14, 2, 7); gear(-9, -h * .55, 4.5); K.rod(13, 8, 17, -h * .7, 2, '#b8c2d4'); K.poly([[14, -h * .7], [15, -h * .7 - 6], [17, -h * .7 - 3], [19, -h * .7 - 6], [20, -h * .7]], '#d8e0ee', 1); },
    radar(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 12, -h * .3, s * 18, -h * .7, 1.6, '#8c99b8'); K.blob(() => g.ellipse(s * 18, -h * .8, 3.4, 6, s * .5, 0, TAU), K.lg(s * 14, -h, s * 22, -h * .6, ['#eef6ff', '#6a7a9a']), 1); K.lamp(s * 18, -h * .8, 1.2, c); } for (let i = -2; i <= 2; i++) K.lamp(i * 4.5, 3, .9, i % 2 ? c : '#ffffff'); },
    shotgun(g, K, h, c) { for (const x of [-16, -8, 8, 16]) { K.poly([[x - 4, 9], [x - 4, -4 - (Math.abs(x) > 10 ? 3 : 0)], [x, -8 - (Math.abs(x) > 10 ? 3 : 0)], [x + 4, -4 - (Math.abs(x) > 10 ? 3 : 0)], [x + 4, 9]], K.lg(x - 4, 0, x + 4, 0, ['#7a4444', '#c98080', '#4a2424']), 1.1); K.line([[x - 3, 1], [x + 3, 1]], 1.6, '#f2c230'); } },
    demolition(g, K, h, c) { for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) K.tank(s * (12 + i * 3.4), 8 - (i === 1 ? 2 : 0), 1.9, 11, '#d03a2a'); K.line([[s * 11, 1], [s * 21, 1]], 2.2, '#2a2a2a'); K.line([[s * 15, -4], [s * 17, -10], [s * 13, -13]], 1, '#d8c8a0'); K.lamp(s * 13, -13, 1.4, '#ffd23f'); } },
    railgun(g, K, h, c) { for (const s of [-1, 1]) { K.poly([[s * 11, 8], [s * 19, 5], [s * 19, -h * .8], [s * 11, -h * .8 + 3]], K.lg(s * 11, 0, s * 19, 0, ['#3a4270', '#1c2244']), 1.2); for (let i = 0; i < 4; i++) K.line([[s * 12.5, 3 - i * h * .22], [s * 17.5, 1 - i * h * .22]], 1.6, c); K.lamp(s * 15, -h * .8 - 2, 1.8, c); } },
    medstation(g, K, h, c) { g.translate(-15, h * .38 + 2); K.oval(0, -h * .38, 6.4, 6.4, '#ffffff', 1.1); K.poly([[-1.8, -h * .38 - 5], [1.8, -h * .38 - 5], [1.8, -h * .38 - 1.8], [5, -h * .38 - 1.8], [5, -h * .38 + 1.8], [1.8, -h * .38 + 1.8], [1.8, -h * .38 + 5], [-1.8, -h * .38 + 5], [-1.8, -h * .38 + 1.8], [-5, -h * .38 + 1.8], [-5, -h * .38 - 1.8], [-1.8, -h * .38 - 1.8]], '#e0344a', .8); },
    acid(g, K, h, c) { for (const [x, y] of [[-15, 8], [-10, 10], [15, 8]]) { K.tank(x, y, 3.8, 10, '#5c642a'); K.oval(x, y - 10, 2.4, 1.2, c); } K.blob(() => g.ellipse(5, 9, 7, 2.6, 0, 0, TAU), c, .9); },
    beacon(g, K, h, c) { for (let i = 0; i < 3; i++) K.poly([[-12 + i, 4 - i * h * .34], [12 - i, 4 - i * h * .34], [11.4 - i, -h * .14 - i * h * .34], [-11.4 + i, -h * .14 - i * h * .34]], K.lg(-12, 0, 12, 0, ['#c0392b', '#ff7a5a', '#7a1c14']), .9); for (const s of [-1, 1]) { K.rod(s * 17, 6, s * 17, -h, 1.4, '#c9a44a'); K.poly([[s * 17, -h], [s * 17 + s * 9, -h + 3], [s * 17, -h + 7]], c, 1); } },
    supplydepot(g, K, h, c) { const crate = (x, y, s) => { K.poly([[x - s, y], [x - s, y - s * 1.5], [x + s, y - s * 1.5], [x + s, y]], K.lg(x - s, 0, x + s, 0, ['#c89a54', '#7a5a2a']), 1); K.line([[x - s, y], [x + s, y - s * 1.5]], .9, OUT); }; crate(-14, 9, 5); crate(-13, 1, 3.8); crate(15, 9, 4.6); for (const [x, y] of [[8, 10], [11, 8], [5, 11]]) K.oval(x, y, 3, 1.9, '#ffd24a', .9); },
    cryogen(g, K, h, c) { for (const s of [-1, 1]) { K.rod(s * 16, 8, s * 16, -h - 4, 1.6, '#b9a8e8'); K.poly([[s * 16 - 4, -h + 2], [s * 16 + 4, -h + 2], [s * 16 - 4, -h + 14], [s * 16 + 4, -h + 14]], c + 'bb', 1); K.lamp(s * 16, -h - 6, 2, c); } g.beginPath(); g.ellipse(0, -h * .45, 18, 6, 0, 0, Math.PI); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); },
    nanomed(g, K, h, c) { const hex = (x, y, r) => { const pts = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } K.poly(pts, K.lg(x - r, y - r, x + r, y + r, ['#e8fff0', c, '#1f6a3a']), 1); }; for (const s of [-1, 1]) { hex(s * 15, 4, 5); hex(s * 17, -5, 3.6); hex(s * 12, -h * .75, 3); } },
    dartgun(g, K, h, c) { for (const s of [-1, 1]) { K.poly([[s * 10, 6], [s * 19, 3], [s * 19, -h * .65], [s * 10, -h * .65 + 3]], K.lg(s * 10, 0, s * 19, 0, ['#5a7aa0', '#2a4060']), 1.2); for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { K.oval(s * (12.5 + i * 4), -r * 5.2 + 1 - i, 1.6, 1.6, OUT); K.oval(s * (12.5 + i * 4), -r * 5.2 + 1 - i, .8, .8, c); } } },
    minefactory(g, K, h, c) { K.tank(-15, 6, 4, h + 10, '#6a6458'); for (let i = 0; i < 3; i++) K.oval(-15 - i * 2.4, -h - 9 - i * 5, 3 + i, 2.4 + i * .8, 'rgba(190,190,200,' + (.5 - i * .13) + ')'); K.poly([[6, 6], [21, 10], [21, 13], [6, 9]], '#3a3a42', 1); for (const x of [10, 16.5]) { K.oval(x, 6.5 + (x - 10) * .27, 3, 2, '#5a606c', 1); K.lamp(x, 5 + (x - 10) * .27, .8, '#ff3b3b'); } },
    portal(g, K, h, c) { for (const [x, y, s] of [[-17, 6, 1], [17, 6, 1], [-11, 11, .7], [11, 11, .7]]) { K.poly([[x - 3.4 * s, y], [x - 2.6 * s, y - 15 * s], [x, y - 19 * s], [x + 2.6 * s, y - 15 * s], [x + 3.4 * s, y]], K.lg(x - 3, y - 18, x + 3, y, ['#6a5290', '#2a1a48']), 1); K.line([[x, y - 14 * s], [x - s, y - 9 * s], [x + s, y - 5 * s]], 1.1, c); K.glow(x, y - 9 * s, 6 * s, c); } }
  };

  /* sem torre por baixo: a tropa pisa no chão e os apetrechos de cada uma ficam em volta dos pés */
  function gear(g, key, tier) {
    if (!DETAIL[key]) return;
    const c = TH().get(key).c1, K = kit(g);
    g.save(); g.lineJoin = 'round';
    DETAIL[key](g, K, 8 + Math.min(5, tier) * 1.4, c);
    g.restore();
  }

  /* ---------- a Domadora de Feras ---------- */
  function rock(g, K, w, h, c1, c2) {
    K.blob(() => { g.moveTo(-w, 6); g.lineTo(-w * .82, -h * .5); g.lineTo(-w * .45, -h); g.lineTo(w * .4, -h * 1.06); g.lineTo(w * .85, -h * .45); g.lineTo(w, 6); g.quadraticCurveTo(0, 14, -w, 6); }, K.lg(-w, -h, w, 8, [c1, c2]), 1.5);
    K.line([[-w * .45, -h], [-w * .28, -h * .45], [-w * .5, 3]], 1, 'rgba(0,0,0,.35)'); K.line([[w * .4, -h], [w * .22, -h * .55], [w * .45, 4]], 1, 'rgba(0,0,0,.35)');
  }
  /* a guerreira, olhando para +x, em proporção humana (cabeça pequena, pernas longas). o = {tier, col, rec, dread} */
  function huntress(g, K, o) {
    const n = o.tier, col = o.col, D = o.dread, lift = (o.rec || 0) * 3;
    const skin = D ? ['#d3c6c4', '#8f7f84', '#4f444c'] : ['#e2ae86', '#b57a55', '#6e4430'];
    const hide = D ? ['#3a1c22', '#1c0d12', '#0a0406'] : ['#8a6240', '#573a24', '#2a1b10'];
    const metal = D ? ['#8a2a34', '#3a0e16', '#150408'] : n >= 5 ? ['#fbe6a0', '#b3861f', '#54390a'] : n >= 3 ? ['#dbe0e6', '#7d8794', '#333a44'] : ['#c59462', '#86592f', '#3e2812'];
    const vol = (c, x0, x1) => K.lg(x0, 0, x1, 0, [c[2], c[1], c[0], c[1], c[2]]);
    const shape = (fn, fill) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = .45; g.strokeStyle = 'rgba(8,6,8,.45)'; g.stroke(); };
    const stroke = (fn, w, c) => { g.beginPath(); fn(); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
    const bare = (fn, fill) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); };
    // membro que afina da raiz à ponta, com volume
    const limb = (pts, w0, w1, c) => {
      const [p, q, r] = pts;
      const seg = (a, b, wa, wb) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        bare(() => { g.moveTo(a[0] + nx * wa, a[1] + ny * wa); g.quadraticCurveTo((a[0] + b[0]) / 2 + nx * wa * 1.12, (a[1] + b[1]) / 2 + ny * wa * 1.12, b[0] + nx * wb, b[1] + ny * wb); g.arc(b[0], b[1], wb, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true); g.lineTo(a[0] - nx * wa, a[1] - ny * wa); g.arc(a[0], a[1], wa, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true); },
          K.lg(a[0] + nx * wa, a[1] + ny * wa, a[0] - nx * wa, a[1] - ny * wa, [c[2], c[1], c[0], c[1], c[2]])); };
      const m = (w0 + w1) / 2; seg(p, q, w0, m); seg(q, r, m, w1);
    };
    // manto de pele com mechas
    const cape = D ? ['#3a0810', '#17030a'] : n >= 4 ? ['#6e1620', '#230609'] : ['#6b5136', '#2a1d10'];
    shape(() => { g.moveTo(-1.5, -34); g.bezierCurveTo(-9, -33, -10, -22, -12 - n * .7, -6); g.lineTo(-10, -8); g.lineTo(-10.5, -3); g.lineTo(-8, -7); g.lineTo(-6.5, -1.5); g.lineTo(-4.5, -8); g.quadraticCurveTo(-2, -20, 2.5, -33); }, K.lg(-12, -34, 2, -2, cape));
    for (let i = 0; i < 16; i++) { const y = -30 + i * 1.65, x = -3 - (i % 4) * 1.9 - i * .22; stroke(() => { g.moveTo(x, y); g.quadraticCurveTo(x - 1.6, y + 2, x - 2, y + 4); }, .55, i % 2 ? 'rgba(0,0,0,.45)' : 'rgba(255,228,190,.22)'); }
    // braço de trás, com o chicote enrolado na mão
    limb([[-3.6, -32], [-7.4, -26], [-7.6, -19.5]], 1.9, 1.1, skin);
    for (const r of [3.2, 2.4]) stroke(() => g.ellipse(-7.9, -16.5, r * .8, r, .25, 0, TAU), .9, D ? '#a01a28' : '#5a3818');
    // pernas: calça de couro e botas altas
    limb([[-2.2, -20], [-4.2, -10.5], [-4.6, -1.8]], 2.9, 1.45, [hide[0], hide[1], hide[2]]);
    limb([[2, -20], [4.4, -11.5], [4, -1.8]], 3, 1.5, hide);
    for (const [x, d] of [[-4.6, 1], [4, 1]]) {
      shape(() => { g.moveTo(x - 2.1, -9); g.lineTo(x + 2, -9); g.quadraticCurveTo(x + 1.6, -3.5, x + 2.4, -2.2); g.quadraticCurveTo(x + 5.6, -1.4, x + 5.4, .6); g.lineTo(x - 1.9, .6); }, vol(hide, x - 3, x + 4));
      shape(() => { g.moveTo(x - .2, -8.2); g.lineTo(x + 1.8, -8); g.lineTo(x + 2, -3); g.lineTo(x + .2, -2.6); }, vol(metal, x - 1, x + 3));
      stroke(() => { g.moveTo(x - 2.1, -8.6); g.lineTo(x + 2, -8.6); }, 1.1, hide[2]);
    }
    // saiote de tiras de couro
    for (let i = 0; i < 5; i++) { const x = -4.6 + i * 2.35; shape(() => { g.moveTo(x - 1.1, -21); g.lineTo(x + 1.3, -21); g.lineTo(x + 1.6 + (i - 2) * .5, -13.5 - (i % 2)); g.lineTo(x - .4 + (i - 2) * .5, -14.5 - (i % 2)); }, K.lg(x, -21, x, -13, [hide[0], hide[2]])); }
    // tronco: cintura fina, ombros, couraça
    shape(() => { g.moveTo(-3.2, -21); g.quadraticCurveTo(-2.9, -25, -4.6, -30); g.quadraticCurveTo(-5, -33.4, -2, -34.4); g.lineTo(2.2, -34.4); g.quadraticCurveTo(5.2, -33.4, 4.8, -30); g.quadraticCurveTo(3, -25, 3.3, -21); }, vol(skin, -6, 6));
    shape(() => { g.moveTo(-4.5, -30.6); g.quadraticCurveTo(-1.4, -29.4, .1, -31.2); g.quadraticCurveTo(1.8, -29.2, 4.8, -30.4); g.quadraticCurveTo(3.4, -26.6, 3.2, -23.6); g.quadraticCurveTo(0, -22.4, -3, -23.6); g.quadraticCurveTo(-3.2, -26.6, -4.5, -30.6); }, vol(metal, -6, 6));
    stroke(() => { g.moveTo(0, -30.6); g.lineTo(0, -23.2); }, .5, 'rgba(0,0,0,.45)');
    stroke(() => { g.moveTo(-3.3, -21.4); g.quadraticCurveTo(0, -20.2, 3.4, -21.4); }, 1.7, hide[2]);
    K.oval(.2, -20.8, 1.1, 1.1, D ? '#ff2a3a' : col);
    stroke(() => { g.moveTo(-3.4, -33.6); g.lineTo(3.6, -23.6); }, .8, hide[1]);
    // colar de presas
    for (let i = 0; i < 5; i++) { const x = -2.6 + i * 1.3; shape(() => { g.moveTo(x - .5, -34 + Math.abs(i - 2) * -.25); g.lineTo(x + .5, -34 - Math.abs(i - 2) * .25); g.lineTo(x, -31.6 - (i === 2 ? .8 : 0)); }, '#e6dcc2'); }
    // ombreiras de osso e metal
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) shape(() => g.ellipse(s * (4.8 + k * .6), -32.6 + k * 1.7, 2.9 - k * .4 + (n >= 3 ? .4 : 0), 1.9, s * .42, 0, TAU), vol(metal, s * 4.8 - 3, s * 4.8 + 3));
      if (n >= 2 || D) shape(() => { g.moveTo(s * 5, -33.8); g.quadraticCurveTo(s * (7.4 + n * .3), -35.4, s * (8.4 + n * .7), -38.6 - n * .7); g.quadraticCurveTo(s * 7.4, -34, s * 7, -32.6); }, K.lg(0, -39, 0, -33, ['#f1e8d0', '#8d7c5c']));
    }
    // cabelo comprido e trança
    const hair = D ? ['#e9e4ee', '#9b93a8'] : ['#8e3418', '#3d1206'];
    shape(() => { g.moveTo(-2.4, -41.4); g.bezierCurveTo(-7, -40, -5.6, -33, -8.8, -27); g.bezierCurveTo(-5, -29, -2.8, -31.6, -1.6, -36); }, K.lg(-8, -41, -1, -29, hair));
    for (let i = 0; i < 5; i++) stroke(() => { g.moveTo(-2.4 - i * .4, -40 + i); g.quadraticCurveTo(-5.4 - i * .3, -35 + i, -7.4 + i * .8, -29); }, .35, 'rgba(255,220,190,.3)');
    // pescoço, rosto
    shape(() => { g.moveTo(-1.2, -37); g.lineTo(1.5, -37); g.lineTo(1.6, -34); g.lineTo(-1.4, -34); }, vol(skin, -2, 2));
    shape(() => { g.moveTo(-2.7, -40); g.bezierCurveTo(-2.8, -43.6, 2.8, -43.8, 3, -40.4); g.quadraticCurveTo(3.1, -39.2, 3.6, -38.6); g.lineTo(2.9, -38); g.quadraticCurveTo(2.6, -36.4, 1, -36); g.quadraticCurveTo(-2.4, -36, -2.7, -40); }, K.lg(-3, -43, 3.4, -36, [skin[1], skin[0], skin[1]]));
    stroke(() => { g.moveTo(.2, -40.9); g.quadraticCurveTo(1.6, -41.4, 2.8, -40.7); }, .45, hair[1]);
    if (D) K.glow(1.7, -40, 3.4, '#ff1a2a');
    K.oval(1.7, -40, .62, .42, D ? '#ff3a4a' : '#1a100c');
    stroke(() => { g.moveTo(1.4, -37.6); g.lineTo(2.6, -37.7); }, .5, '#7a2a24');
    stroke(() => { g.moveTo(.2, -39); g.lineTo(2.4, -38.6); }, .55, D ? '#8a0a16' : col);   // pintura de guerra
    shape(() => { g.moveTo(-3, -39.6); g.bezierCurveTo(-3.6, -44.8, 2.4, -45.2, 3.3, -41.4); g.quadraticCurveTo(1, -42.8, -.6, -41.8); g.quadraticCurveTo(-1.6, -40, -2, -37.6); g.quadraticCurveTo(-3, -38, -3, -39.6); }, K.lg(-3, -45, 2, -38, hair));
    // diadema: chifres que varrem para trás, como os de um carneiro de guerra
    const len = D ? 12 : 3 + n * 1.2;
    for (const [dx, dy, k] of [[-1.4, -.6, .8], [.6, 0, 1]]) {
      shape(() => { g.moveTo(dx + 1.4, -43.2 + dy); g.bezierCurveTo(dx - 1, -47 - len * .5 * k + dy, dx - 4 - len * .5 * k, -46 - len * .35 * k + dy, dx - 5 - len * .75 * k, -39.5 - len * .15 * k + dy); g.bezierCurveTo(dx - 3.6 - len * .4 * k, -43 - len * .25 * k + dy, dx - 2.2, -44.4 - len * .14 + dy, dx - 1.4, -42.4 + dy); },
        K.lg(1, -44, -6 - len, -40, D ? ['#d8503c', '#6a1418', '#1a0406'] : ['#f0e6cc', '#a8926a', '#5a4628']));
      for (let i = 1; i < 4; i++) stroke(() => { g.moveTo(dx - i * len * .15, -45 - len * .22 * k + dy + i * .3); g.lineTo(dx - .6 - i * len * .15, -43.4 - len * .14 * k + dy + i * .5); }, .4, 'rgba(0,0,0,.4)');
    }
    shape(() => { g.moveTo(-2.9, -42.6); g.quadraticCurveTo(.2, -44.6, 3.2, -42.4); g.lineTo(3, -41.6); g.quadraticCurveTo(.2, -43.4, -2.8, -41.8); }, vol(['#fbe6a0', '#b3861f', '#54390a'], -3, 3));
    K.oval(.4, -43.4, .8, .8, D ? '#ff2a3a' : col);
    // lança-cajado de madeira, com caveira, penas e a pedra da fera
    const top = -52 - lift;
    stroke(() => { g.moveTo(9.4, .4); g.quadraticCurveTo(11.6, -24, 12.4, top); }, 1.6, K.lg(9, 0, 13, 0, D ? ['#2a141a', '#0c0508'] : ['#8a6038', '#43290f']));
    for (const y of [-14, -30, -34]) stroke(() => { g.moveTo(10.2, y); g.lineTo(12.4, y - 1); }, 1, hide[2]);
    for (let i = 0; i < 3; i++) shape(() => { g.moveTo(12, top + 7); g.quadraticCurveTo(15 + i, top + 10 + i * 2, 14.4 + i * 1.4, top + 16 + i * 1.6); g.quadraticCurveTo(12.6 + i * .6, top + 12, 12, top + 7); }, i % 2 ? '#e8ddc2' : D ? '#6a0a14' : col);
    K.skull(12.4, top + 1, D ? 2.9 : 2.2, D ? '#ff2a3a' : null);
    for (const s of [-1, 1]) shape(() => { g.moveTo(12.4, top - 2); g.quadraticCurveTo(12.4 + s * 5.4, top - 4, 12.4 + s * 4, top - 11 - n * .5); g.quadraticCurveTo(12.4 + s * 2.4, top - 6, 12.4, top - 4.6); }, K.lg(12, top, 12 + s * 5, top - 10, ['#7d6a46', '#f0e6cc']));
    K.lamp(12.5, top - 7, 1.6 + n * .1, D ? '#ff2a3a' : col);
    // braço da frente segurando a lança
    limb([[3.8, -32], [8.6, -27.4], [10.9, -26.4 - lift]], 2, 1.05, skin);
    shape(() => { g.moveTo(8, -28.8); g.lineTo(10.4, -28 - lift * .6); g.lineTo(10.4, -25.4 - lift * .6); g.lineTo(8, -25.6); }, vol(metal, 7, 11));
    K.oval(11.1, -26.4 - lift, 1.25, 1.45, skin[1]);
  }

  /* a domadora de pé no chão, entre presas e estandartes. o = {tier, col, ang, rec} */
  function tamer(g, o) {
    const K = kit(g), n = Math.min(5, o.tier || 0), col = o.col || '#ff9a3c', face = Math.cos(o.ang || 0) >= 0 ? 1 : -1, h = 8 + n * 1.4;
    g.save(); g.lineJoin = 'round';
    // estandarte atrás
    if (n >= 1) for (const s of n >= 3 ? [-1, 1] : [-face]) { K.rod(s * 15, -2, s * 15, -44 - n * 2, 1.4, '#c9a44a'); K.poly([[s * 15, -44 - n * 2], [s * 27, -41 - n * 2], [s * 23, -35 - n * 2], [s * 27, -29 - n * 2], [s * 15, -31 - n * 2]], K.lg(s * 15, -44, s * 27, -30, [mix(col, -.2), mix(col, -.62)]), 1.1); TH().glyph(g, 'nature', s * 20, -37 - n * 2, 3.4, '#ffe9b0'); }
    // presas fincadas no chão, ao redor dela
    for (const s of [-1, 1]) K.blob(() => { g.moveTo(s * 13, 8); g.quadraticCurveTo(s * (25 + n), -h * .2, s * (19 + n), -h - 8 - n * 2); g.quadraticCurveTo(s * 19, -h * .35, s * 9, 7); }, K.lg(s * 8, 8, s * 24, -h - 8, ['#8a744a', '#fff8e4']), 1.3);
    if (n >= 1) K.skull(-face * 13, 5, 3.6 + n * .25, n >= 3 ? col : null);
    g.save(); g.translate(0, 6); g.scale(face * 1.3, 1.3); huntress(g, K, { tier: n, col, rec: o.rec, dread: false }); g.restore();
    g.restore();
  }
  /* ascensão: a Rainha das Feras de pé entre crânios, com asas de osso */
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
    // crânios aos pés dela
    for (const [x, y, s] of [[-22, 3, 4.6], [22, 3, 4.6], [-14, 8, 5.4], [14, 8, 5.4]]) K.skull(x, y, s, col);
    // presas imensas
    for (const s of [-1, 1]) K.blob(() => { g.moveTo(s * 20, 12); g.quadraticCurveTo(s * 46, -8, s * 30, -46); g.quadraticCurveTo(s * 32, -12, s * 13, 10); }, K.lg(s * 12, 12, s * 34, -46, ['#6a5636', '#fff4d8']), 1.6);
    K.glow(0, -46, 30, '#ff3a2a'); K.glow(0, -46, 30, '#ff3a2a');
    g.save(); g.translate(0, 7); g.scale(face * 1.55, 1.55); huntress(g, K, { tier: 5, col, rec: o.rec, dread: true }); g.restore();
    g.restore();
  }

  const api = { gear, tamer, queen };
  root.QZ_FORGE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
