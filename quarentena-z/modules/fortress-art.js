/* Quarentena Z — a fortaleza defendida no fim da pista.
 * Volume em 3/4: rocha elevada, muralha grossa (topo + face), quatro bastiões, torre de menagem,
 * portão com grade e canhões. O prédio de cada mapa coroa a torre central.
 * Pintada uma vez no cenário: não custa nada durante o combate. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = '#0a0d16';
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
  }
  function paint(g, o) {
    const stone = o.stone, hi = o.hi, roofC = o.roof, mark = o.mark, gold = '#e8c66a';
    const path = pts => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); };
    const poly = (pts, fill, w) => { path(pts); g.fillStyle = fill; g.fill(); if (w !== 0) { g.lineWidth = w || 1.2; g.strokeStyle = OUT; g.stroke(); } };
    const vgrad = (y0, y1, a, b) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    const hgrad = (x0, x1, c) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, shade(c, -.05)); gr.addColorStop(.32, shade(c, .3)); gr.addColorStop(.6, c); gr.addColorStop(1, shade(c, -.55)); return gr; };
    const glow = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const line = (x0, y0, x1, y1, col, w) => { g.strokeStyle = col; g.lineWidth = w || 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    // fiadas de pedra dentro de um retângulo
    const bricks = (x, y, w, h, row) => {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      for (let j = 0, yy = y; yy < y + h; j++, yy += row) {
        line(x, yy, x + w, yy, 'rgba(0,0,0,.34)'); line(x, yy + 1.2, x + w, yy + 1.2, 'rgba(255,255,255,.09)');
        for (let xx = x - (j % 2) * 8; xx < x + w; xx += 16) line(xx, yy, xx, yy + row, 'rgba(0,0,0,.3)');
      }
      g.restore();
    };
    const merlons = (x0, x1, y, h) => { for (let x = x0; x + 7 <= x1 + .5; x += 11.5) { poly([[x, y], [x, y - h], [x + 7, y - h], [x + 7, y]], shade(hi, .05), 1); poly([[x + 7, y], [x + 7, y - h], [x + 9.5, y - h - 2.5], [x + 9.5, y - 2.5]], shade(stone, -.4), .8); poly([[x, y - h], [x + 2.5, y - h - 2.5], [x + 9.5, y - h - 2.5], [x + 7, y - h]], shade(hi, .35), .8); } };
    const slit = (x, y, h) => { glow(x, y + h / 2, h, mark); poly([[x - 2, y + h], [x - 2, y + 2], [x, y], [x + 2, y + 2], [x + 2, y + h]], '#fff1bd', .9); };
    const flag = (x, y, h, s) => { line(x, y, x, y - h, '#d8deea', 1.6); poly([[x, y - h], [x + s * 19, y - h + 3], [x + s * 13, y - h + 7], [x + s * 19, y - h + 12], [x, y - h + 10]], mark, 1); };
    // bastião cilíndrico: corpo, friso saliente, ameias e telhado pontudo
    const tower = (cx, base, r, h, roofH, side) => {
      const top = base - h;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx + 6, base + 3, r + 6, r * .42, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(cx - r - 3, base); g.lineTo(cx - r, top); g.lineTo(cx + r, top); g.lineTo(cx + r + 3, base); g.ellipse(cx, base, r + 3, r * .36, 0, 0, Math.PI); g.closePath();
      g.fillStyle = hgrad(cx - r, cx + r, stone); g.fill(); g.lineWidth = 1.6; g.strokeStyle = OUT; g.stroke();
      g.save(); g.clip();
      for (let j = 0, y = top + 9; y < base + 6; y += 9, j++) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, y, r + 2, r * .36, 0, 0, Math.PI); g.stroke(); for (let a = (j % 2) * .22 + .12; a < Math.PI; a += .44) line(cx + Math.cos(a) * r, y + Math.sin(a) * r * .36, cx + Math.cos(a) * r, y - 9 + Math.sin(a) * r * .36, 'rgba(0,0,0,.24)'); }
      g.restore();
      slit(cx - r * .28, top + 20, 12); if (h > 70) slit(cx - r * .28, top + 44, 12);
      // friso saliente
      g.beginPath(); g.moveTo(cx - r - 4, top - 6); g.lineTo(cx - r - 4, top + 3); g.ellipse(cx, top + 3, r + 4, (r + 4) * .34, 0, Math.PI, 0, true); g.lineTo(cx + r + 4, top - 6); g.closePath();
      g.fillStyle = hgrad(cx - r - 4, cx + r + 4, hi); g.fill(); g.lineWidth = 1.3; g.strokeStyle = OUT; g.stroke();
      g.beginPath(); g.ellipse(cx, top - 6, r + 4, (r + 4) * .34, 0, 0, TAU); g.fillStyle = shade(stone, -.25); g.fill(); g.stroke();
      line(cx - r - 3, top + 4, cx - r + 5, top + 8, gold, 1.6);
      for (let i = -2; i <= 2; i++) { const x = cx + i * (r + 1) * .46, y = top - 6 + Math.sqrt(Math.max(0, 1 - (i * .46) ** 2)) * (r + 4) * .34; poly([[x - 3.4, y], [x - 3.4, y - 6], [x + 3.4, y - 6], [x + 3.4, y]], hgrad(x - 3.4, x + 3.4, hi), .9); }
      if (roofH) {
        const y = top - 9;
        g.beginPath(); g.moveTo(cx - r, y); g.quadraticCurveTo(cx - r * .38, y - roofH * .35, cx, y - roofH); g.quadraticCurveTo(cx + r * .38, y - roofH * .35, cx + r, y); g.ellipse(cx, y, r, r * .3, 0, 0, Math.PI); g.closePath();
        g.fillStyle = hgrad(cx - r, cx + r, roofC); g.fill(); g.lineWidth = 1.5; g.strokeStyle = OUT; g.stroke();
        g.save(); g.clip(); for (let yy = y - 6; yy > y - roofH; yy -= 7) { g.strokeStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(cx, yy, r, r * .3, 0, 0, Math.PI); g.stroke(); } g.restore();
        line(cx, y - roofH, cx, y - roofH - 8, gold, 2.2); g.fillStyle = gold; g.beginPath(); g.arc(cx, y - roofH - 9, 2.6, 0, TAU); g.fill();
        flag(cx, y - roofH - 10, 14, side);
      }
    };
    const cannon = (x, y, ang) => {
      g.save(); g.translate(x, y); g.rotate(ang);
      poly([[-2, -4], [16, -3], [16, 3], [-2, 4]], vgrad(-4, 4, '#8b95a8', '#1b2130'), 1.2); poly([[15, -4], [19, -4], [19, 4], [15, 4]], '#2a3142', 1);
      g.restore();
      g.fillStyle = '#151a27'; g.beginPath(); g.arc(x, y + 1, 5.4, 0, TAU); g.fill(); g.strokeStyle = gold; g.lineWidth = 1.2; g.stroke();
    };

    const cx = 884;
    // 1) rochedo que ergue a fortaleza do chão
    g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.ellipse(cx + 10, 322, 104, 28, 0, 0, TAU); g.fill();
    const rockTop = [[796, 282], [818, 250], [952, 250], [974, 282], [956, 312], [814, 312]];
    poly([[796, 282], [814, 312], [956, 312], [974, 282], [970, 300], [952, 326], [930, 320], [910, 332], [860, 332], [842, 321], [818, 326], [800, 302]], vgrad(282, 332, shade(stone, -.28), shade(stone, -.68)), 1.6);
    for (const [x, y, dx] of [[808, 300, 4], [834, 315, -3], [866, 318, 2], [904, 320, -4], [936, 314, 3], [962, 296, -3]]) { line(x, y - 8, x + dx, y + 8, 'rgba(0,0,0,.45)', 1.4); line(x + 3, y - 7, x + dx + 3, y + 7, 'rgba(255,255,255,.08)', 1); }
    poly(rockTop, shade(stone, -.15), 1.4);

    // 2) muralha e bastiões de trás
    poly([[830, 262], [830, 212], [938, 212], [938, 262]], vgrad(212, 262, stone, shade(stone, -.35)), 1.4); bricks(830, 212, 108, 50, 9); merlons(836, 934, 212, 8);
    tower(824, 258, 13, 70, 30, -1); tower(944, 258, 13, 70, 30, 1);

    // 3) torre de menagem em 3D (face, lado e telhado plano)
    const kx0 = cx - 38, kx1 = cx + 30, kTop = 178, kBase = 268, d = 14;
    poly([[kx1, kBase], [kx1 + d, kBase - d], [kx1 + d, kTop - d], [kx1, kTop]], vgrad(kTop, kBase, shade(stone, -.38), shade(stone, -.62)), 1.4);
    poly([[kx0, kBase], [kx0, kTop], [kx1, kTop], [kx1, kBase]], vgrad(kTop, kBase, shade(hi, .02), shade(stone, -.2)), 1.6); bricks(kx0, kTop, kx1 - kx0, kBase - kTop, 10);
    poly([[kx0, kTop], [kx0 + d, kTop - d], [kx1 + d, kTop - d], [kx1, kTop]], shade(stone, -.08), 1.4);
    for (const x of [kx0 + 12, cx - 4, kx1 - 12]) slit(x, kTop + 13, 17);
    for (const x of [kx0 - 4, kx1 - 5]) { poly([[x, kBase], [x + 2, kTop + 8], [x + 7, kTop + 8], [x + 10, kBase]], hgrad(x, x + 10, hi), 1.2); }
    g.fillStyle = gold; g.fillRect(kx0, kTop + 3, kx1 - kx0, 2.6);
    merlons(kx0 + d + 2, kx1 + d - 2, kTop - d, 7);
    // o prédio do mapa coroa a torre
    if (o.crown) { g.save(); g.translate(cx + 2, kTop - 3); const s = o.crownScale || .68; g.scale(s, s); g.translate(-884, -308); o.crown(); g.restore(); }
    merlons(kx0 + 1, kx1 - 1, kTop + 1, 6);

    // 4) muralhas laterais (em profundidade) e a muralha da frente com passadiço
    for (const s of [-1, 1]) {
      const a = cx + s * 72, b = cx + s * 56;
      poly([[a, 292], [b, 250], [b, 228], [a, 262]], vgrad(228, 292, s < 0 ? stone : shade(stone, -.3), shade(stone, -.5)), 1.4);
      poly([[a, 262], [b, 228], [b - s * 9, 228], [a - s * 11, 262]], shade(hi, .12), 1);
      for (let i = 0; i < 4; i++) { const k = i / 4 + .08, x = a + (b - a) * k, y = 262 - 34 * k; poly([[x - 3, y], [x - 3, y - 7], [x + 3, y - 10], [x + 3, y - 3]], shade(hi, -.05), 1); }
    }
    poly([[816, 262], [826, 250], [942, 250], [952, 262]], shade(stone, -.12), 1.2);
    poly([[816, 302], [816, 262], [952, 262], [952, 302]], vgrad(262, 302, shade(hi, .05), shade(stone, -.42)), 1.8); bricks(816, 264, 136, 38, 9.5);
    g.fillStyle = gold; g.fillRect(816, 265, 136, 2.4);
    merlons(818, 950, 262, 9);
    // contrafortes e seteiras
    for (const x of [838, 924]) { poly([[x, 306], [x + 2, 270], [x + 8, 270], [x + 12, 306]], hgrad(x, x + 12, hi), 1.3); }
    for (const x of [856, 912]) slit(x, 276, 13);
    cannon(836, 254, Math.PI * .86); cannon(932, 254, Math.PI * .14);

    // 5) bastiões da frente
    tower(811, 306, 18, 56, 28, -1); tower(957, 306, 18, 56, 28, 1);

    // 6) casa do portão: saliente, com arco, grade, ponte, brasão e braseiros
    poly([[cx + 24, 312], [cx + 32, 304], [cx + 32, 240], [cx + 24, 248]], shade(stone, -.5), 1.4);
    poly([[cx - 24, 312], [cx - 24, 248], [cx + 24, 248], [cx + 24, 312]], vgrad(248, 312, shade(hi, .12), shade(stone, -.3)), 1.8); bricks(cx - 24, 250, 48, 62, 9);
    poly([[cx - 24, 248], [cx - 16, 240], [cx + 32, 240], [cx + 24, 248]], shade(hi, .2), 1.2);
    merlons(cx - 25, cx + 23, 248, 9);
    const arch = (w, t) => { g.beginPath(); g.moveTo(cx - w, 312); g.lineTo(cx - w, t + w); g.arc(cx, t + w, w, Math.PI, 0); g.lineTo(cx + w, 312); g.closePath(); };
    arch(16, 270); g.fillStyle = shade(stone, -.6); g.fill(); g.lineWidth = 3; g.strokeStyle = gold; g.stroke();
    arch(12, 275); g.fillStyle = '#080a12'; g.fill();
    g.save(); g.clip(); glow(cx, 304, 24, mark); for (let x = cx - 12; x <= cx + 12; x += 6) line(x, 270, x, 312, '#6d778c', 2); for (let y = 282; y < 312; y += 8) line(cx - 14, y, cx + 14, y, '#6d778c', 2); g.restore();
    poly([[cx - 15, 312], [cx + 15, 312], [cx + 21, 334], [cx - 21, 334]], vgrad(312, 334, '#7a5634', '#3d2a18'), 1.4);
    for (let y = 317; y < 333; y += 5) line(cx - 18, y, cx + 18, y, 'rgba(0,0,0,.4)');
    for (const s of [-1, 1]) line(cx + s * 17, 276, cx + s * 20, 326, '#9aa3b5', 1.4);
    glow(cx, 259, 17, mark);
    poly([[cx - 9, 251], [cx + 9, 251], [cx + 9, 262], [cx, 270], [cx - 9, 262]], mark, 1.4);
    poly([[cx, 254], [cx + 4, 259], [cx, 266], [cx - 4, 259]], '#fff3c4', .8);
    for (const s of [-1, 1]) {
      const x = cx + s * 31;
      poly([[x - 3, 312], [x - 2, 296], [x + 2, 296], [x + 3, 312]], '#2a2f3d', 1); poly([[x - 6, 296], [x - 4, 290], [x + 4, 290], [x + 6, 296]], '#444c60', 1);
      glow(x, 284, 17, '#ff9a2e'); poly([[x - 4, 290], [x - 2, 282], [x, 285], [x + 1, 276], [x + 4, 290]], '#ffb43d', 0); poly([[x - 2, 290], [x, 283], [x + 2, 290]], '#fff1b0', 0);
      // estandarte na muralha
      const bx = cx + s * 46; poly([[bx - 6, 269], [bx + 6, 269], [bx + 6, 295], [bx, 289], [bx - 6, 295]], shade(mark, -.4), 1.1); g.strokeStyle = gold; g.lineWidth = 1; g.strokeRect(bx - 3.6, 272, 7.2, 11);
    }
  }
  const api = { paint };
  root.QZ_FORTRESS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
