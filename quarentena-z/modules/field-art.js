/* Itens de campo: minas, portais, barricadas e bombardeio. Só desenho: nada aqui muda a partida. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, OUT = '#090b12';

  function oval(g, x, y, rx, ry, fill, stroke, lw) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }

  /* Mina de proximidade: disco blindado de quatro garras, visor que pisca. Centro em (0,0). */
  function mine(g, t, seed, stacks) {
    const hot = (((t * 5) + seed * 0.1) | 0) % 2 === 0, led = hot ? '#ff3b52' : '#ffb020';
    oval(g, 0, 3, 11, 5.5, 'rgba(0,0,0,.4)');
    g.lineCap = 'round';
    for (const [x, y] of [[-10, -3], [10, -3], [-8, 4], [8, 4]]) {
      g.strokeStyle = OUT; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke();
      g.strokeStyle = '#7b879c'; g.lineWidth = 2; g.stroke();
    }
    oval(g, 0, 1, 8.5, 5.4, '#171b28', OUT, 1.4);
    oval(g, 0, -1.5, 8.5, 5.4, '#39435a', OUT, 1.4);
    oval(g, 0, -2, 5.6, 3.4, '#20263a', led, 1);
    g.globalAlpha *= 0.35; oval(g, 0, -3, 7, 5, led); g.globalAlpha /= 0.35;
    oval(g, 0, -3, 2.4, 2, led); oval(g, -0.7, -3.6, 0.8, 0.6, '#fff');
    if (stacks > 1) {
      g.fillStyle = 'rgba(9,11,18,.92)'; g.fillRect(-8, 6, 16, 10);
      g.fillStyle = '#ffd23f'; g.font = 'bold 9px "Segoe UI",sans-serif'; g.textAlign = 'center';
      g.fillText('x' + stacks, 0, 14); g.textAlign = 'left';
    }
  }

  /* Portal: arco em pé sobre um emissor, com redemoinho. */
  function gate(g, x, y, col, t, spin) {
    g.save(); g.translate(x, y);
    oval(g, 0, 8, 20, 7, '#1a1f30', OUT, 1.6);
    oval(g, 0, 6, 15, 5, null, col, 1.5);
    g.save(); g.translate(0, -12);
    const a = g.globalAlpha;
    g.globalAlpha = a * 0.28; oval(g, 0, 0, 20, 26, col);
    g.globalAlpha = a * 0.85; oval(g, 0, 0, 13, 19, '#0b0820');
    g.globalAlpha = a; g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const r = 3 + i * 2.6, s = t * spin * (3 - i * 0.4) + i * 1.7;
      g.lineWidth = 1.8; g.beginPath(); g.ellipse(0, 0, r, r * 1.45, 0, s, s + 2.6); g.stroke();
    }
    oval(g, 0, 0, 2.4, 3.2, '#fff');
    oval(g, 0, 0, 14, 20, null, OUT, 4.5); oval(g, 0, 0, 14, 20, null, '#8b93ad', 2.4);
    for (let i = 0; i < 6; i++) {
      const q = i * TAU / 6 + 0.52;
      oval(g, Math.cos(q) * 14, Math.sin(q) * 20, 2.6, 2.6, col, OUT, 1);
    }
    g.restore(); g.restore();
  }
  function portal(g, pt, t) {
    gate(g, pt.inX, pt.inY, '#c084fc', t, 1);
    gate(g, pt.outX, pt.outY, '#38bdf8', t, -1);
  }

  /* Barricada: postes de energia com grade elétrica; o anel marca a área de efeito. */
  function barricade(g, b, t) {
    const a = Math.max(0, Math.min(1, b.duration / 1.5));
    g.save(); g.translate(b.x, b.y);
    g.globalAlpha = a * 0.16; oval(g, 0, 0, 55, 55, '#38bdf8');
    g.globalAlpha = a * 0.75; g.setLineDash([7, 6]); g.lineDashOffset = -t * 20;
    oval(g, 0, 0, 55, 55, null, '#38bdf8', 1.6); g.setLineDash([]);
    g.globalAlpha = a;
    const xs = [-30, 0, 30];
    for (const x of xs) oval(g, x, 9, 7, 3, 'rgba(0,0,0,.4)');
    g.lineJoin = 'round';
    for (let row = 0; row < 3; row++) {
      const y = -13 + row * 7;
      g.strokeStyle = row === 1 ? '#e0f7ff' : '#38bdf8'; g.lineWidth = row === 1 ? 1.2 : 2;
      g.beginPath(); g.moveTo(xs[0], y);
      for (let i = 1; i <= 8; i++) {
        g.lineTo(xs[0] + i * 7.5, y + Math.sin(t * 23 + i * 2.1 + row * 4) * 2.6 * (i < 8 ? 1 : 0));
      }
      g.stroke();
    }
    for (const x of xs) {
      g.fillStyle = OUT; g.fillRect(x - 5, -18, 10, 28);
      g.fillStyle = '#4a566f'; g.fillRect(x - 3.5, -16.5, 7, 25);
      g.fillStyle = '#ffb020'; g.fillRect(x - 3.5, -2, 7, 3); g.fillRect(x - 3.5, 4, 7, 3);
      oval(g, x, -19, 4, 3.4, '#7dd3fc', OUT, 1.2);
    }
    g.restore();
  }

  /* Bombardeio: mira no chão e um míssil caindo. `f` vai de 1 (no alto) a 0 (impacto). */
  function bomb(g, b) {
    const f = b.wait > 0 ? 0 : b.fall / 0.55, r = 10 + (b.wait > 0 ? 0 : f * 38);
    g.save(); g.translate(b.x, b.y);
    g.strokeStyle = '#ff4a36'; g.lineWidth = 1.6;
    oval(g, 0, 0, r, r * 0.62, 'rgba(255,60,40,.14)', '#ff4a36', 1.6);
    g.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 0.62], [0, -0.62]]) {
      g.moveTo(dx * (r - 4), dy * (r - 4)); g.lineTo(dx * (r + 6), dy * (r + 6));
    }
    g.stroke();
    if (b.wait <= 0) {
      g.translate(0, -(1 - f) * 320);
      const tail = g.createLinearGradient(0, -52, 0, -16);
      tail.addColorStop(0, 'rgba(255,190,60,0)'); tail.addColorStop(1, 'rgba(255,230,140,.95)');
      g.fillStyle = tail; g.beginPath(); g.moveTo(-4, -16); g.lineTo(0, -52); g.lineTo(4, -16); g.fill();
      g.strokeStyle = OUT; g.lineWidth = 1.4; g.lineJoin = 'round';
      g.fillStyle = '#b8323a';
      g.beginPath(); g.moveTo(-4, -14); g.lineTo(-10, -20); g.lineTo(-4, -8);
      g.moveTo(4, -14); g.lineTo(10, -20); g.lineTo(4, -8); g.fill(); g.stroke();
      g.fillStyle = '#4a566f';
      g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(7, -2, 4.5, -16); g.lineTo(-4.5, -16);
      g.quadraticCurveTo(-7, -2, 0, 6); g.fill(); g.stroke();
      g.fillStyle = '#ffd23f'; g.fillRect(-5, -9, 10, 3);
    }
    g.restore();
  }

  window.QZ_FIELD_ART = { mine, portal, barricade, bomb };
})();
