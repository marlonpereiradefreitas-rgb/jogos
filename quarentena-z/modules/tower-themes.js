/* Quarentena Z — tema de cada torre: elemento, cores, pedestal, ornamento, aura e golpe supremo.
 * Tudo desenhado por código. Espaço local: pé da torre em (0,0), y negativo sobe.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#080b12';
  /* el: família visual | c1: luz | c2: metal/pedra | title: epíteto | supreme: golpe da ascensão */
  const T = (el, c1, c2, title, supreme) => ({ el, c1, c2, title, supreme });
  const THEMES = {
    gunner:     T('steel', '#b6f23a', '#5d6b4a', 'A Sentinela de Aço', 'Muralha de Chumbo'),
    dartgun:    T('tech', '#38e1ff', '#3a5878', 'O Enxame Direcionado', 'Colmeia de Mísseis'),
    sniper:     T('wind', '#9ec5ff', '#3c4660', 'O Olho do Horizonte', 'Julgamento Distante'),
    mortar:     T('blast', '#ffb02e', '#6a4a2c', 'O Trovão de Bronze', 'Dia do Bombardeio'),
    flame:      T('fire', '#ff6a1f', '#4a2620', 'A Fornalha Viva', 'Inferno Coroado'),
    tesla:      T('bolt', '#5cc8ff', '#2f3f66', 'O Coração da Tempestade', 'Ira dos Céus'),
    ice:        T('ice', '#a8ecff', '#4a78a0', 'O Trono de Inverno', 'Era Glacial'),
    poison:     T('toxin', '#8dff2a', '#33502a', 'O Alquimista Verde', 'Maré Pestilenta'),
    antitank:   T('steel', '#ff9b3d', '#5a4636', 'O Quebra-Colossos', 'Martelo de Guerra'),
    archer:     T('nature', '#ffd76a', '#5a4426', 'O Arco Ancestral', 'Chuva de Mil Flechas'),
    boomerang:  T('wind', '#3df5d0', '#25565a', 'A Dança das Lâminas', 'Ciclone de Aço'),
    engineer:   T('tech', '#ffc83d', '#5c5442', 'A Mente de Oficina', 'Exército de Torretas'),
    radar:      T('light', '#5dffb0', '#2c5a4a', 'O Vigia Absoluto', 'Olho que Tudo Vê'),
    shotgun:    T('blast', '#ff5a4a', '#5a2f2f', 'O Guardião do Portão', 'Rugido de Chumbo'),
    drone:      T('wind', '#6fd0ff', '#33506a', 'O Céu Armado', 'Esquadrão Fantasma'),
    demolition: T('fire', '#ffd23f', '#5a3a1e', 'O Mestre da Ruína', 'Cataclismo'),
    railgun:    T('bolt', '#7df9ff', '#2a2f52', 'A Lança Magnética', 'Fio do Universo'),
    medstation: T('life', '#4dffc3', '#2e5c56', 'O Santuário de Campo', 'Milagre Ofensivo'),
    acid:       T('toxin', '#e6ff3a', '#4c5224', 'A Caldeira Corrosiva', 'Dilúvio Ácido'),
    beacon:     T('light', '#ffe27a', '#6a5a2a', 'O Farol do Comando', 'Alvorada de Guerra'),
    supplydepot:T('steel', '#ffd24a', '#5e5230', 'O Tesouro da Resistência', 'Chuva de Ouro'),
    cryogen:    T('void', '#c9a8ff', '#3a3062', 'O Senhor do Tempo Parado', 'Fim do Tempo'),
    nanomed:    T('life', '#6dff7a', '#2f5640', 'A Colônia Curadora', 'Praga Reversa'),
    dino:       T('nature', '#ff9a3c', '#4a3a26', 'A Rainha das Feras', 'Estouro Primordial'),
    minefactory:T('blast', '#ff7a2a', '#4e4a40', 'A Forja de Minas', 'Campo do Juízo'),
    portal:     T('void', '#e07bff', '#3a2156', 'O Guardião da Fenda', 'Colapso Estelar')
  };
  const get = k => THEMES[k] || THEMES.gunner;
  const hash = k => { let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f);
    return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) + (t - ((n >> s) & 255)) * p).toString(16).padStart(2, '0')).join('');
  }
  const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); };
  const fill = (g, pts, c, w) => { path(g, pts); g.fillStyle = c; g.fill(); if (w !== 0) { g.lineWidth = w || 1; g.strokeStyle = OUT; g.stroke(); } };
  const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); };
  const ell = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); };
  const grad = (g, x0, y0, x1, y1, stops) => { const r = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => r.addColorStop(i / (stops.length - 1), c)); return r; };
  const glow = (g, x, y, r, c, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c + '00'); g.globalAlpha = a === undefined ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };

  /* ---------- emblema de cada família ---------- */
  function glyph(g, el, x, y, s, c) {
    g.save(); g.translate(x, y); g.scale(s / 10, s / 10); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
    const p = pts => { path(g, pts); g.fill(); };
    switch (el) {
      case 'fire': g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(8, -2, 7, 8, 0, 8); g.bezierCurveTo(-8, 8, -7, -1, -2, -3); g.bezierCurveTo(-2, 1, 1, 1, 1, -1); g.closePath(); g.fill(); break;
      case 'bolt': p([[2, -9], [-6, 2], [-1, 2], [-3, 9], [6, -3], [1, -3]]); break;
      case 'ice': for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); g.stroke(); dot(g, Math.cos(a) * 6, Math.sin(a) * 6, 1.7, c); } break;
      case 'toxin': g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(5, -2, 7, 1, 7, 3); g.arc(0, 3, 7, 0, Math.PI); g.bezierCurveTo(-7, 1, -5, -2, 0, -9); g.fill(); break;
      case 'void': for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 3 + i * 2.6, i * 2.1, i * 2.1 + 3.8); g.stroke(); } break;
      case 'light': dot(g, 0, 0, 3.6, c); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(Math.cos(a) * 5.4, Math.sin(a) * 5.4); g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); g.stroke(); } break;
      case 'nature': g.beginPath(); g.moveTo(-7, 7); g.bezierCurveTo(-9, -6, 2, -9, 8, -8); g.bezierCurveTo(8, 3, 2, 9, -7, 7); g.fill(); break;
      case 'blast': { const pts = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 3.6 : 9; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } p(pts); } break;
      case 'wind': for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 8, i * TAU / 3, i * TAU / 3 + 1.5); g.quadraticCurveTo(0, 0, 0, 0); g.fill(); } break;
      case 'tech': path(g, [[0, -9], [8, -4.5], [8, 4.5], [0, 9], [-8, 4.5], [-8, -4.5]]); g.stroke(); dot(g, 0, 0, 3, c); break;
      case 'life': p([[-3, -8], [3, -8], [3, -3], [8, -3], [8, 3], [3, 3], [3, 8], [-3, 8], [-3, 3], [-8, 3], [-8, -3], [-3, -3]]); break;
      default: p([[0, -9], [8, -5], [6, 5], [0, 9], [-6, 5], [-8, -5]]);
    }
    g.restore();
  }

  /* peça que enfeita a borda do pedestal e o ornamento de trás: a forma muda por família */
  function spike(g, el, x, y, h, w, t, side) {
    const c = t.c1;
    switch (el) {
      case 'ice': case 'void':
        fill(g, [[x - w, y], [x - w * .5, y - h * .7], [x + side * w * .6, y - h], [x + w * .7, y - h * .55], [x + w, y]], grad(g, x - w, y, x + w, y - h, [shade(c, -.45), c, '#ffffff'])); break;
      case 'fire':
        g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.4, y - h * .5, x + side * w, y - h * .6, x + side * w * .9, y - h); g.bezierCurveTo(x + w * .2, y - h * .6, x + w * 1.4, y - h * .45, x + w, y); g.closePath();
        g.fillStyle = grad(g, 0, y, 0, y - h, [t.c2, c, '#ffe27a']); g.fill(); g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); break;
      case 'bolt':
        fill(g, [[x - w * .8, y], [x - w * .1, y - h * .48], [x - w * .9, y - h * .44], [x + side * w * .9, y - h], [x + w * .25, y - h * .58], [x + w, y - h * .6], [x + w * .6, y]], grad(g, 0, y, 0, y - h, [shade(c, -.4), c, '#ffffff'])); break;
      case 'nature':
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - w * 2, y - h * .6, x + side * w, y - h); g.quadraticCurveTo(x + w * 2, y - h * .45, x, y); g.fillStyle = grad(g, x, y, x + side * w, y - h, [t.c2, shade(c, -.15), c]); g.fill(); g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); break;
      case 'toxin':
        fill(g, [[x - w * .7, y], [x - w * .55, y - h * .6], [x + w * .55, y - h * .6], [x + w * .7, y]], grad(g, x - w, 0, x + w, 0, [shade(t.c2, -.2), shade(t.c2, .35), t.c2]));
        ell(g, x, y - h * .74, w * .78, w * .78); g.fillStyle = c; g.fill(); g.lineWidth = 1; g.strokeStyle = OUT; g.stroke(); dot(g, x - w * .22, y - h * .74 - w * .22, w * .2, '#ffffff'); break;
      case 'wind':
        g.beginPath(); g.moveTo(x - w * .5, y); g.quadraticCurveTo(x - side * w * .6, y - h * .7, x + side * w * 2.1, y - h); g.quadraticCurveTo(x + side * w * .4, y - h * .45, x + w * .5, y); g.closePath();
        g.fillStyle = grad(g, x, y, x + side * w * 2, y - h, [shade(t.c2, .2), '#eef6ff', c]); g.fill(); g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); break;
      case 'light':
        fill(g, [[x - w * .35, y], [x - w * .2, y - h * .72], [x + w * .2, y - h * .72], [x + w * .35, y]], grad(g, x - w, 0, x + w, 0, ['#8a6a1a', '#ffe9a0', '#8a6a1a']));
        dot(g, x, y - h * .86, w * .5, c); glow(g, x, y - h * .86, w * 1.6, c, .6); break;
      case 'life':
        fill(g, [[x - w * .5, y], [x - w * .4, y - h * .65], [x + w * .4, y - h * .65], [x + w * .5, y]], grad(g, x - w, 0, x + w, 0, ['#c9d6da', '#ffffff', '#9fb2b8']));
        glyph(g, 'life', x, y - h * .84, w * 1.15, c); break;
      case 'blast':
        fill(g, [[x - w * .65, y], [x - w * .65, y - h * .55], [x, y - h], [x + w * .65, y - h * .55], [x + w * .65, y]], grad(g, x - w, 0, x + w, 0, ['#5a3c14', '#f0c060', '#6a4a1c']));
        g.fillStyle = c; g.fillRect(x - w * .65, y - h * .32, w * 1.3, h * .14); break;
      case 'tech':
        fill(g, [[x - w * .55, y], [x - w * .55, y - h * .75], [x - w * .15, y - h], [x + w * .55, y - h * .82], [x + w * .55, y]], grad(g, x - w, 0, x + w, 0, ['#28364c', '#8fa6c8', '#2c3a52']));
        g.fillStyle = c; for (let i = 0; i < 3; i++) g.fillRect(x - w * .3, y - h * (.28 + i * .2), w * .6, 1.4); break;
      default: // placa de aço
        fill(g, [[x - w, y], [x - w * .75, y - h * .8], [x, y - h], [x + w * .75, y - h * .8], [x + w, y]], grad(g, x - w, 0, x + w, 0, ['#39424f', '#c3cddb', '#4a5464']));
        dot(g, x, y - h * .55, w * .22, c);
    }
  }

  /* pedestal nobre: sombra, base escura, aro metálico na cor da torre e enfeites que crescem com o nível */
  function pedestal(g, key, tier, asc) {
    const t = get(key), rx = 20 + Math.min(tier, 5) * 1.2 + (asc ? 4 : 0), ry = rx * .5, sides = 6 + hash(key) % 3 * 2;
    const ring = (r, dy) => { const pts = []; for (let i = 0; i < sides; i++) { const a = i / sides * TAU + TAU / sides / 2; pts.push([Math.cos(a) * r, dy + Math.sin(a) * r * .5]); } return pts; };
    g.save(); g.lineJoin = 'round';
    ell(g, 5, 13, rx + 5, ry + 3); g.fillStyle = 'rgba(0,0,0,.34)'; g.fill();
    const slab = (r, top, h, side, face) => {
      const a = ring(r, top), b = ring(r, top + h);
      fill(g, b, shade(side, -.35));
      for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; if ((a[i][1] + a[j][1]) / 2 < top) continue; fill(g, [a[i], a[j], b[j], b[i]], shade(side, -.12 - .3 * (a[i][0] + a[j][0]) / (2 * r)), .8); }
      fill(g, a, face);
    };
    slab(rx, 7, 5, t.c2, grad(g, -rx, 0, rx, 14, [shade(t.c2, .25), t.c2, shade(t.c2, -.35)]));
    slab(rx - 3.5, 2.5, 5, t.c2, grad(g, -rx, -ry, rx, ry, [shade(t.c2, .5), shade(t.c2, .05), shade(t.c2, -.3)]));
    // aro e miolo
    const gold = tier >= 5 || asc;
    path(g, ring(rx - 6.5, 2.5)); g.lineWidth = 2.4; g.strokeStyle = grad(g, -rx, 0, rx, 0, gold ? ['#9a6a0c', '#fff0a8', '#a8740e'] : [shade(t.c1, -.45), shade(t.c1, .35), shade(t.c1, -.45)]); g.stroke();
    fill(g, ring(rx - 9, 2.5), shade(t.c2, -.45), 0);
    for (let i = 0; i < sides; i++) { const p = ring(rx - 2.6, 5)[i]; dot(g, p[0], p[1], 1.35, i % 2 ? t.c1 : (gold ? '#ffe58a' : '#dfe8f6')); }
    glyph(g, t.el, 0, 11.4 + ry * .06, 4.2, t.c1);
    // enfeites laterais: do nível 1 em diante
    if (tier >= 1) for (const s of [-1, 1]) spike(g, t.el, s * (rx - 1), 7, 7 + tier * 2.1, 2.4 + tier * .28, t, s);
    if (tier >= 3) for (const s of [-1, 1]) spike(g, t.el, s * (rx - 8), 13.5, 5 + tier * 1.1, 2 + tier * .2, t, s);
    g.restore();
  }

  /* o pedaço de chão da tropa: sombra, terra batida e um aro na cor dela, tudo rente ao solo */
  function ground(g, key, tier) {
    const t = get(key), rx = 18 + Math.min(tier, 5) * 1.2, ry = rx * .52;
    g.save();
    ell(g, 3, 8, rx + 3, ry + 1); g.fillStyle = 'rgba(0,0,0,.26)'; g.fill();
    ell(g, 0, 5, rx, ry); g.fillStyle = 'rgba(38,30,24,.34)'; g.fill();
    g.setLineDash([7, 4]); g.lineWidth = 1.7; g.strokeStyle = tier >= 5 ? '#ffd84a' : t.c1; g.globalAlpha = .9; ell(g, 0, 5, rx - 1.5, ry - 1); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    if (tier >= 3) glyph(g, t.el, 0, 5 + ry - 1.5, 3.6, t.c1);
    g.restore();
  }

  /* coroa atrás da torre: nível 2 em diante; muito maior nas ascensões */
  function backdrop(g, key, tier, asc) {
    if (tier < 2 && !asc) return;
    const t = get(key), h = hash(key);
    g.save(); g.lineJoin = 'round';
    const pairs = asc ? 4 : tier - 1 > 3 ? 3 : tier - 1;
    glow(g, 0, -20, asc ? 40 : 14 + tier * 3.4, t.c1, asc ? .5 : .32);
    if (tier >= 4 || asc) {   // anel atrás
      const R = asc ? 30 : 21 + (h % 3);
      g.lineWidth = asc ? 3.2 : 2.2; g.strokeStyle = OUT; ell(g, 0, -24, R, R); g.stroke();
      g.lineWidth = asc ? 1.8 : 1.2; g.strokeStyle = asc ? '#ffe58a' : t.c1; g.stroke();
      for (let i = 0; i < 6 + h % 4; i++) { const a = i / (6 + h % 4) * TAU - 1.57; glyph(g, t.el, Math.cos(a) * R, -24 + Math.sin(a) * R, asc ? 4.6 : 3, asc ? '#fff3b0' : t.c1); }
    }
    for (const s of [-1, 1]) for (let i = pairs - 1; i >= 0; i--) {
      const ang = .38 + i * (.34 + (h % 5) * .012), len = (asc ? 30 : 13 + tier * 2.4) * (1 - i * .12);
      g.save(); g.translate(s * 12, -8); g.rotate(s * ang);
      spike(g, t.el, 0, 0, len, asc ? 4.4 : 3 + tier * .18, t, s);
      g.restore();
    }
    g.restore();
  }

  /* aura viva das ascensões: cada família se mexe de um jeito e cada torre tem ritmo e selo próprios */
  function aura(g, key, tm, back) {
    const t = get(key), h = hash(key), el = t.el, c = t.c1, dir = h % 2 ? 1 : -1, n = 7 + h % 5, sp = 1 + (h % 7) * .09;
    const pulse = .5 + .5 * Math.sin(tm * 3.4 * sp);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (back) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 3; i >= 1; i--) { g.globalAlpha = .06 + .035 * pulse; g.fillStyle = c; ell(g, 0, 5, 18 + i * 10 + pulse * 3, 9 + i * 5); g.fill(); }
      g.globalAlpha = .16 + .1 * pulse; g.fillStyle = grad(g, 0, 6, 0, -86, [c, c + '00']);
      fill(g, [[-24, 6], [-12, -86], [12, -86], [24, 6]], g.fillStyle, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      // presença ameaçadora: fumaça negra, fendas em brasa no chão e um olhar na sombra
      for (let i = 0; i < 11; i++) { const u = (tm * .32 * sp + i * .091) % 1, x = Math.sin(i * 2.9 + h) * 30 + Math.sin(tm + i) * 5; g.globalAlpha = (1 - u) * .42; dot(g, x, 2 - u * 74, 5 + u * 13, '#07040c'); }
      g.globalAlpha = 1;
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + h, r1 = 26 + (i % 3) * 5, r2 = 46 + (i % 2) * 10; const crack = () => { g.beginPath(); g.moveTo(Math.cos(a) * r1, 6 + Math.sin(a) * r1 * .5); g.lineTo(Math.cos(a + .14) * (r1 + r2) / 2, 6 + Math.sin(a + .14) * (r1 + r2) / 4); g.lineTo(Math.cos(a - .04) * r2, 6 + Math.sin(a - .04) * r2 * .5); };
        crack(); g.strokeStyle = '#05030a'; g.lineWidth = 3.4; g.stroke(); crack(); g.strokeStyle = c; g.globalAlpha = .45 + .5 * pulse; g.lineWidth = 1.2; g.stroke(); g.globalAlpha = 1; }
      const ey = key === 'dino' ? -104 : -76;
      glow(g, 0, ey + 10, 30, '#05030a', .85);
      for (const s of [-1, 1]) { glow(g, s * 13, ey, 9, c, .6 + .4 * pulse); g.fillStyle = c; path(g, [[s * 5, ey + 4], [s * 21, ey - 6], [s * 16, ey + 3]]); g.fill(); dot(g, s * 12, ey + .5, 1.4, '#ffffff'); }
      // selo do chão: dois aros, polígono e emblemas girando
      g.strokeStyle = '#ffd84a'; g.lineWidth = 1.5; ell(g, 0, 6, 33, 16.5); g.stroke();
      g.strokeStyle = c; g.lineWidth = 1.2; ell(g, 0, 6, 40 + pulse * 2.5, 20 + pulse * 1.2); g.stroke();
      const k = 3 + h % 4; g.globalAlpha = .75; g.beginPath();
      for (let i = 0; i <= k; i++) { const a = tm * .5 * dir + i * TAU * (k > 4 ? 2 : 1) / k, x = Math.cos(a) * 33, y = 6 + Math.sin(a) * 16.5; g[i ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); g.globalAlpha = 1;
      for (let i = 0; i < k; i++) { const a = tm * .5 * dir + i * TAU / k; glyph(g, el, Math.cos(a) * 40, 6 + Math.sin(a) * 20, 4.6, i % 2 ? c : '#fff3b0'); }
    }
    const orbit = (i, r, y0, ry) => { const a = tm * 1.9 * sp * dir + i * TAU / n; return [Math.cos(a) * r, y0 + Math.sin(a) * ry, Math.sin(a)]; };
    const half = i => (orbit(i, 1, 0, 1)[2] > 0) !== back;   // metade passa atrás, metade na frente
    switch (el) {
      case 'fire': for (let i = 0; i < n; i++) if (half(i)) { const [x, y] = orbit(i, 31, 2, 13), hh = 13 + 9 * Math.abs(Math.sin(tm * 6 + i)); spike(g, 'fire', x, y, hh, 3.4, t, Math.sin(tm * 5 + i) > 0 ? 1 : -1); } break;
      case 'ice': case 'void':
        for (let i = 0; i < n; i++) if (half(i)) { const [x, y] = orbit(i, 34, -16 + Math.sin(tm * 2 + i) * 4, 12); spike(g, 'ice', x, y + 6, 11 + (i % 3) * 3, 2.6, t, i % 2 ? 1 : -1); }
        if (el === 'void' && back) for (let i = 0; i < 3; i++) { g.strokeStyle = c; g.globalAlpha = .55; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -26, 16 + i * 8, 7 + i * 4, tm * (1.2 + i * .4) * dir, 0, 4.2); g.stroke(); }
        break;
      case 'bolt': if (!back) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + Math.floor(tm * 9) * .9; g.strokeStyle = i % 2 ? '#ffffff' : c; g.lineWidth = 1.5; g.beginPath(); let x = Math.cos(a) * 12, y = -22 + Math.sin(a) * 10; g.moveTo(x, y); for (let j = 1; j <= 4; j++) { x += Math.cos(a) * 6 + Math.sin(j * 7 + tm * 40) * 4; y += Math.sin(a) * 5 + Math.cos(j * 5 + tm * 33) * 4; g.lineTo(x, y); } g.stroke(); }
        for (let i = 0; i < 3; i++) if (half(i)) { const [x, y] = orbit(i * n / 3, 30, -18, 12); glow(g, x, y, 7, c, .8); dot(g, x, y, 2.2, '#ffffff'); } break;
      case 'toxin': if (!back) for (let i = 0; i < n + 6; i++) { const u = (tm * .5 * sp + i * .137) % 1, x = Math.sin(i * 2.7) * 28; g.globalAlpha = (1 - u) * .85; dot(g, x + Math.sin(tm * 3 + i) * 3, 10 - u * 60, 1.6 + (i % 4) + u * 2, c); g.globalAlpha = 1; } break;
      case 'light':
        if (back) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + tm * .4 * dir; g.globalAlpha = .22; fill(g, [[0, -24], [Math.cos(a - .09) * 58, -24 + Math.sin(a - .09) * 44], [Math.cos(a + .09) * 58, -24 + Math.sin(a + .09) * 44]], c, 0); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
        for (let i = 0; i < n; i++) if (half(i)) { const [x, y] = orbit(i, 32, -20, 11); glyph(g, 'light', x, y, 3.6, '#fff6c0'); } break;
      case 'nature': for (let i = 0; i < n + 3; i++) { const a = tm * 1.4 * dir + i * 1.9, u = (tm * .3 + i * .11) % 1, r = 34 - u * 12, x = Math.cos(a) * r, y = 8 - u * 62 + Math.sin(a) * 9; if ((Math.sin(a) > 0) === back) continue; g.save(); g.translate(x, y); g.rotate(a * 2); g.globalAlpha = 1 - u * .6; glyph(g, 'nature', 0, 0, 4.4, i % 2 ? c : '#b6e25a'); g.restore(); g.globalAlpha = 1; } break;
      case 'blast': if (back) for (let i = 0; i < 3; i++) { const u = (tm * .8 * sp + i / 3) % 1; g.globalAlpha = (1 - u) * .8; g.strokeStyle = c; g.lineWidth = 2.5 * (1 - u) + .5; ell(g, 0, 6, 18 + u * 34, 9 + u * 17); g.stroke(); g.globalAlpha = 1; }
        for (let i = 0; i < n; i++) if (half(i)) { const [x, y] = orbit(i, 30, -8, 12); fill(g, [[x - 2, y + 4], [x - 2, y - 2], [x, y - 5], [x + 2, y - 2], [x + 2, y + 4]], '#e8b652', .8); dot(g, x, y + 5.5, 1.6, '#ff7a1a'); } break;
      case 'wind': for (let i = 0; i < n; i++) { const a = tm * 3.2 * sp * dir + i * TAU / n; if ((Math.sin(a) > 0) === back) continue; const y = -6 - (i % 3) * 13, r = 36 - (i % 3) * 5; g.strokeStyle = i % 2 ? '#eef6ff' : c; g.lineWidth = 2; g.globalAlpha = .85; g.beginPath(); g.ellipse(0, y, r, r * .34, 0, a, a + .75); g.stroke(); g.globalAlpha = 1; } break;
      case 'tech': for (let i = 0; i < n; i++) if (half(i)) { const [x, y] = orbit(i, 34, -18 + (i % 2 ? 8 : -6), 11); path(g, [[x, y - 4], [x + 3.6, y - 2], [x + 3.6, y + 2], [x, y + 4], [x - 3.6, y + 2], [x - 3.6, y - 2]]); g.fillStyle = c + '66'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#dff8ff'; g.stroke(); }
        if (!back) { g.globalAlpha = .6; g.strokeStyle = c; g.lineWidth = 1; const y = 8 - ((tm * .7) % 1) * 58; ell(g, 0, y, 24, 9); g.stroke(); g.globalAlpha = 1; } break;
      case 'life': if (!back) for (let i = 0; i < n; i++) { const u = (tm * .45 * sp + i * .19) % 1, x = Math.cos(i * 2.4 + tm) * (26 - u * 8); g.globalAlpha = 1 - u; glyph(g, 'life', x, 8 - u * 58, 3.4 + (i % 3), i % 2 ? c : '#ffffff'); g.globalAlpha = 1; } break;
      default: for (let i = 0; i < n; i++) if (half(i)) { const [x, y] = orbit(i, 33, -12, 13); spike(g, 'steel', x, y + 6, 12, 4, t, 1); }
    }
    if (!back) {   // brasão flutuando no alto
      const y = (key === 'dino' ? -98 : -62) + Math.sin(tm * 2.2) * 2.4;
      glow(g, 0, y, 14, c, .7);
      fill(g, [[0, y - 9], [9, y - 4], [6, y + 7], [0, y + 11], [-6, y + 7], [-9, y - 4]], '#141a2a', 2);
      path(g, [[0, y - 9], [9, y - 4], [6, y + 7], [0, y + 11], [-6, y + 7], [-9, y - 4]]); g.strokeStyle = '#ffd84a'; g.lineWidth = 1.4; g.stroke();
      glyph(g, el, 0, y + .6, 6.2, c);
    }
    g.restore();
  }

  /* golpe supremo das ascensões. f = {key,x,y,sx,sy,t,life,r} */
  function strike(g, f) {
    const th = get(f.key), c = th.c1, k = Math.min(1, f.t / f.life), a = 1 - k, hit = Math.min(1, k * 2.4), R = f.r, h = hash(f.key);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = c; g.globalAlpha = a * .8; g.lineWidth = 7 * a + 1; g.beginPath(); g.moveTo(f.sx, f.sy - 46);   // chamado: arco da torre até o alvo
    g.quadraticCurveTo((f.sx + f.x) / 2, Math.min(f.sy, f.y) - 130, f.x, f.y); g.stroke();
    g.globalAlpha = a * .55; const gr = g.createLinearGradient(0, f.y - 240, 0, f.y); gr.addColorStop(0, c + '00'); gr.addColorStop(1, c);
    const w = R * .34 * a + 4; g.fillStyle = gr; path(g, [[f.x - w * 2, f.y - 240], [f.x + w * 2, f.y - 240], [f.x + w, f.y], [f.x - w, f.y]]); g.fill();
    glow(g, f.x, f.y, R * (.5 + hit * .6), c, a);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 3; i++) { const u = Math.max(0, Math.min(1, k * 1.9 - i * .18)); if (u <= 0 || u >= 1) continue; g.globalAlpha = 1 - u; g.strokeStyle = i ? c : '#ffffff'; g.lineWidth = 6 * (1 - u) + 1; ell(g, f.x, f.y, R * u, R * u * .6); g.stroke(); }
    const n = 9 + h % 5;
    for (let i = 0; i < n; i++) {
      const an = i / n * TAU + h, rr = R * (.28 + .62 * ((i * 37 + h) % 11) / 11), x = f.x + Math.cos(an) * rr, y = f.y + Math.sin(an) * rr * .6;
      const fall = Math.max(0, 1 - k * 3 - (i % 4) * .08);
      g.globalAlpha = Math.min(1, a * 1.6);
      if (fall > 0) glyph(g, th.el, x, y - fall * 150, 7 + (i % 3) * 2, i % 2 ? c : '#ffffff');
      else spike(g, th.el, x, y + 4, (14 + (i % 4) * 6) * Math.min(1, (k - .25) * 4 + .4), 4 + (i % 3), th, i % 2 ? 1 : -1);
    }
    g.globalAlpha = a; glyph(g, th.el, f.x, f.y - 14 - k * 20, 22 + hit * 10, '#ffffff'); glyph(g, th.el, f.x, f.y - 14 - k * 20, 16 + hit * 8, c);
    g.restore();
  }

  const api = { THEMES, get, glyph, pedestal, ground, backdrop, aura, strike, shade };
  root.QZ_THEMES = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
