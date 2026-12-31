/* Quarentena Z — os infectados: figuras esguias e sombrias, desenhadas por código.
 * Espaço local: +x é a frente, os pés ficam em (0,0) e o corpo sobe até perto de y = -40.
 * O resultado é guardado em sprites pelo jogo, então o detalhe não pesa por quadro.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = '#05060a', BONE = '#d9d4c3', IRON = '#3c4152', STEEL = '#8d93a6';

  /* eye: brilho; wide: largura; hunch: curvatura; tall: altura */
  const LOOK = {
    common:    { eye: '#ff2f4f' },
    runner:    { eye: '#ffae33', hunch: 6, wide: .8, coat: 'short' },
    camo:      { eye: '#53ffb0', head: 'hood', coat: 'cloak' },
    flyer:     { eye: '#6fe6ff', wide: .85, coat: 'cloak' },
    armored:   { eye: '#ffd45a', wide: 1.18, head: 'helm', armor: true },
    toxic:     { eye: '#b9ff35', head: 'plague' },
    giant:     { eye: '#ff6a2a', wide: 1.4, tall: 1.14, coat: 'none', head: 'jaw' },
    healer:    { eye: '#7dffd0', head: 'veil', coat: 'robe' },
    explosive: { eye: '#ff4a1f', coat: 'none', head: 'jaw' },
    brute:     { eye: '#ff7a1a', wide: 1.45, hunch: 4, coat: 'none', head: 'jaw' },
    splitter:  { eye: '#ff4fd8' },
    screamer:  { eye: '#cfa0ff', head: 'scream', wide: .85, coat: 'robe', hair: true },
    shielded:  { eye: '#5cc8ff', head: 'helm', wide: 1.12, armor: true },
    digger:    { eye: '#ffd45a', hunch: 5, head: 'lantern' },
    parasite:  { eye: '#d2ff55', hunch: 4, coat: 'short' },
    regen:     { eye: '#4dff9d', wide: 1.15, coat: 'short' },
    jumper:    { eye: '#ffd45a', hunch: 4, wide: .85, coat: 'short' },
    commander: { eye: '#ffcf3f', wide: 1.15, tall: 1.1, head: 'crown', coat: 'cloak', armor: true },
    colossus:  { eye: '#ff2f4f', wide: 1.6, tall: 1.16, head: 'helm', armor: true },
    speedboss: { eye: '#5ff0ff', wide: 1.05, hunch: 6, tall: 1.08, head: 'antlers', coat: 'short' },
    nemesis:   { eye: '#e56bff', wide: 1.35, tall: 1.18, head: 'antlers', coat: 'robe' },
    boss:      { eye: '#ff1f5a', wide: 1.45, tall: 1.2, head: 'antlers', coat: 'cloak' }
  };

  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function blend(a, b, k) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

  function paint(g, type, D, sw, ar, blink) {
    const L = LOOK[type] || LOOK.common, eye = L.eye, w = L.wide || 1, hu = L.hunch || 0, tall = L.tall || 1;
    // carne pálida e roupas quase negras, ainda com o tom de cada infectado
    const flesh = blend(D.skin || '#7f9a6a', '#cfd4d8', .55), fleshD = blend(flesh, OUT, .5);
    const cloth = blend(D.cloth || '#3a3440', '#0c0d14', .58), clothL = blend(cloth, '#8a8fa6', .22);
    const pants = blend(D.pants || '#262a35', '#08090f', .55);
    g.lineJoin = 'round'; g.lineCap = 'round';

    const fillPath = (fn, fill, lw) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = fill; g.fill(); if (lw !== 0) { g.lineWidth = lw || .7; g.strokeStyle = OUT; g.stroke(); } };
    const poly = (p, fill, lw) => fillPath(() => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); }, fill, lw);
    const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const glow = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + (a || 'bb')); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const line = (p, col, width) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = width; g.strokeStyle = col; g.stroke(); };
    const lit = (p, width) => { line(p, eye + '45', (width || .7) * 3); line(p, eye, width || .7); };
    // membro afinado: grosso na raiz, fino na ponta
    const limb = (ax, ay, mx, my, bx, by, w0, col) => {
      const seg = (x0, y0, x1, y1, a, b) => {
        const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
        poly([x0 + nx * a, y0 + ny * a, x1 + nx * b, y1 + ny * b, x1 - nx * b, y1 - ny * b, x0 - nx * a, y0 - ny * a], col, .7);
      };
      seg(ax, ay, mx, my, w0, w0 * .62); seg(mx, my, bx, by, w0 * .62, w0 * .36); dot(mx, my, w0 * .66, col);
    };
    // mão esquelética com garras longas
    const hand = (x, y, col) => {
      dot(x, y, 1.5 * Math.min(1.4, w), col);
      for (const [dx, dy] of [[3.8, -1.6], [4.4, .2], [3.6, 1.8]]) {
        const p = [x, y, x + dx * .6, y + dy * .4, x + dx, y + dy + 1.4];
        line(p, OUT, 1.2); line(p, BONE, .55);
      }
    };

    const boss = type === 'boss' || type === 'nemesis' || type === 'colossus' || type === 'speedboss' || type === 'commander';
    const hipY = -13 * tall, shY = -27 * tall + hu * .4, shX = hu * .8, hw = 5.6 * w;
    const hx = shX + 2.6 + hu * .35, hy = shY - 6.6 + hu * .55, hr = (w > 1.3 ? 4.1 : 4.6) * (boss ? 1.08 : 1);
    const sway = ar * 1.6 + sw * .35;

    if (boss) glow(0, -18 * tall, 24 * Math.min(1.3, w), eye, '30');

    /* ---------- o que fica atrás ---------- */
    if (type === 'flyer') for (const [s, a] of [[1, 0], [.8, 5]]) {
      const tx = -21 * s - a, ty = -41 - ar * 7 + a;
      fillPath(() => {
        g.moveTo(shX - 2, shY + 2); g.quadraticCurveTo(-9, ty - 2, tx, ty);
        g.quadraticCurveTo(tx + 4, ty + 9, tx - 1, ty + 16); g.quadraticCurveTo(tx + 7, ty + 13, tx + 8, ty + 22);
        g.quadraticCurveTo(-6, shY + 3, shX - 1, shY + 9);
      }, a ? '#141624' : '#20223a', .8);
      line([shX - 2, shY + 2, -9 - a * .5, ty + 4, tx, ty], STEEL, 1);
      lit([tx, ty, tx - 1, ty + 16], .5);
    }
    if (L.coat === 'cloak') fillPath(() => {
      g.moveTo(shX - hw * .6, shY); g.quadraticCurveTo(shX - hw - 8, -14, -hw - 9 - sway, -1);
      g.lineTo(-hw - 4 - sway * .6, -5); g.lineTo(-hw - 1, 0); g.lineTo(-hw * .5, -7); g.lineTo(0, -2); g.lineTo(shX + 1, shY + 6);
    }, type === 'commander' ? '#3b0a18' : type === 'boss' ? '#23040f' : '#0b0d16', .9);
    if (type === 'boss' || type === 'nemesis') for (let i = 0; i < 4; i++) {
      const tx = -19 - (i % 2) * 5 - sway, ty = shY - 8 + i * 9 + ar * (i % 2 ? 3 : -3);
      const tube = () => { g.beginPath(); g.moveTo(shX - 3, shY + 4 + i); g.bezierCurveTo(-12, shY - 8 + i * 6, -16, ty + 8, tx, ty); };
      tube(); g.lineWidth = 3.4; g.strokeStyle = OUT; g.stroke(); tube(); g.lineWidth = 1.9; g.strokeStyle = type === 'boss' ? '#5c1230' : '#41165e'; g.stroke();
      glow(tx, ty, 4.2, eye); poly([tx, ty - 1.4, tx - 4, ty, tx, ty + 1.4], BONE, .5);
    }
    if (type === 'toxic' || type === 'healer') {
      const liq = type === 'toxic' ? '#a4ff2e' : '#5dffc4';
      fillPath(() => g.ellipse(shX - hw - 2.6, shY + 7, 3.2, 6.4, .18, 0, TAU), IRON);
      glow(shX - hw - 2.6, shY + 7, 10, liq, '88');
      fillPath(() => g.ellipse(shX - hw - 2.6, shY + 8, 1.9, 4.2, .18, 0, TAU), liq, 0);
      dot(shX - hw - 2.6, shY + 7 + (blink ? -2 : 2), .8, '#fff');
      line([shX - hw - 2, shY + 1, shX - 1, shY - 3, hx, hy + 3], IRON, .9);
    }

    /* ---------- pernas ---------- */
    if (D.flying) {
      for (const [dx, col] of [[-3, '#07080d'], [2, pants]]) limb(dx, hipY, dx - 1 + ar, -6, dx - 6 + ar * 2, -1, 2.2, col);
      glow(-4, 1, 11, eye, '55');
    } else {
      for (const [side, s, col] of [[-1, sw, blend(pants, OUT, .45)], [1, -sw, pants]]) {
        const x = side * 2 * w, fx = x + s * 2, lift = Math.max(0, s * side * .6);
        limb(x, hipY, fx + 2.4 + hu * .2, -7 * tall - lift, fx - .4, -1.4 - lift, 2.5 * Math.min(1.4, w), col);
        poly([fx - 2.2, -2.6 - lift, fx + 1.4, -2.8 - lift, fx + 5.4, .5 - lift, fx - 2.4, .5 - lift], '#0b0c12', .7);
      }
    }

    /* ---------- braço de trás ---------- */
    const aw = 2.3 * Math.min(1.7, w);
    limb(shX - 1.6, shY + 2, shX + 4.5, shY + 8 - ar, shX + 12.5, shY + 6.5 - ar * 1.6, aw, fleshD);
    hand(shX + 12.5, shY + 6.5 - ar * 1.6, fleshD);

    /* ---------- tronco ---------- */
    const torso = () => { g.moveTo(shX - hw, shY + 1); g.quadraticCurveTo(shX - hw * .3, shY - 3.4 - hu * .3, shX + hw * .85, shY); g.quadraticCurveTo(shX * .6 + hw * .9, shY + 7, hw * .42, hipY + 1); g.lineTo(-hw * .5, hipY + 1); g.quadraticCurveTo(shX * .5 - hw * .9, shY + 8, shX - hw, shY + 1); };
    const bare = L.coat === 'none';
    const tg = g.createLinearGradient(shX - hw, shY, shX + hw, hipY);
    tg.addColorStop(0, bare ? fleshD : '#06070c'); tg.addColorStop(.62, bare ? flesh : cloth); tg.addColorStop(1, bare ? flesh : clothL);
    fillPath(torso, tg, .9);
    // caixa torácica exposta e coração corrompido
    const rx = shX * .7 + hw * .18, ry = shY + 4;
    poly([rx - 1.6, ry - 1.4, rx + hw * .62, ry - 2.2, rx + hw * .4, ry + 6.4, rx - .4, ry + 7], '#1a060b', 0);
    for (let i = 0; i < 4; i++) line([rx - 1, ry + i * 2, rx + hw * .28, ry - .7 + i * 2, rx + hw * .52 - i * .3, ry + .2 + i * 2], BONE, .62);
    glow(rx + .4, ry + 2.4, 5, eye); dot(rx + .4, ry + 2.4, 1.25, eye); dot(rx + .4, ry + 2.4, .45, '#fff');
    // casaco em farrapos
    if (!bare) {
      const long = L.coat === 'robe' ? -1 : L.coat === 'short' ? hipY + 3 : -4.5;
      fillPath(() => {
        g.moveTo(shX - hw, shY + 2); g.quadraticCurveTo(shX - hw - 1.6, hipY, -hw - 3.4 - sway, long + 1);
        g.lineTo(-hw * .9 - sway * .5, long - 3.4); g.lineTo(-hw * .55, long + .6); g.lineTo(-hw * .2, long - 4); g.lineTo(shX * .3, long - .6);
        g.lineTo(shX * .5 - .6, hipY - 2); g.lineTo(shX * .8, shY + 2);
      }, L.coat === 'robe' ? blend(cloth, '#000000', .2) : cloth, .8);
      line([shX - hw * .2, shY + 1, shX * .5 - .6, hipY - 2], clothL, .7);
      if (L.coat === 'robe') poly([hw * .1, hipY, hw * .9 + sway * .4, -2, hw * .45, -5, hw * .1, -1], cloth, .7);
    }
    // gola alta
    if (!bare && L.head !== 'hood') poly([shX - 3.4, shY + .6, shX - 4.6, shY - 5.6, shX + .4, shY - 1.6, shX + hw * .7, shY - 3.6, shX + hw * .5, shY + 1], '#0d0f19', .7);
    // luz de borda nas costas: recorta a silhueta no escuro
    g.beginPath(); g.moveTo(shX - hw, shY + 1); g.quadraticCurveTo(shX - hw - 1.4, hipY - 2, -hw - (bare ? 0 : 2.6) - sway * .6, bare ? hipY : -6);
    g.lineWidth = .8; g.strokeStyle = eye + '99'; g.stroke();

    if (L.armor) {
      poly([shX - hw * .2, shY + .4, shX + hw, shY, shX * .7 + hw * .86, shY + 7.6, shX * .7, shY + 9.4], '#262b3b', .8);
      line([shX, shY + 2, shX + hw * .8, shY + 1.8], STEEL, .6);
      lit([shX * .8 + 1, shY + 5.4, shX * .7 + hw * .7, shY + 5], .5);
    }
    // ombreiras com espinhos
    if (w >= 1.1) for (const s of [-1, 1]) {
      const px = shX + s * hw * .86, py = shY + 1.4;
      fillPath(() => g.ellipse(px, py, 3.3 * Math.min(1.4, w), 2.7, s * .35, 0, TAU), L.armor ? '#2b3042' : fleshD, .8);
      poly([px - 1.2, py - 2, px + s * 3.4, py - (boss ? 9 : 6.4), px + 1.4, py - 1.8], BONE, .6);
      if (boss) poly([px - .4, py - 1.4, px + s * 6.2, py - 5, px + 1.6, py - .2], BONE, .5);
    }

    /* ---------- particularidades do corpo ---------- */
    if (type === 'explosive') {
      const c = blink ? '#fff0b0' : eye;
      glow(2, shY + 8, 13, c, '99');
      fillPath(() => g.ellipse(2.4, shY + 8, 5.6, 6.4, 0, 0, TAU), '#4a0d05', .9);
      for (const p of [[2.4, shY + 2, 0, shY + 7, 3.6, shY + 10, 1.6, shY + 14], [0, shY + 7, -2.6, shY + 9], [3.6, shY + 10, 7, shY + 8]]) { line(p, c, 1.1); line(p, '#fff', .35); }
    }
    if (type === 'splitter') { lit([shX + 1, shY - 2, shX - .6, shY + 4, shX * .5 + .8, shY + 8, -.4, hipY], 1.2); for (const dy of [2, 6, 10]) line([shX * .5 - 1.6, shY + dy, shX * .5 + 2.6, shY + dy + 1], BONE, .5); }
    if (type === 'regen') for (const [x, y, r] of [[-3, shY + 5, 2], [3, shY + 11, 1.6], [shX + 3, shY + 1, 1.3], [-1, hipY - 1, 1.2]]) { glow(x, y, r * 3, '#4dff9d', '88'); dot(x, y, r, '#9dffcb'); line([x, y, x + 3.4, y + 2.4], '#4dff9d', .5); }
    if (type === 'parasite') {
      fillPath(() => g.ellipse(shX - hw - .6, shY + 2, 5.6, 4.4, -.5, 0, TAU), '#323b12', .9);
      for (let i = 0; i < 3; i++) dot(shX - hw - 3 + i * 2.6, shY + .6 + (i % 2) * 2, 1, eye);
      for (let i = 0; i < 4; i++) line([shX - hw - 2 + i * 2, shY + 5, shX - hw - 7 + i * 3, shY + 10 + ar * (i % 2 ? 2 : -2), shX - hw - 6 + i * 3.4, shY + 16], i % 2 ? eye : '#6d8a1f', .7);
    }
    if (type === 'jumper' || type === 'runner' || type === 'speedboss') for (let i = 0; i < 4; i++) {
      const bx = shX - hw * .8 + i * .9, by = shY + 1 + i * 2.8;
      poly([bx, by - 1, bx - 6 - (type === 'speedboss' ? 6 : 0), by - 3.6 - sway * .5, bx + .6, by + 1.2], BONE, .5);
      if (type === 'speedboss') lit([bx, by, bx - 11, by - 3.6], .5);
    }

    /* ---------- cabeça: crânio fundo com olhos em brasa ---------- */
    if (L.hair) for (let i = 0; i < 6; i++) line([hx - 1 - i * .5, hy - hr + 1 + i, hx - 8 - i - sway, hy - 1 + i * 2.6, hx - 10 - i * 1.4 - sway * 1.6, hy + 4 + i * 2.8], i % 2 ? '#c9c6d8' : '#6c6880', .8);
    line([shX + .4, shY + .4, hx - 1.4, hy + 2.6], fleshD, 3);
    const hg = g.createLinearGradient(hx - hr, hy - hr, hx + hr, hy + hr);
    hg.addColorStop(0, fleshD); hg.addColorStop(.7, flesh); hg.addColorStop(1, blend(flesh, '#ffffff', .2));
    const open = L.head === 'scream' ? 4.6 : L.head === 'jaw' ? 3.4 : 1.6 + Math.max(0, ar) * .8;
    fillPath(() => { g.moveTo(hx - hr * .2, hy + 2); g.lineTo(hx + hr * .95, hy + 2.6 + open); g.lineTo(hx + hr * .15, hy + hr + .8 + open); g.lineTo(hx - hr * .6, hy + 2.6); }, fleshD, .8);
    poly([hx + .2, hy + 2, hx + hr * .9, hy + 1.8, hx + hr * .85, hy + 2.6 + open, hx + .6, hy + 2.8 + open * .5], '#160308', 0);
    for (let i = 0; i < 3; i++) {
      poly([hx + .9 + i * 1.15, hy + 1.9, hx + 1.5 + i * 1.15, hy + 3.7, hx + 2 + i * 1.15, hy + 1.9], BONE, 0);
      poly([hx + 1.1 + i * 1.05, hy + 2.7 + open, hx + 1.6 + i * 1.05, hy + 1.2 + open, hx + 2.1 + i * 1.05, hy + 2.7 + open], BONE, 0);
    }
    fillPath(() => { g.moveTo(hx - hr, hy - .6); g.bezierCurveTo(hx - hr, hy - hr * 1.35, hx + hr * .7, hy - hr * 1.35, hx + hr, hy - 1.6); g.lineTo(hx + hr * .72, hy + .2); g.lineTo(hx + hr * .95, hy + 2); g.lineTo(hx + .2, hy + 2.2); g.quadraticCurveTo(hx - hr, hy + 3, hx - hr, hy - .6); }, hg, .9);
    line([hx - hr * .5, hy - hr * .9, hx - hr * .1, hy - 1.6, hx - hr * .45, hy - .2], OUT, .5);
    fillPath(() => g.ellipse(hx + 1.9, hy - .9, 2.3, 1.7, -.18, 0, TAU), '#07040a', 0);
    glow(hx + 2.5, hy - .9, 4.6, eye); dot(hx + 2.5, hy - .9, .95, eye); dot(hx + 2.8, hy - 1.1, .38, '#fff');
    line([hx + 2.6, hy - 1, hx - 3.4, hy - 2.4 - ar * .5], eye + '66', .7);

    const h = L.head;
    if (h === 'hood') { fillPath(() => { g.moveTo(shX - 5, shY + 2); g.bezierCurveTo(hx - hr - 4, hy - 2, hx - hr, hy - hr - 4.6, hx + 1.4, hy - hr - 2.4); g.quadraticCurveTo(hx + hr + 1.6, hy - hr + .6, hx + hr + .4, hy - 1.4); g.quadraticCurveTo(hx, hy - 4.6, hx - 1.4, hy + .6); g.quadraticCurveTo(hx - 1.6, hy + 4, shX + 1.6, shY + 1); }, '#10131f', .8); lit([hx - hr, hy - 3.6, hx + 1.4, hy - hr - 2.2, hx + hr, hy - 2.6], .45); }
    if (h === 'helm') { fillPath(() => { g.moveTo(hx - hr - .6, hy + 1.6); g.bezierCurveTo(hx - hr - .6, hy - hr - 3, hx + hr, hy - hr - 3, hx + hr + .8, hy - 2); g.lineTo(hx - .6, hy - 2.2); g.lineTo(hx - 1.6, hy + 2); }, '#2b3042', .9); poly([hx - 2.4, hy - hr - 1.4, hx - 7.4, hy - hr - 4.6, hx - 3.6, hy - hr + 1], STEEL, .6); lit([hx - .4, hy - 2.6, hx + hr, hy - 2.4], .6); line([hx - hr, hy - 2, hx + hr * .5, hy - hr - 1], STEEL, .5); }
    if (h === 'plague') { fillPath(() => { g.moveTo(hx + .4, hy - 2.6); g.quadraticCurveTo(hx + hr + 3, hy - 2.4, hx + hr + 8, hy + 4.6); g.quadraticCurveTo(hx + hr, hy + 2.8, hx + .4, hy + 3); }, BONE, .8); dot(hx + 2.2, hy - .8, 1.7, '#07040a'); glow(hx + 2.2, hy - .8, 4, eye); dot(hx + 2.2, hy - .8, .9, eye); poly([hx - hr - 3, hy - 2.6, hx + hr + 2, hy - 4.4, hx + 2, hy - 5.2, hx + 1, hy - hr - 5, hx - hr + .6, hy - hr - 4, hx - hr + .4, hy - 4.6], '#0d0f19', .8); }
    if (h === 'veil') { fillPath(() => { g.moveTo(hx + hr, hy - 2.4); g.bezierCurveTo(hx + 1, hy - hr - 5, hx - hr - 3, hy - hr, hx - hr - 2 - sway * .5, hy + 9); g.lineTo(hx - hr + 1, hy + 4); g.quadraticCurveTo(hx - 2.6, hy - 3.6, hx + hr, hy - 2.4); }, '#d7d9d2', .7); g.beginPath(); g.ellipse(hx - .6, hy - hr - 5, 6, 1.8, 0, 0, TAU); g.lineWidth = 2.4; g.strokeStyle = eye + '44'; g.stroke(); g.lineWidth = .8; g.strokeStyle = eye; g.stroke(); }
    if (h === 'jaw') { line([hx - hr * .5, hy + 3.4, hx + 1, hy + hr + open + 1.6, hx + hr + .6, hy + 3.4 + open], STEEL, 1.3); poly([hx + hr * .6, hy + 2.6 + open, hx + hr + 1.6, hy - .6 + open, hx + hr + .4, hy + 3.4 + open], BONE, .5); }
    if (h === 'scream') for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(hx + 3, hy + 4, 7 + i * 3.6 + (ar > 0 ? 1.4 : 0), -.62, .62); g.lineWidth = 1; g.strokeStyle = eye + ['cc', '80', '40'][i]; g.stroke(); }
    if (h === 'lantern') { line([hx - 2, hy - hr, hx + 3, hy - hr - 6, hx + 9, hy - hr - 4], IRON, 1.1); glow(hx + 9, hy - hr - 1.4, 10, '#ffe08a', '99'); poly([hx + 7.4, hy - hr - 4, hx + 10.6, hy - hr - 4, hx + 11.4, hy - hr + .6, hx + 6.6, hy - hr + .6], '#ffe9a8', .8); }
    if (h === 'crown') { for (let i = 0; i < 5; i++) { const x = hx - 4.4 + i * 2.2, t = 5.4 + (i % 2 ? 0 : 2.6) - Math.abs(i - 2) * .5; poly([x - 1.1, hy - hr + .6, x, hy - hr - t, x + 1.1, hy - hr + .6], '#c9962a', .6); dot(x, hy - hr - t, .55, '#fff3b0'); } glow(hx, hy - hr - 3, 8, eye, '44'); }
    if (h === 'antlers') for (const [s, col] of [[-1, '#4a3d55'], [1, BONE]]) {
      const bx = hx - 1 + s * 1.6, by = hy - hr + .6;
      for (const [p, lw] of [[[bx, by, bx + s * 1.6 - 2, by - 4.6, bx - 5.4 + s * 1.6, by - 6.6, bx - 7 + s * 2.4, by - 10.6], 1.4], [[bx + s * 1.6 - 2, by - 4.6, bx + .6 + s * 2.4, by - 8.6], .9], [[bx - 5.4 + s * 1.6, by - 6.6, bx - 10, by - 7.4], .8]]) { line(p, OUT, lw + 1.1); line(p, col, lw); }
      glow(bx - 7 + s * 2.4, by - 10.6, 2.8, eye);
    }

    /* ---------- braço da frente, longo e com garras ---------- */
    const heavy = type === 'brute' || type === 'giant' || type === 'boss' || type === 'colossus';
    const ex = shX + 7, ey = shY + 9.5 + ar, fx = shX + 15.5, fy = shY + 10 + ar * 1.6 + (heavy ? 2 : 0);
    limb(shX + 1.4, shY + 2.4, ex, ey, fx, fy, aw * (heavy ? 1.45 : 1.05), flesh);
    if (!bare) limb(shX + .8, shY + 2.2, shX + 3.8, shY + 6 + ar * .5, ex, ey, aw * 1.15, cloth);
    if (heavy) { dot(fx, fy, 3.4, fleshD); for (const d of [-3, 0, 3]) poly([fx + 1, fy + d - 1.3, fx + 6.4, fy + d * 1.3, fx + 1, fy + d + 1.3], IRON, .5); lit([ex, ey, fx - 2, fy], .5); }
    hand(fx, fy, flesh);
    // correntes de quem já esteve preso
    if (type === 'common' || type === 'brute' || type === 'giant') for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(fx - 4 + Math.sin(i + ar) * .8, fy + 1.6 + i * 2.1, .8, 1.3, i % 2 ? .6 : -.6, 0, TAU); g.lineWidth = .6; g.strokeStyle = STEEL; g.stroke(); }

    if (type === 'digger') { line([shX + 4, shY + 16, shX + 19, shY - 2], '#3a2a1c', 1.8); fillPath(() => { g.moveTo(shX + 13, shY - 4); g.quadraticCurveTo(shX + 22, shY - 6, shX + 24, shY + 4); g.quadraticCurveTo(shX + 20, shY - .6, shX + 15, shY); }, STEEL, .8); }
    if (type === 'shielded') {
      glow(13, -18, 15, eye, '55');
      poly([10, -33, 17, -28, 17, -10, 12, -3, 8, -18], 'rgba(60,150,220,.30)', 0);
      g.strokeStyle = '#bfe8ff'; g.lineWidth = 1; g.stroke();
      lit([12.4, -27, 12.4, -10], .5); lit([9.6, -20, 16.4, -19], .5);
    }
    // névoa fria aos pés
    if (!D.flying) for (const [x, r] of [[-6 - sway, 9], [5, 7]]) { const gr = g.createRadialGradient(x, 0, 0, x, 0, r * w); gr.addColorStop(0, eye + '30'); gr.addColorStop(1, eye + '00'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, 0, r * w, 3, 0, 0, TAU); g.fill(); }
  }

  window.QZ_ZOMBIE_ART = { paint, keys: Object.keys(LOOK) };
})();
