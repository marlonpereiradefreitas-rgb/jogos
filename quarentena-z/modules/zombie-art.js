/* Quarentena Z — infectados cibernéticos, desenhados por código.
 * Espaço local: +x é a frente, os pés ficam em (0,0) e o corpo sobe até perto de y = -32.
 * O resultado é guardado em sprites pelo jogo, então o detalhe não pesa por quadro.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = '#0d111c', METAL = '#7c879f', DARK = '#2a3144';

  /* eye: cor do olho/implante; hunch: inclinação; wide: largura do tronco */
  const LOOK = {
    common:    { eye: '#ff3b5c' },
    runner:    { eye: '#ffb02a', hunch: 3.2, wide: .82, legs: 'blade', head: 'mohawk' },
    camo:      { eye: '#3dffa0', head: 'hood' },
    flyer:     { eye: '#4af2ff', wide: .9 },
    armored:   { eye: '#ffd23f', wide: 1.15, head: 'helmet' },
    toxic:     { eye: '#b6ff2a', head: 'mask' },
    giant:     { eye: '#ff5a2a', wide: 1.3, head: 'jaw' },
    healer:    { eye: '#3dffa0', head: 'halo' },
    explosive: { eye: '#ff3b2a', head: 'jaw' },
    brute:     { eye: '#ff7a1a', wide: 1.35, hunch: 2, head: 'jaw' },
    splitter:  { eye: '#ff4fd8' },
    screamer:  { eye: '#d9a6ff', head: 'scream', wide: .9 },
    shielded:  { eye: '#4ac8ff', head: 'helmet', wide: 1.1 },
    digger:    { eye: '#ffd23f', hunch: 2.6, head: 'lamp' },
    parasite:  { eye: '#c8ff4a', hunch: 2 },
    regen:     { eye: '#3dffa0', wide: 1.15 },
    jumper:    { eye: '#ffcf4a', legs: 'blade', hunch: 2, wide: .9 },
    commander: { eye: '#ffd23f', wide: 1.15, head: 'crown' },
    colossus:  { eye: '#ff3b5c', wide: 1.5, head: 'helmet' },
    speedboss: { eye: '#4af2ff', wide: 1.1, hunch: 3.4, legs: 'blade', head: 'horns' },
    nemesis:   { eye: '#e879f9', wide: 1.35, head: 'horns' },
    boss:      { eye: '#ff2d6a', wide: 1.4, hunch: 1.6, head: 'horns' }
  };

  function mix(h, f) {
    const n = parseInt(h.slice(1), 16), t = f < 0 ? 0 : 255, p = Math.abs(f);
    const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * p));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function paint(g, type, D, sw, ar, blink) {
    const L = LOOK[type] || LOOK.common, eye = L.eye;
    const w = L.wide || 1, hu = L.hunch || 0;
    g.lineJoin = 'round'; g.lineCap = 'round';

    const poly = (pts, fill, line) => {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath(); g.fillStyle = fill; g.fill();
      if (line !== false) { g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); }
    };
    const circ = (x, y, r, fill, line) => {
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill();
      if (line !== false) { g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); }
    };
    const limb = (pts, width, col) => {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.lineWidth = width + 1.5; g.strokeStyle = OUT; g.stroke();
      g.lineWidth = width; g.strokeStyle = col; g.stroke();
      g.lineWidth = width * .3; g.strokeStyle = mix(col, .28); g.stroke();
    };
    const glow = (x, y, r, col) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    };
    const line = (x0, y0, x1, y1, col, width) => {
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
      g.lineWidth = (width || .9) * 2.8; g.strokeStyle = col + '40'; g.stroke();
      g.lineWidth = width || .9; g.strokeStyle = col; g.stroke();
    };
    const claws = (x, y) => { for (const d of [-1.3, 0, 1.3]) line(x, y + d * .5, x + 2.8, y + d, '#e8eefc', .6); };

    const hipY = -11, shY = -22, shX = hu, headX = hu * 1.5 + 1, headY = -26.5 + hu * .7;
    const skin = D.skin, cloth = D.cloth, pants = D.pants;

    /* costas: mochilas, lâminas e tentáculos ficam atrás do corpo */
    if (type === 'flyer') {
      for (const [dx, dy, len] of [[-2, -20, 15], [-4, -16, 12]]) {
        poly([[dx, dy], [dx - len, dy - 9 - ar * 4], [dx - len * .8, dy + 1 - ar * 2], [dx - len * .4, dy + 3]], '#1c2438');
        line(dx, dy, dx - len, dy - 9 - ar * 4, eye, 1.1);
      }
    }
    if (type === 'speedboss') for (let i = 0; i < 4; i++) { poly([[-3, -23 + i * 3.4], [-15 + i, -30 + i * 4.6], [-4, -20 + i * 3.4]], '#10233c'); line(-3, -23 + i * 3.4, -15 + i, -30 + i * 4.6, eye, .9); }
    if (type === 'boss' || type === 'nemesis') for (let i = 0; i < 3; i++) {
      const c = type === 'boss' ? '#8a2f52' : '#6a2a8a';
      const tip = [-14 - i, -30 + i * 9 + ar * 3];
      g.beginPath(); g.moveTo(-4, -19 + i * 3); g.quadraticCurveTo(-14, -18 + i * 6 - ar * 4, tip[0], tip[1]);
      g.lineWidth = 4.2; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 2.8; g.strokeStyle = c; g.stroke();
      glow(tip[0], tip[1], 4, eye); circ(tip[0], tip[1], 1.3, eye, false);
    }
    if (type === 'toxic' || type === 'healer') {
      const liquid = type === 'toxic' ? '#9dff2a' : '#3dffc0';
      poly([[-10, -24], [-4, -24], [-4, -12], [-10, -12]], DARK);
      glow(-7, -18, 8, liquid);
      poly([[-9, -22], [-5, -22], [-5, -14], [-9, -14]], liquid);
      circ(-7, -18 + (blink ? -2 : 1.5), 1, '#ffffff', false);
    }
    if (type === 'commander') { poly([[-4, -23], [-13 - ar, -6], [-7, -5], [-2, -12]], '#7a1f38'); line(-4, -23, -13 - ar, -6, '#ffd23f', .7); }

    /* pernas */
    if (D.flying) {
      limb([[-3, hipY], [-5 + ar, -6], [-9 + ar * 2, -3]], 3, pants);
      limb([[2, hipY], [1 + ar, -5], [-3 + ar * 2, -1]], 3, pants);
      for (const x of [-9, -3]) { glow(x + ar * 2, 0, 5, '#4af2ff'); circ(x + ar * 2, -1.5, 1.6, '#4af2ff'); }
    } else {
      for (const [side, s, col] of [[-1, sw, mix(pants, -.3)], [1, -sw, pants]]) {
        const hx = side * 2.4 * w, fx = hx + s * 1.5, lift = Math.max(0, s * side * .5);
        if (L.legs === 'blade') {
          limb([[hx, hipY], [fx - 3.5, -6 - lift]], 3, col);
          limb([[fx - 3.5, -6 - lift], [fx + .5, -1 - lift]], 2, METAL);
          limb([[fx + .5, -1 - lift], [fx + 3.6, -.6 - lift]], 1.6, METAL);
          circ(fx - 3.5, -6 - lift, 1.4, eye);
        } else {
          limb([[hx, hipY], [fx + 1, -6 - lift], [fx, -2 - lift]], 3.6 * Math.min(1.3, w), col);
          poly([[fx - 2.6, -3.2 - lift], [fx + 1.6, -3.2 - lift], [fx + 4, -1 - lift], [fx + 4, .4 - lift], [fx - 2.6, .4 - lift]], '#161b29');
          if (side > 0) line(fx - 2, -.6 - lift, fx + 3.4, -.6 - lift, eye, .6);
        }
      }
    }

    /* braço de trás (cibernético) */
    const armW = 3 * Math.min(1.45, w);
    limb([[shX - 2, shY + 2], [shX + 4, shY + 5 - ar], [shX + 11, shY + 3 - ar]], armW, mix(METAL, -.2));
    claws(shX + 11.4, shY + 3 - ar);

    /* tronco */
    const hw = 6 * w;
    poly([[shX - hw, shY], [shX + hw * .9, shY - .6], [hw * .72, hipY + 1], [-hw * .72, hipY + 1]], cloth);
    poly([[shX - hw, shY], [shX - hw * .35, shY], [-hw * .25, hipY + 1], [-hw * .72, hipY + 1]], 'rgba(0,0,0,.28)', false);
    poly([[-hw * .76, hipY - 1], [hw * .76, hipY - 1], [hw * .72, hipY + 1.4], [-hw * .72, hipY + 1.4]], '#161b29');
    circ(0, hipY + .2, 1.1, eye, false);
    // rasgo com carne e costela metálica
    poly([[shX * .6 + 1, shY + 4], [shX * .6 + 5 * w, shY + 3], [shX * .5 + 4 * w, shY + 8], [shX * .5 + 1.6, shY + 7]], mix(skin, -.25), false);
    for (const dy of [4.6, 6.4]) line(shX * .55 + 1.6, shY + dy, shX * .55 + 4.4 * w, shY + dy - .5, '#d5ddf0', .55);
    // núcleo cibernético no peito
    const cx = shX * .7 - 2 * w, cy = shY + 4.2;
    glow(cx, cy, 4.6, eye); circ(cx, cy, 1.7, eye); circ(cx, cy, .7, '#ffffff', false);

    if (type === 'armored' || type === 'colossus' || type === 'shielded') {
      poly([[shX - hw * .9, shY + 1], [shX + hw, shY + .4], [shX * .6 + hw * .8, shY + 8], [shX * .6 - hw * .7, shY + 8]], '#59647c');
      line(shX - hw * .7, shY + 2.4, shX + hw * .8, shY + 2, '#aab6d0', .9);
      line(shX * .6 - hw * .5, shY + 6, shX * .6 + hw * .6, shY + 6, eye, .8);
    }
    if (type === 'explosive') {
      glow(2, -16, 9, blink ? '#fff2a0' : '#ff3b2a');
      circ(2, -16, 4.6, blink ? '#fff2a0' : '#ff3b2a');
      line(-2.4, -16, 6.4, -16, OUT, 1); circ(2, -16, 1.4, '#ffffff', false);
    }
    if (type === 'splitter') { line(shX, shY, 0, hipY, '#ff4fd8', 1.4); for (const dy of [3, 7]) line(shX - 2.6, shY + dy, shX + 2.6, shY + dy + .6, '#ff4fd8', .6); }
    if (type === 'regen') for (const [x, y, r] of [[-4, -19, 2.4], [3, -14, 1.9], [4, -20, 1.4]]) { glow(x + shX * .5, y, r * 2.4, '#3dffa0'); circ(x + shX * .5, y, r, '#7dffc0'); }
    if (type === 'parasite') { g.beginPath(); g.ellipse(shX - 4, shY + 1, 5, 3.6, -.4, 0, TAU); g.fillStyle = '#5b7a1e'; g.fill(); g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); for (let i = 0; i < 3; i++) { line(shX - 6 + i * 2, shY + 3, shX - 9 + i * 3, shY + 8 + ar, '#c8ff4a', .7); circ(shX - 6 + i * 2, shY, .9, '#f4ffc0', false); } }

    /* ombreiras */
    if (w >= 1.1) for (const s of [-1, 1]) {
      circ(shX + s * hw * .92, shY + 1, 2.8 * w * .82, s < 0 ? DARK : '#4a5572');
      if (type === 'colossus' || type === 'boss' || type === 'brute') poly([[shX + s * hw - 1.4, shY - 1.6], [shX + s * (hw + 2.4), shY - 6], [shX + s * hw + 1.4, shY - .6]], '#cbd5ec');
    }

    /* cabeça */
    const hr = type === 'brute' || type === 'giant' || type === 'colossus' ? 4.6 : 5.4;
    circ(headX, headY, hr, skin);
    poly([[headX - hr * .9, headY + 1], [headX - hr * .3, headY + hr * .9], [headX - hr * .8, headY + hr * .5]], 'rgba(0,0,0,.25)', false);
    poly([[headX - hr, headY - 1], [headX - 1, headY - hr], [headX + 1.6, headY - hr * .9], [headX - 2.4, headY - 2]], mix(skin, -.35), false);
    // placa metálica e olho artificial
    poly([[headX + .4, headY - 2.8], [headX + hr, headY - 2.2], [headX + hr, headY + .8], [headX + 1, headY + .4]], METAL);
    glow(headX + 3.4, headY - .9, 3.8, eye); circ(headX + 3.4, headY - .9, 1.25, eye, false); circ(headX + 3.8, headY - 1.2, .45, '#ffffff', false);
    circ(headX - .2, headY - .6, .9, '#1a0508', false);
    poly([[headX + .6, headY + 2.2], [headX + 4.6, headY + 1.8], [headX + 3.6, headY + 4], [headX + 1.4, headY + 3.8]], '#2a0b12');
    for (let i = 0; i < 3; i++) poly([[headX + 1.2 + i, headY + 2.2], [headX + 1.9 + i, headY + 2.1], [headX + 1.6 + i, headY + 3]], '#e8eefc', false);

    const h = L.head;
    if (h === 'mohawk') for (let i = 0; i < 4; i++) line(headX + 2 - i * 2.2, headY - hr + .6, headX + .4 - i * 2.8, headY - hr - 4 + i * .6, eye, 1.2);
    if (h === 'hood') { poly([[headX - hr - 1.4, headY + 2], [headX - hr, headY - 4], [headX - 1, headY - hr - 2], [headX + 4, headY - hr + .6], [headX + 1, headY - 3], [headX - 2, headY + 3.6]], '#2b3a36'); line(headX - hr, headY - 3.4, headX + 3.6, headY - hr + .8, eye, .7); }
    if (h === 'helmet') { poly([[headX - hr - .6, headY - .4], [headX - hr + .6, headY - 4.6], [headX, headY - hr - 1.8], [headX + 4, headY - hr], [headX + hr + .8, headY - 2.6], [headX - .6, headY - 2.2]], '#4a5572'); line(headX - 3, headY - hr - .2, headX + 4.6, headY - 3.4, eye, .9); }
    if (h === 'mask') { poly([[headX + .4, headY + .8], [headX + hr + .6, headY + .6], [headX + hr - .4, headY + 4.6], [headX + 1, headY + 4.4]], DARK); circ(headX + hr + .2, headY + 3, 1.8, '#4a5572'); circ(headX + hr + .2, headY + 3, .8, eye, false); }
    if (h === 'jaw') { poly([[headX - 1.4, headY + 2.4], [headX + hr + .8, headY + 2], [headX + hr - .6, headY + 6], [headX + .4, headY + 5.6]], '#59647c'); for (let i = 0; i < 4; i++) poly([[headX + .4 + i * 1.3, headY + 2.4], [headX + 1.4 + i * 1.3, headY + 2.3], [headX + .9 + i * 1.3, headY + 3.8]], '#f4f7ff', false); }
    if (h === 'scream') { g.beginPath(); g.ellipse(headX + 3, headY + 3.4, 2.4, 3.2, 0, 0, TAU); g.fillStyle = '#2a0b12'; g.fill(); g.lineWidth = .9; g.strokeStyle = OUT; g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(headX + 4, headY + 3, 5 + i * 3 + (ar > 0 ? 1 : 0), -.7, .7); g.lineWidth = .8; g.strokeStyle = eye + (i ? '88' : 'dd'); g.stroke(); } }
    if (h === 'lamp') { circ(headX + 1, headY - hr, 2.6, '#8a6a14'); glow(headX + 6, headY - hr - .4, 7, '#fff2a0'); circ(headX + 2.6, headY - hr - .4, 1.3, '#fff2a0'); }
    if (h === 'halo') { g.beginPath(); g.ellipse(headX, headY - hr - 3.6, 5.4, 1.9, 0, 0, TAU); g.lineWidth = 2.6; g.strokeStyle = '#3dffa055'; g.stroke(); g.lineWidth = 1; g.strokeStyle = '#b8ffe0'; g.stroke(); }
    if (h === 'crown') for (let i = -1; i <= 1; i++) { poly([[headX + i * 3.4 - 1.5, headY - hr + .8], [headX + i * 3.4, headY - hr - 5 + Math.abs(i) * 1.4], [headX + i * 3.4 + 1.5, headY - hr + .8]], '#ffd23f'); circ(headX + i * 3.4, headY - hr - 5 + Math.abs(i) * 1.4, .9, '#ffffff', false); }
    if (h === 'horns') for (const s of [-1, 1]) { poly([[headX + s * 1.6 - 1.4, headY - hr + 1], [headX + s * 6.4 - 1, headY - hr - 6], [headX + s * 2.4 + 1.6, headY - hr + .4]], '#3a2a44'); line(headX + s * 2, headY - hr, headX + s * 6.4 - 1, headY - hr - 6, eye, .8); }

    /* braço da frente */
    const thick = type === 'brute' || type === 'giant' || type === 'boss';
    limb([[shX + 1, shY + 2.4], [shX + 5, shY + 7 + ar], [shX + 11.5, shY + 6 + ar]], armW * (thick ? 1.35 : 1), skin);
    line(shX + 5.4, shY + 7 + ar, shX + 10, shY + 6.2 + ar, eye, .6);
    if (thick) { circ(shX + 11.6, shY + 6 + ar, 3.6, METAL); circ(shX + 11.6, shY + 6 + ar, 1.2, eye, false); }
    claws(shX + 12, shY + 6 + ar);

    if (type === 'digger') { limb([[shX + 9, shY + 7], [shX + 14, shY + 4]], 3, DARK); poly([[shX + 13, shY + 1], [shX + 20, shY + 3.4 + (blink ? 1 : -1)], [shX + 14, shY + 7]], '#cbd5ec'); line(shX + 14, shY + 2.6, shX + 18, shY + 4.6, OUT, .7); }
    if (type === 'shielded') {
      glow(11, -15, 13, '#4ac8ff');
      poly([[9, -27], [14, -23], [14, -8], [9, -4], [7, -15]], 'rgba(74,200,255,.34)', false);
      g.lineWidth = 1.2; g.strokeStyle = '#bfeeff'; g.stroke();
      for (const y of [-21, -15, -9]) line(8, y, 13.4, y - 1, '#4ac8ff', .7);
    }
  }

  window.QZ_ZOMBIE_ART = { paint, keys: Object.keys(LOOK) };
})();
