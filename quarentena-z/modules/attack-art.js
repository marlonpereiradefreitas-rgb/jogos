/* Quarentena Z — ataques com identidade própria para cada torre (visual neon).
 * Só desenha: nada aqui altera a simulação. O tamanho e o brilho crescem com o nível
 * da torre e a cor do núcleo acompanha a linha de upgrade dominante.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const PATH = ['#ff8a3d', '#3fd0ff', '#c46bff'];
  const COLOR = {
    gunner: '#c8ff4a', sniper: '#6ff0ff', antitank: '#ff8a2a', archer: '#ffcf4a', boomerang: '#2dffd0',
    radar: '#4aa8ff', shotgun: '#ff6a3d', drone: '#4af2ff', railgun: '#d36bff', beacon: '#ffd84a',
    portal: '#b06bff', dartgun: '#38e1ff', dino: '#ffa424', poison: '#8dff2a', acid: '#e6ff3a',
    mortar: '#ffb02a', demolition: '#ff4a5e', tesla: '#4ac8ff', engineer: '#ffab2a', medstation: '#3dffa0',
    nanomed: '#8fffe0', ice: '#a8ecff', cryogen: '#c58cff', flame: '#ff7a1a', minefactory: '#ffd23f'
  };
  const main = p => COLOR[p.fx] || '#ffe080';
  const core = p => (p.tier >= 2 && p.path >= 0) ? PATH[p.path] : main(p);

  function glowLine(g, x0, y0, x1, y1, w, col) {
    g.lineCap = 'round';
    g.strokeStyle = col;
    const a = g.globalAlpha;
    g.globalAlpha = a * .28; g.lineWidth = w * 3.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(.6, w * .38); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  function orb(g, x, y, r, col) {
    const a = g.globalAlpha;
    g.fillStyle = col; g.globalAlpha = a * .28; g.beginPath(); g.arc(x, y, r * 2.3, 0, TAU); g.fill();
    g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .45, 0, TAU); g.fill();
  }
  function poly(g, pts, fill, stroke, w) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 1; g.stroke(); }
  }

  /* Cada desenho usa o sistema local do projétil: +x é o sentido do voo. */
  const SHOTS = {
    gunner(g, p, t, c) {
      for (const s of (p.tier >= 1 ? [-2.4, 2.4] : [0])) glowLine(g, -10, s, 0, s, 1.8, c);
    },
    sniper(g, p, t, c) {
      glowLine(g, -34, 0, 0, 0, 1.6, c);
      g.strokeStyle = c; g.lineWidth = 1;
      for (let i = 1; i <= 1 + Math.min(3, p.tier); i++) { g.beginPath(); g.ellipse(-i * 8, 0, 1.4, 4.4 - i * .6, 0, 0, TAU); g.stroke(); }
      orb(g, 0, 0, 2.2, c);
    },
    antitank(g, p, t, c) {
      for (let i = 1; i <= 4; i++) { g.fillStyle = 'rgba(160,170,190,' + (.3 - i * .06) + ')'; g.beginPath(); g.arc(-i * 7, Math.sin(t * 20 + i) * 1.6, 2 + i, 0, TAU); g.fill(); }
      glowLine(g, -12, 0, -4, 0, 4, c);
      poly(g, [-6, -4.6, 3, -4.2, 9, 0, 3, 4.2, -6, 4.6], '#3b4252', c, 1.6);
      g.strokeStyle = c; g.lineWidth = 1.4; g.beginPath(); g.arc(3, 0, 8, -.9, .9); g.stroke();
    },
    archer(g, p, t, c) {
      glowLine(g, -13, 0, 3, 0, 1.3, c);
      poly(g, [2, -3.6, 11, 0, 2, 3.6, 4.5, 0], '#fff', c, 1.2);
      poly(g, [-13, 0, -17, -4, -11, -1], c); poly(g, [-13, 0, -17, 4, -11, 1], c);
    },
    boomerang(g, p, t, c) {
      g.rotate(t * 22);
      const n = p.tier >= 3 ? 4 : 3;
      g.fillStyle = 'rgba(45,255,208,.2)'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
      for (let i = 0; i < n; i++) { g.rotate(TAU / n); poly(g, [0, -2, 11, -4.5, 7, 1.5, 1, 2.4], '#e8fff9', c, 1.3); }
      orb(g, 0, 0, 2, c);
    },
    radar(g, p, t, c) {
      poly(g, [-5, 0, 0, -4, 6, 0, 0, 4], c, '#fff', 1);
      g.strokeStyle = c; g.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.arc(-4 - k * 14, 0, 2 + k * 6, Math.PI * .6, Math.PI * 1.4); g.stroke(); }
      g.globalAlpha = 1;
    },
    shotgun(g, p, t, c) {
      const pts = [[0, 0], [-4, -4.5], [-3, 4.2], [-8, -1.8], [-7, 7], [-9, -7]];
      const n = Math.min(pts.length, 4 + p.tier);
      for (let i = 0; i < n; i++) { glowLine(g, pts[i][0] - 5, pts[i][1], pts[i][0], pts[i][1], 1.5, i % 2 ? '#ffd24a' : c); }
    },
    drone(g, p, t, c) {
      glowLine(g, -12, -3, -2, -3, 1.6, c); glowLine(g, -7, 3, 3, 3, 1.6, c);
    },
    railgun(g, p, t, c) {
      glowLine(g, -42, 0, 4, 0, 3.6, c);
      g.strokeStyle = '#f5d0ff'; g.lineWidth = 1.1;
      for (const ph of [0, Math.PI]) { g.beginPath(); for (let x = -40; x <= 2; x += 3) g[x === -40 ? 'moveTo' : 'lineTo'](x, Math.sin(x * .35 - t * 30 + ph) * 5); g.stroke(); }
      orb(g, 5, 0, 3, c);
    },
    beacon(g, p, t, c) {
      glowLine(g, -11, 0, -2, 0, 1.6, c);
      g.rotate(t * 9);
      poly(g, [0, -6, 1.8, -1.8, 6, 0, 1.8, 1.8, 0, 6, -1.8, 1.8, -6, 0, -1.8, -1.8], '#fff', c, 1.4);
    },
    portal(g, p, t, c) {
      orb(g, 0, 0, 4, c);
      g.strokeStyle = '#4af2ff'; g.lineWidth = 1.4;
      g.beginPath(); g.ellipse(0, 0, 8, 3.4, t * 9, 0, TAU); g.stroke();
      g.strokeStyle = c; g.beginPath(); g.ellipse(0, 0, 8, 3.4, -t * 7, 0, TAU); g.stroke();
    },
    dartgun(g, p, t, c) {
      glowLine(g, -15, 0, -3, 0, 2, c);
      poly(g, [-4, 0, -1, -3, 5, -3, 9, 0, 5, 3, -1, 3], '#eaffff', c, 1.4);
    },
    dino(g, p, t, c) {
      g.strokeStyle = c; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * .28; g.lineWidth = 2.6 - i * .6; g.beginPath(); g.arc(-i * 6, 0, 8 - i, -1, 1); g.stroke(); }
      g.globalAlpha = 1; orb(g, 4, 0, 1.8, c);
    },
    engineer(g, p, t, c) { orb(g, 0, 0, 3, c); }
  };

  function glob(g, p, t) {
    const c = core(p), acid = p.fx === 'acid', s = 1 + p.tier * .09;
    g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.scale(s, s);
    if (acid) {
      for (let i = 1; i <= 4; i++) { g.fillStyle = 'rgba(214,255,60,' + (.5 - i * .1) + ')'; g.fillRect(-i * 7, Math.sin(t * 25 + i * 2) * 3 - 1.5, 3, 3); }
      poly(g, [-7, -4, 4, -4.5, 8, 0, 4, 4.5, -7, 4], '#31401a', c, 1.6); orb(g, 0, 0, 2.6, c);
    } else {
      for (let i = 1; i <= 3; i++) { g.fillStyle = 'rgba(141,255,42,' + (.45 - i * .12) + ')'; g.beginPath(); g.arc(-i * 6, Math.sin(t * 18 + i) * 2, 4.4 - i, 0, TAU); g.fill(); }
      orb(g, 0, 0, 4.4, c);
      g.fillStyle = '#e8ffc0'; g.beginPath(); g.arc(Math.cos(t * 14) * 2.4, Math.sin(t * 14) * 2.4, 1.3, 0, TAU); g.fill();
    }
    g.restore();
  }

  function shell(g, p, t) {
    const c = core(p), missile = p.fx === 'demolition', s = 1 + p.tier * .09;
    // mira no ponto de impacto
    g.save(); g.translate(p.tx, p.ty); g.strokeStyle = c; g.globalAlpha = .55; g.lineWidth = 1.3;
    g.rotate(t * (missile ? -3 : 2));
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, p.splash * .7, i * TAU / 4, i * TAU / 4 + .7); g.stroke(); }
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(p.x, p.y, 5, 2.4, 0, 0, TAU); g.fill();
    const y = p.y - p.hgt, k = Math.min(1, p.t / p.T);
    const vx = (p.tx - p.sx) / p.T, vy = (p.ty - p.sy) / p.T - Math.cos(Math.PI * k) * 70 * Math.PI / p.T;
    g.save(); g.translate(p.x, y); g.rotate(Math.atan2(vy, vx)); g.scale(s, s);
    if (missile) {
      const f = 7 + Math.sin(t * 40) * 2.5;
      poly(g, [-7, -2.6, -7 - f * 1.6, 0, -7, 2.6], '#ffb02a'); poly(g, [-7, -1.4, -7 - f, 0, -7, 1.4], '#fff6c2');
      poly(g, [-7, -3, 3, -3, 9, 0, 3, 3, -7, 3], '#d9dee8', '#1a2030', 1.2);
      poly(g, [-7, -3, -9, -6.5, -3, -3], c); poly(g, [-7, 3, -9, 6.5, -3, 3], c);
      g.fillStyle = c; g.fillRect(1, -3, 2.6, 6);
    } else {
      glowLine(g, -13, 0, -4, 0, 2.6, c);
      g.fillStyle = '#2a3142'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill();
      g.strokeStyle = c; g.lineWidth = 1.8; g.stroke(); orb(g, 0, 0, 1.6, c);
    }
    g.restore();
  }

  function proj(g, p, t) {
    if (p.kind === 'shell') return shell(g, p, t);
    if (p.kind === 'glob') return glob(g, p, t);
    const draw = SHOTS[p.fx] || SHOTS.gunner;
    const s = (1 + (p.tier || 0) * .08) * (p.charged ? 1.7 : 1) * (p.side ? .75 : 1);
    g.save();
    g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.scale(s, s);
    draw(g, p, t, core(p));
    g.restore();
    if (p.tier >= 4 || p.charged) { // faíscas orbitais nas evoluções máximas
      const c = core(p);
      for (let i = 0; i < 2; i++) { const a = t * 18 + i * Math.PI; orb(g, p.x + Math.cos(a) * 7, p.y + Math.sin(a) * 7, 1.1, c); }
    }
  }

  /* feixes instantâneos e pulsos de área */
  function path(g, pts) { g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y); }
  function bolt(g, b, t) {
    const col = COLOR[b.style] || '#bff4ff', alpha = Math.min(1, b.life * 8), w = 2.4 + (b.tier || 0) * .35;
    const extra = (b.tier >= 2 && b.dom >= 0) ? PATH[b.dom] : col;
    g.save(); g.globalAlpha = alpha; g.lineJoin = 'round'; g.lineCap = 'round';
    if (b.style === 'ice' || b.style === 'cryogen') { // pulso de área
      const k = 1 - b.life / b.max, r = 10 + (b.r - 10) * Math.min(1, k * 1.5), c = b.c;
      g.translate(c.x, c.y);
      g.fillStyle = col; g.globalAlpha = alpha * .12; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalAlpha = alpha;
      if (b.style === 'ice') {
        const n = 10 + (b.tier || 0) * 2;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; g.save(); g.rotate(a); g.translate(r, 0); poly(g, [-10, -3, 7, 0, -10, 3, -6, 0], '#eefbff', extra, 1.2); g.restore(); }
        g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
      } else {
        g.strokeStyle = col; g.lineWidth = 2.4;
        for (const [m, spin] of [[1, 1.4], [.68, -2]]) { g.save(); g.rotate(t * spin); g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * m, Math.sin(a) * r * m); } g.stroke(); g.restore(); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; orb(g, Math.cos(a) * r, Math.sin(a) * r, 2, extra); }
      }
    } else if (b.style === 'engineer') { // trilha de circuito em degraus
      const pts = b.base, steps = [pts[0]];
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], z = pts[i], mx = (a.x + z.x) / 2; steps.push({ x: mx, y: a.y }, { x: mx, y: z.y }, z); }
      g.strokeStyle = col; g.globalAlpha = alpha * .3; g.lineWidth = w * 3; path(g, steps); g.stroke();
      g.globalAlpha = alpha; g.lineWidth = w; path(g, steps); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 1; path(g, steps); g.stroke();
      for (const p of pts.slice(1)) { g.fillStyle = extra; g.fillRect(p.x - 4, p.y - 4, 8, 8); g.strokeStyle = '#fff'; g.strokeRect(p.x - 4, p.y - 4, 8, 8); }
    } else if (b.style === 'medstation') { // batimento cardíaco
      const pts = b.base, wave = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], z = pts[i], dx = z.x - a.x, dy = z.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        for (const [k, off] of [[.3, 0], [.4, -10], [.5, 13], [.6, -5], [.7, 0]]) wave.push({ x: a.x + dx * k + nx * off, y: a.y + dy * k + ny * off });
        wave.push(z);
      }
      g.strokeStyle = col; g.globalAlpha = alpha * .3; g.lineWidth = w * 3; path(g, wave); g.stroke();
      g.globalAlpha = alpha; g.lineWidth = w; path(g, wave); g.stroke();
      for (const p of pts.slice(1)) { g.fillStyle = extra; g.fillRect(p.x - 5, p.y - 1.6, 10, 3.2); g.fillRect(p.x - 1.6, p.y - 5, 3.2, 10); }
    } else if (b.style === 'nanomed') { // enxame de nano-robôs
      const pts = b.base;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], z = pts[i], len = Math.hypot(z.x - a.x, z.y - a.y), n = Math.max(4, len / 9 | 0);
        for (let j = 0; j <= n; j++) { const k = j / n, ph = t * 24 + j * 1.9; orb(g, a.x + (z.x - a.x) * k + Math.cos(ph) * 5, a.y + (z.y - a.y) * k + Math.sin(ph) * 5, 1.5, j % 3 ? col : extra); }
      }
    } else { // relâmpago da torre elétrica
      g.strokeStyle = col; g.globalAlpha = alpha * .28; g.lineWidth = w * 3.6; path(g, b.pts); g.stroke();
      g.globalAlpha = alpha; g.lineWidth = w; path(g, b.pts); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = w * .42; path(g, b.pts); g.stroke();
      if (b.tier >= 2) { g.strokeStyle = extra; g.lineWidth = 1.2; g.beginPath(); for (let i = 1; i < b.pts.length; i += 2) { const p = b.pts[i]; g.moveTo(p.x, p.y); g.lineTo(p.x + Math.sin(t * 40 + i) * 12, p.y + Math.cos(t * 33 + i) * 12); } g.stroke(); }
      for (const p of b.base.slice(1)) orb(g, p.x, p.y, 2.6, extra);
    }
    g.restore();
  }

  /* efeito no impacto — usa apenas partículas e anéis visuais */
  function hit(FX, p, z) {
    const c = core(p), x = z.x, y = z.y - 6;
    switch (p.fx) {
      case 'antitank': FX.ring(x, y, 3, 20 + p.tier * 3, .22, c, 4); FX.spark(x, y, '#ffffff', 4); break;
      case 'sniper': FX.ring(x, y, 1, 14, .16, c, 2); FX.spark(x, y, '#ffffff', 3); break;
      case 'railgun': FX.ring(x, y, 2, 22, .2, c, 3); FX.spark(x, y, c, 5); break;
      case 'portal': FX.ring(x, y, 16, 3, .25, c, 2); break;
      case 'boomerang': FX.spark(x, y, c, 4); FX.spark(x, y, '#ffffff', 2); break;
      case 'archer': FX.spark(x, y, c, 3); if (p.tier >= 3) FX.ring(x, y, 2, 13, .18, c, 2); break;
      case 'shotgun': FX.spark(x, y, '#ffd24a', 5); break;
      case 'beacon': FX.ring(x, y, 2, 12, .2, c, 2); FX.spark(x, y, c, 2); break;
      default: FX.spark(x, y, c, 3);
    }
  }

  window.QZ_ATTACK_ART = { proj, bolt, hit, COLOR };
})();
