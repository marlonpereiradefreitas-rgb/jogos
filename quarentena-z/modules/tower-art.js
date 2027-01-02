/* Quarentena Z — arte das torres (pseudo-3D cartunesco, gerada por código).
 *
 * Cada torre é montada com volumes (caixas, cilindros, esferas e canos) num espaço
 * local x = frente, y = lado, z = altura. A projeção inclina o plano do chão e sobe
 * o que é alto, então a torre continua com volume em qualquer ângulo de mira.
 * O resultado é guardado em sprites (por torre/nível/ângulo); só as animações
 * (chamas, raios, hélices, orbes) são desenhadas a cada quadro.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const K = 0.74;            // achatamento do chão (perspectiva)
  const OUT = 'rgba(14,15,18,.62)';   // borda fina, quase só sombra
  // no celular, menos ângulos: cada ângulo novo é uma imagem a mais para gerar no meio da partida
  const ANG_STEPS = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ? 12 : 36;
  const BOX = { w: 116, h: 138, ox: 58, oy: 100 }; // área do sprite em unidades do jogo
  const cache = new Map();
  const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const MAX_CACHE = TOUCH ? 150 : 420;   // cada imagem ocupa memória de vídeo: no celular, menos
  const lastByBase = new Map();          // última imagem de cada torre, usada enquanto a nova não é pintada
  let budget = 99;                       // quantas imagens ainda podem ser pintadas neste quadro
  let spriteScale = 3;

  /* ---------- cores ---------- */
  const rgbCache = {};
  function rgb(h) {
    let c = rgbCache[h];
    if (!c) {
      let s = h.slice(1);
      if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
      const n = parseInt(s, 16);
      c = rgbCache[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    return c;
  }
  function shade(h, f) { // f>0 clareia, f<0 escurece
    const c = rgb(h), t = f < 0 ? 0 : 255, p = Math.abs(f);
    return '#' + c.map(v => Math.round(v + (t - v) * p).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- primitivas ---------- */
  function pen(g, ang) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (x, y, z) => [x * ca - y * sa, (x * sa + y * ca) * K - (z || 0)];
    const depth = (x, y) => x * sa + y * ca; // >0 = mais perto da câmera
    function path(pts) {
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
    }
    function stroke(w, c) { g.lineWidth = (w || 1.1) * .42; g.strokeStyle = c || OUT; g.stroke(); }

    // Prisma vertical a partir de um polígono no chão [[x,y],...]
    function prism(poly, z0, h, color, opt) {
      opt = opt || {};
      const bot = poly.map(p => P(p[0], p[1], z0));
      const top = poly.map(p => P(p[0] * (opt.taper || 1), p[1] * (opt.taper || 1), z0 + h));
      const faces = [];
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length;
        const mx = (poly[i][0] + poly[j][0]) / 2, my = (poly[i][1] + poly[j][1]) / 2;
        faces.push({ i, j, d: depth(mx, my), nx: mx, ny: my });
      }
      faces.sort((a, b) => a.d - b.d);
      g.lineJoin = 'round';
      // contorno da silhueta
      path(bot); stroke(2.4);
      for (const f of faces) {
        path([bot[f.i], bot[f.j], top[f.j], top[f.i]]);
        const len = Math.hypot(f.nx, f.ny) || 1;
        const sx = (f.nx * ca - f.ny * sa) / len; // luz vinda da esquerda
        stroke(2.4);
        g.fillStyle = shade(color, -0.22 - 0.2 * sx); g.fill();
        g.lineWidth = .6; g.strokeStyle = g.fillStyle; g.stroke();
      }
      path(top);
      const gr = g.createLinearGradient(-9, -z0 - h - 8, 9, -z0 - h + 8);
      gr.addColorStop(0, shade(color, .28)); gr.addColorStop(.55, color); gr.addColorStop(1, shade(color, -.14));
      g.fillStyle = gr; g.fill(); stroke(.9);
    }
    function box(cx, cy, lx, wy, z0, h, color, opt) {
      prism([[cx - lx / 2, cy - wy / 2], [cx + lx / 2, cy - wy / 2], [cx + lx / 2, cy + wy / 2], [cx - lx / 2, cy + wy / 2]], z0, h, color, opt);
    }
    function ngon(cx, cy, r, n, z0, h, color, opt) {
      const poly = [];
      for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU - ang * ((opt && opt.fixed) ? 1 : 0); poly.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      prism(poly, z0, h, color, opt);
    }
    // Cilindro vertical
    function cyl(cx, cy, r, z0, h, color, topColor) {
      const b = P(cx, cy, z0), t = P(cx, cy, z0 + h), ry = r * K;
      g.beginPath();
      g.ellipse(b[0], b[1], r, ry, 0, 0, Math.PI);
      g.lineTo(t[0] - r, t[1]);
      g.ellipse(t[0], t[1], r, ry, 0, Math.PI, TAU);
      g.closePath();
      stroke(2.2);
      const gr = g.createLinearGradient(b[0] - r, 0, b[0] + r, 0);
      gr.addColorStop(0, shade(color, .12)); gr.addColorStop(.35, shade(color, .24)); gr.addColorStop(1, shade(color, -.42));
      g.fillStyle = gr; g.fill();
      g.beginPath(); g.ellipse(t[0], t[1], r, ry, 0, 0, TAU);
      g.fillStyle = topColor || shade(color, .16); g.fill(); stroke(.9);
    }
    // Disco chato / elipse no plano do chão
    function disc(cx, cy, r, z, color, line) {
      const p = P(cx, cy, z);
      g.beginPath(); g.ellipse(p[0], p[1], r, r * K, 0, 0, TAU);
      if (color) { g.fillStyle = color; g.fill(); }
      if (line !== false) stroke(1, line || OUT);
    }
    // Esfera / cúpula sombreada
    function ball(x, y, z, r, color) {
      const p = P(x, y, z);
      const gr = g.createRadialGradient(p[0] - r * .4, p[1] - r * .45, r * .08, p[0], p[1], r * 1.05);
      gr.addColorStop(0, shade(color, .55)); gr.addColorStop(.45, color); gr.addColorStop(1, shade(color, -.42));
      g.beginPath(); g.arc(p[0], p[1], r, 0, TAU);
      stroke(2.2); g.fillStyle = gr; g.fill();
    }
    // Cano / haste cilíndrica entre dois pontos
    function tube(a, b, r, color, cap) {
      const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]);
      g.lineCap = 'round';
      const line = (w, c, dy) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1] + (dy || 0)); g.lineTo(q[0], q[1] + (dy || 0)); g.stroke(); };
      line(r * 2 + .7, OUT);
      line(r * 2, shade(color, -.3));
      line(r * 1.35, color, -r * .22);
      line(Math.max(.7, r * .5), shade(color, .45), -r * .48);
      if (cap) { // boca do cano
        const d = depth(b[0] - a[0], b[1] - a[1]);
        g.beginPath(); g.arc(q[0], q[1], r * 1.02, 0, TAU);
        g.fillStyle = cap; g.fill(); stroke(.9);
        if (d > -2) { g.beginPath(); g.arc(q[0], q[1], r * .48, 0, TAU); g.fillStyle = OUT; g.fill(); }
      }
    }
    function quad(pts3, color, line) {
      path(pts3.map(p => P(p[0], p[1], p[2])));
      g.fillStyle = color; g.fill();
      if (line !== false) stroke(.9, line || OUT);
    }
    return { g, ang, P, depth, prism, box, ngon, cyl, disc, ball, tube, quad, path, stroke };
  }

  /* ---------- paleta cyberpunk ---------- */
  const BLK = '#34383a', HULL = '#65705b', HULL2 = '#8f957f', STEEL = '#bcc0c1', LITE = '#eceee8';
  const NEON = {
    gunner: '#c8ff4a', sniper: '#6ff0ff', antitank: '#ff8a2a', archer: '#ffcf4a', boomerang: '#2dffd0',
    radar: '#4aa8ff', shotgun: '#ff6a3d', drone: '#4af2ff', railgun: '#d36bff', beacon: '#ffd84a',
    portal: '#b06bff', dartgun: '#38e1ff', dino: '#ffa424', poison: '#8dff2a', acid: '#e6ff3a',
    mortar: '#ffb02a', demolition: '#ff4a5e', tesla: '#4ac8ff', engineer: '#ffab2a', medstation: '#3dffa0',
    nanomed: '#8fffe0', ice: '#a8ecff', cryogen: '#c58cff', flame: '#ff7a1a', minefactory: '#ffd23f',
    supplydepot: '#ffd23f'
  };
  const PATH_NEON = ['#ff8a3d', '#3fd0ff', '#c46bff'];
  const PINK = '#ff4fd8', CYAN = '#4af2ff';

  /* ---------- peças comuns ---------- */
  function halo(S, x, y, z, r, col) {
    const p = S.P(x, y, z), g = S.g, gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00');
    g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
  }
  // filete de luz entre dois pontos
  function neon(S, a, b, col, w) {
    const p = S.P(a[0], a[1], a[2]), q = S.P(b[0], b[1], b[2]), g = S.g;
    g.lineCap = 'round';
    for (const [lw, c] of [[(w || 1.2) * 1.8, col + '22'], [(w || 1.2) * .65, col]]) {
      g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
    }
  }
  function ringFlat(S, x, y, z, r, col, w) {
    const p = S.P(x, y, z), g = S.g;
    for (const [lw, c] of [[(w || 1.2) * 1.8, col + '22'], [(w || 1.2) * .65, col]]) {
      g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.ellipse(p[0], p[1], r, r * K, 0, 0, TAU); g.stroke();
    }
  }
  function core(S, x, y, z, r, col) { halo(S, x, y, z, r * 2.6, col); S.ball(x, y, z, r, col); }

  // Combatente em proporção humana: pernas, botas, colete com bolsos, braços até a arma e cabeça pequena
  function operative(S, o) {
    S.g.save(); S.g.scale(1.3, 1.3); S.g.translate(0, .4);
    const x = o.x || 0, z = 9, n = o.neon;
    const coat = o.coat || HULL, hand = o.hand || [8, 2.4], cloth = shade(coat, -.18), skin = o.skin || '#a87a5c';
    const legs = () => { for (const s of [-1, 1]) {
      S.box(x + .6 + s * .5, s * 3.1, 5.6, 3, .4, 2.2, BLK);                      // bota
      S.tube([x - .2 + s * .5, s * 3.1, 2.4], [x - 1.2, s * 2.7, 7], 1.55, cloth);   // canela
      S.tube([x - 1.2, s * 2.7, 7], [x - 1.6, s * 2, z + 2.4], 1.95, cloth);         // coxa
    } };
    legs();
    S.cyl(x - 1.6, 0, 3.5, z + 1.6, 2.2, BLK);                                      // cinturão
    S.cyl(x - 1.5, 0, 4.1, z + 3.6, 6.2, coat);                                     // tronco
    S.box(x - 5.6, 0, 3, 6.6, z + 3.4, 6, BLK);                                     // mochila
    S.box(x + 1.9, 0, 2.2, 6.4, z + 4, 4.6, shade(coat, -.32));                     // colete
    for (const s of [-2.1, 0, 2.1]) S.box(x + 3.3, s, .9, 1.6, z + 4.2, 2.2, BLK);  // carregadores
    neon(S, [x + 3.2, -2, z + 8], [x + 3.2, -.6, z + 8], n, .8);
    const arm = (sy, h, c) => { const el = [(x - 1 + h[0]) / 2 - 1, sy * .92 + h[1] * .12, z + 5.4]; S.tube([x - 1.2, sy, z + 8.8], el, 1.45, c); S.tube(el, [h[0], h[1], z + 5.2], 1.15, c); S.ball(h[0], h[1], z + 5.2, 1.25, skin); };
    const far = () => arm(-4.2, [hand[0] - 2.5, -1.2], cloth);
    const near = () => arm(4.2, hand, coat);
    if (S.depth(0, 1) > 0) { far(); if (o.weapon) o.weapon(z + 5); near(); }
    else { near(); if (o.weapon) o.weapon(z + 5); far(); }
    for (const s of [-4.2, 4.2]) S.ball(x - 1.3, s, z + 9.2, 1.9, HULL2);           // ombreiras
    S.cyl(x - .9, 0, 1.4, z + 9.6, 1.6, skin);                                      // pescoço
    const hx = x - .6, hz = z + 13.4;
    S.ball(hx, 0, hz, 3.7, skin);
    if (o.head) { const p = S.P(hx, 0, hz); S.g.save(); S.g.translate(p[0], p[1]); S.g.scale(.64, .64); S.g.translate(-p[0], -p[1]); o.head(hx, hz); S.g.restore(); }
    if (S.depth(1, 0) > -.45) neon(S, [hx + 3.1, -2, hz + .3], [hx + 3.1, 2, hz + .3], n, 1.1);   // óculos
    S.g.restore();
  }
  const helm = (S, col, n) => (x, z) => {
    S.ball(x - 1, 0, z + 2.6, 6.2, col);
    neon(S, [x - 5, 0, z + 7.4], [x + 3, 0, z + 8], n, 1);
    S.tube([x - 3, -5.4, z + 1], [x - 5, -6, z + 9], .6, STEEL); core(S, x - 5, -6, z + 9.6, .9, n);
  };
  const cowl = (S, col, n) => (x, z) => {
    S.ball(x - 1.8, 0, z + 2, 6.6, col); S.ball(x - 5, 0, z + 5.4, 2.4, col);
    neon(S, [x - 5.6, 0, z + 7.2], [x - 1, 0, z + 8.6], n, .8);
  };
  const mohawk = (S, col) => (x, z) => {
    S.ball(x - 1.4, 0, z + 2.6, 5.6, BLK);
    for (let i = 0; i < 4; i++) S.tube([x + 2 - i * 2.4, 0, z + 6.4], [x + 1 - i * 2.8, 0, z + 11 - i * .8], 1, col);
  };

  // arma-padrão: receptor escuro, cano e filete de energia
  function blaster(S, c, z, y, len, r, n) {
    S.box(2 - c.rc, y, 11, 5.6, z - 2.6, 5, BLK);
    S.tube([6 - c.rc, y, z], [len - c.rc, y, z], r, STEEL, HULL);
    neon(S, [-2 - c.rc, y, z + 2.6], [7 - c.rc, y, z + 2.6], n, 1);
  }

  /* ---------- as 26 torres ----------
   * mods: peça de cada linha de upgrade [linha 1 (lados), linha 2 (traseira), linha 3 (topo)]
   */
  const DEFS = {
    gunner: {
      mods: ['cannons', 'antenna', 'halo'], muzzle: [24, 14],
      draw(S, c) {
        const n = c.neon;
        operative(S, {
          neon: n, coat: '#3a4a3a', hand: [9 - c.rc, 2.6], head: helm(S, '#465a3c', n),
          weapon(z) {
            S.box(2 - c.rc, 1.6, 12, 7, z - 3, 6, BLK);
            for (const [dy, dz] of [[-1.6, 0], [2.2, 0], [.3, 2.2]]) S.tube([7 - c.rc, dy + 1, z + dz], [21 + c.lvl - c.rc, dy + 1, z + dz], 1.25, STEEL, n);
            S.box(0 - c.rc, 6.6, 6.4, 4.4, z - 4.4, 5.6, HULL2);
            neon(S, [-2 - c.rc, 9, z - 1], [2 - c.rc, 9, z - 1], n, 1);
          }
        });
      }
    },
    sniper: {
      mods: ['blades', 'dish', 'holo'], muzzle: [34, 13],
      draw(S, c) {
        const n = c.neon;
        operative(S, {
          neon: n, coat: '#232c46', hand: [10 - c.rc, 2], head: cowl(S, '#2e3a5c', n),
          weapon(z) {
            S.box(1 - c.rc, 1.6, 13, 3.8, z - 2, 3.6, BLK);
            S.tube([6 - c.rc, 1.6, z], [30 + c.lvl - c.rc, 1.6, z], 1.2, HULL2);
            for (const x of [13, 18, 23]) S.tube([x - c.rc, 1.6, z], [x + 1.4 - c.rc, 1.6, z], 2.3, n);
            S.tube([30 + c.lvl - c.rc, 1.6, z], [34 + c.lvl - c.rc, 1.6, z], 2.2, BLK, n);
            S.tube([1 - c.rc, 1.6, z + 3.8], [11 - c.rc, 1.6, z + 3.8], 2, BLK, n);
          }
        });
      }
    },
    archer: {
      mods: ['tanks', 'wings', 'crown'], muzzle: [17, 14],
      draw(S, c) {
        const n = c.neon;
        S.cyl(-9, 6, 3, 4, 11, BLK, HULL2);
        for (const dy of [-1.2, 1, .2]) { S.tube([-9, 6 + dy, 14], [-10, 6 + dy, 20], .5, LITE); core(S, -10, 6 + dy, 20.4, .9, n); }
        operative(S, {
          neon: n, coat: '#4a3326', hand: [11, 1.6], head: cowl(S, '#5a3f2a', n),
          weapon(z) {
            const t = 9 + c.lvl * .4;
            const arc = [[t - 3, -12, z - 1], [t + 3, -7, z + 1], [t + 1, -2, z + 1], [t + 1, 2, z + 1], [t + 3, 7, z + 1], [t - 3, 12, z - 1]];
            for (let i = 0; i < 5; i++) S.tube(arc[i], arc[i + 1], 1.5, i === 2 ? HULL : STEEL);
            for (const e of [arc[0], arc[5]]) { core(S, e[0], e[1], e[2], 1.5, n); neon(S, e, [3 - c.rc, 0, z + 1], n, .6); }
            neon(S, [3 - c.rc, 0, z + 1], [19 - c.rc, 0, z + 1], '#ffffff', 1);
          }
        });
      }
    },
    shotgun: {
      mods: ['shields', 'exhaust', 'spikes'], muzzle: [21, 14],
      draw(S, c) {
        const n = c.neon;
        operative(S, {
          neon: n, coat: '#5a2a2a', hand: [9 - c.rc, 2.6], head: mohawk(S, n),
          weapon(z) {
            S.box(1 - c.rc, 1.4, 10, 6, z - 2.8, 5.4, BLK);
            for (const dy of [-1, 3.8]) { S.tube([5 - c.rc, dy, z], [18 + c.lvl - c.rc, dy, z], 2.3, HULL2, n); S.tube([9 - c.rc, dy, z], [11 - c.rc, dy, z], 3, STEEL); }
            neon(S, [-3 - c.rc, 1.4, z + 2.8], [5 - c.rc, 1.4, z + 2.8], n, 1.2);
          }
        });
        for (let i = 0; i < 3; i++) S.cyl(-7 + i * 3, -10, 1.4, 4, 4.5, '#b0303c', n);
      }
    },
    boomerang: {
      mods: ['blades', 'wings', 'halo'], muzzle: [14, 16],
      draw(S, c) {
        const n = c.neon;
        operative(S, {
          neon: n, coat: '#1f4a52', hand: [8, 3], head: mohawk(S, PINK),
          weapon(z) {
            for (const [x, y] of [[17, -5], [16, 11]]) { S.tube([8, 3, z + 2], [x - c.rc, y, z + 3], 1.8, STEEL); neon(S, [9, 3, z + 3.6], [x - c.rc, y, z + 4.6], n, 1.3); }
            core(S, 8, 3, z + 2.4, 2, n);
          }
        });
      }
    },
    flame: {
      mods: ['tanks', 'exhaust', 'crown'], muzzle: [21, 13],
      draw(S, c) {
        const n = c.neon;
        operative(S, {
          neon: n, coat: '#6a3018', hand: [10 - c.rc, 2.4],
          head: (x, z) => { S.ball(x, 0, z + 1.6, 6.4, HULL); for (const s of [-4.6, 4.6]) S.tube([x + 2, s, z - 2], [x + 5, s * .5, z - 2], 1.6, STEEL); },
          weapon(z) {
            S.box(2 - c.rc, 1.6, 9, 5, z - 2.6, 4.8, BLK);
            S.tube([6 - c.rc, 1.6, z], [17 + c.lvl - c.rc, 1.6, z], 2.1, STEEL);
            for (const x of [9, 12.4]) S.tube([x - c.rc, 1.6, z], [x + 1.4 - c.rc, 1.6, z], 3, n);
            S.tube([17 + c.lvl - c.rc, 1.6, z], [21 + c.lvl - c.rc, 1.6, z], 3.3, HULL, n);
          }
        });
        for (const s of [-4.4, 4.4]) { S.cyl(-10, s, 3.6, 6, 14, HULL2, n); S.cyl(-10, s, 3.9, 11, 2.4, n); halo(S, -10, s, 21, 5, n); }
      }
    },
    mortar: {
      mods: ['pods', 'antenna', 'coils'], muzzle: [14, 27],
      draw(S, c) {
        const n = c.neon;
        S.ngon(-1, 0, 11, 6, 4, 5, HULL, { fixed: true });
        for (const s of [-7, 7]) { S.tube([-5, s, 8], [2, s * .7, 17], 2, STEEL); core(S, -5, s, 8.6, 2.1, n); }
        S.tube([-6, 0, 9], [9 - c.rc, 0, 25 - c.rc * .6], 6.4, HULL2, n);
        for (const k of [.3, .55, .8]) { const x = -6 + (15 - c.rc) * k, z = 9 + 16 * k; S.tube([x, 0, z], [x + 1.3, 0, z + 1.4], 7.2, k > .7 ? n : BLK); }
        halo(S, 9 - c.rc, 0, 25, 9, n);
      }
    },
    tesla: {
      mods: ['coils', 'reactor', 'halo'], static: true,
      draw(S, c) {
        const n = c.neon;
        S.ngon(0, 0, 11, 8, 4, 4, HULL, { fixed: true });
        S.cyl(0, 0, 3.4, 8, 22, HULL2);
        for (const [z, r] of [[11, 9], [17, 7.4], [23, 5.8]]) { S.cyl(0, 0, r, z, 2.2, BLK, HULL2); ringFlat(S, 0, 0, z + 2.6, r * .82, n, 1.1); }
        for (const [x, y] of [[-11, -3], [11, -3], [-9, 8], [9, 8]].sort((a, b) => a[1] - b[1])) { S.tube([x, y, 5], [x * .8, y * .8, 19], 1.5, STEEL); core(S, x * .8, y * .8, 20, 2, n); }
        core(S, 0, 0, 34, 6, n);
      }
    },
    ice: {
      mods: ['crown', 'tanks', 'drones'], static: true,
      draw(S, c) {
        const n = c.neon;
        const shard = (x, y, r, h, color) => {
          const t = S.P(x, y, h), l = S.P(x - r, y, h * .42), rr = S.P(x + r, y, h * .42), f = S.P(x, y + r * .8, h * .34), b = S.P(x, y, 6);
          const face = (pts, col) => { S.path(pts); S.g.fillStyle = col; S.g.fill(); S.stroke(.9, '#12335c'); };
          face([t, l, b, rr], shade(color, -.2)); face([t, l, f], shade(color, .55)); face([t, f, rr], color); face([l, b, f], shade(color, .1)); face([f, b, rr], shade(color, -.28));
        };
        S.ngon(0, 0, 12, 6, 4, 5, HULL, { fixed: true });
        ringFlat(S, 0, 0, 9.4, 9, n, 1.3);
        shard(-9, -4, 4.4, 21, '#5fb8ee'); shard(9, -3, 4, 19, '#5fb8ee');
        halo(S, 0, 0, 22, 17, n); shard(0, 0, 7.6, 37, '#9fe4ff');
        for (const [x, y] of [[-10, 7], [10, 7]]) { S.box(x, y, 5, 5, 6, 9, HULL2); neon(S, [x, y + 2.6, 7], [x, y + 2.6, 14], n, 1.2); }
        shard(0, 9, 3.6, 15, '#7ad1f7');
      }
    },
    poison: {
      mods: ['tanks', 'exhaust', 'drones'], muzzle: [20, 13],
      draw(S, c) {
        const n = c.neon;
        S.box(-1, 0, 14, 13, 4, 6, BLK);
        for (const s of [-3.4, 3.4]) { S.tube([5 - c.rc, s, 11], [18 + c.lvl - c.rc, s, 11], 2.2, HULL2, n); S.tube([9 - c.rc, s, 11], [11 - c.rc, s, 11], 3, STEEL); }
        S.cyl(-3, 0, 6.6, 10, 3, HULL);
        halo(S, -3, 0, 19, 14, n); S.cyl(-3, 0, 5.8, 13, 10, '#5fb41e', '#d6ff9a');
        for (const [x, z] of [[-4.6, 16], [-1.6, 19.6]]) S.ball(x, 3.6, z, 1.3, '#eaffc8');
        S.cyl(-3, 0, 6.6, 23, 2.6, HULL);
        for (const s of [-6.6, 6.6]) S.tube([-8, s * .7, 8], [-3, s, 24], 1.1, n);
      }
    },
    acid: {
      mods: ['tanks', 'reactor', 'spikes'], muzzle: [23, 13],
      draw(S, c) {
        const n = c.neon;
        for (const s of [-8, 8]) S.box(0, s, 19, 4.4, 3, 5, BLK);
        S.box(-1, 0, 15, 12, 6, 5, HULL);
        S.tube([2 - c.rc, 0, 14], [18 + c.lvl - c.rc, 0, 14], 3.4, HULL2, n);
        for (const x of [8, 12.5]) S.tube([x - c.rc, 0, 14], [x + 1.6 - c.rc, 0, 14], 4.4, BLK);
        S.tube([18 + c.lvl - c.rc, 0, 14], [23 + c.lvl - c.rc, 0, 14], 4.6, STEEL, n);
        halo(S, -6, -2, 16, 13, n); S.tube([-11, -2, 15], [1, -2, 15], 5.4, '#b4d021', '#f4ffa0');
        for (const x of [-10, -2.6]) S.tube([x, -2, 15], [x + 1.8, -2, 15], 6.1, HULL);
        core(S, -4, -2, 22, 2.2, n);
      }
    },
    antitank: {
      mods: ['pods', 'exhaust', 'holo'], muzzle: [37, 13],
      draw(S, c) {
        const n = c.neon;
        for (const s of [-10, 10]) { S.box(0, s, 23, 5.4, 2, 6, BLK); neon(S, [-10, s * 1.28, 5], [10, s * 1.28, 5], n, 1); }
        S.prism([[-12, -7.4], [5, -7.4], [12, -3], [12, 3], [5, 7.4], [-12, 7.4]], 8, 7, HULL);
        for (const s of [-3.4, 3.4]) S.tube([6 - c.rc, s, 13], [34 + c.lvl - c.rc, s * .55, 13], 1.9, STEEL, BLK);
        neon(S, [8 - c.rc, 0, 13], [32 + c.lvl - c.rc, 0, 13], n, 2.2);
        for (const x of [17, 27]) S.box(x - c.rc, 0, 2.6, 9, 11, 4, HULL2);
        S.box(-4, 0, 11, 11, 15, 4, HULL2);
        core(S, -4, 0, 20, 3, n);
      }
    },
    engineer: {
      mods: ['tanks', 'antenna', 'drones'], muzzle: [21, 14],
      draw(S, c) {
        const n = c.neon;
        S.box(-2, 0, 15, 14, 4, 7, '#7a5320');
        S.box(-7, 0, 5.6, 16, 6, 5, BLK);
        for (let i = -6; i <= 6; i += 3) neon(S, [-9.9, i, 11.2], [-4.4, i, 11.2], n, .6);
        for (const s of [-7.6, 7.6]) {
          S.tube([-2, s, 11], [6 - c.rc, s * 1.2, 20], 2.1, '#c8861e');
          S.ball(6 - c.rc, s * 1.2, 20, 2.6, HULL);
          S.tube([6 - c.rc, s * 1.2, 20], [17 + c.lvl - c.rc, s * .5, 14], 1.7, STEEL);
          core(S, 17.6 + c.lvl - c.rc, s * .5, 13.8, 1.7, n);
        }
        S.cyl(-1, 0, 5.6, 11, 4, HULL2); core(S, -1, 0, 20, 5, n);
        ringFlat(S, -1, 0, 20, 8, n, .9);
      }
    },
    radar: {
      mods: ['pods', 'antenna', 'holo'], muzzle: [20, 11],
      draw(S, c) {
        const n = c.neon;
        S.ngon(0, 0, 10, 6, 4, 6, HULL);
        for (const s of [-4.6, 4.6]) { S.tube([5 - c.rc, s, 8], [18 + c.lvl - c.rc, s, 8], 1.7, STEEL, n); neon(S, [-6, s * 2, 8], [6, s * 2, 8], n, 1); }
        S.cyl(-2, 0, 3.4, 10, 10, HULL2); ringFlat(S, -2, 0, 14, 4.6, n, 1);
      }
    },
    drone: {
      mods: ['pods', 'antenna', 'drones'], static: true,
      draw(S, c) {
        const n = c.neon;
        S.ngon(0, 0, 12, 8, 4, 2, BLK, { fixed: true });
        ringFlat(S, 0, 0, 6.4, 8.6, n, 1.2);
        neon(S, [-3, -3, 6.4], [-3, 3, 6.4], n, 1); neon(S, [3, -3, 6.4], [3, 3, 6.4], n, 1); neon(S, [-3, 0, 6.4], [3, 0, 6.4], n, 1);
        for (const [x, y] of [[-11, -7], [11, -7], [-11, 7], [11, 7]]) { S.box(x, y, 3, 3, 4, 5, HULL2); core(S, x, y, 10, 1.3, n); }
      }
    },
    demolition: {
      mods: ['cannons', 'exhaust', 'shields'], muzzle: [19, 19],
      draw(S, c) {
        const n = c.neon;
        S.cyl(-1, 0, 6.4, 4, 6, BLK);
        for (const s of [-7, 7]) {
          S.box(0 - c.rc, s, 18, 9.4, 10, 10, HULL);
          S.box(-5 - c.rc, s, 3, 10, 9.6, 10.8, '#a82f3e');
          neon(S, [-8 - c.rc, s + 4.8, 20.4], [8 - c.rc, s + 4.8, 20.4], n, 1);
          for (const [dy, dz] of [[-2.3, 2.4], [2.3, 2.4], [-2.3, 7], [2.3, 7]]) {
            S.tube([9 - c.rc, s + dy, 10 + dz], [11.6 - c.rc, s + dy, 10 + dz], 1.8, BLK, LITE);
            core(S, 12.4 - c.rc, s + dy, 10 + dz, .8, n);
          }
        }
        core(S, -4, 0, 18, 3, n);
      }
    },
    railgun: {
      mods: ['coils', 'reactor', 'halo'], muzzle: [37, 15],
      draw(S, c) {
        const n = c.neon;
        S.cyl(-3, 0, 8, 4, 6, BLK);
        S.box(-6, 0, 14, 13, 10, 9, '#3a2a68');
        neon(S, [0 - c.rc, 0, 15], [34 + c.lvl - c.rc, 0, 15], n, 2.4);
        for (const s of [-4.2, 4.2]) { S.tube([0 - c.rc, s, 14], [35 + c.lvl - c.rc, s, 14], 1.9, STEEL, BLK); neon(S, [2 - c.rc, s, 16.6], [30 - c.rc, s, 16.6], n, .8); }
        for (const x of [8, 17, 26]) { S.box(x - c.rc, 0, 2.8, 13, 9.4, 3, HULL); S.tube([x - c.rc, -5.6, 17], [x - c.rc, 5.6, 17], 1, HULL2); }
        core(S, -7, 0, 23, 4.4, n);
      }
    },
    medstation: {
      mods: ['tanks', 'antenna', 'drones'], static: true,
      draw(S, c) {
        const n = c.neon;
        S.box(0, 0, 19, 17, 4, 11, '#dfe8f4');
        neon(S, [-9.6, 8.7, 6], [9.6, 8.7, 6], n, 1.2);
        S.box(0, 0, 21, 19, 15, 2.6, HULL);
        S.box(0, 0, 14, 13, 17.6, 1, BLK);
        neon(S, [-4.6, 0, 19], [4.6, 0, 19], n, 3); neon(S, [0, -4.6, 19], [0, 4.6, 19], n, 3);
        S.quad([[-3.4, 8.6, 4], [3.4, 8.6, 4], [3.4, 8.6, 12], [-3.4, 8.6, 12]], '#123a44');
        neon(S, [0, 8.7, 4.6], [0, 8.7, 11.4], n, .8);
        S.tube([-8, -6, 17], [-8, -6, 29], .9, STEEL); core(S, -8, -6, 30, 2.4, n);
      }
    },
    nanomed: {
      mods: ['coils', 'reactor', 'drones'], static: true,
      draw(S, c) {
        const n = c.neon;
        S.cyl(0, 0, 11, 4, 5, '#dfe8f4'); ringFlat(S, 0, 0, 9.4, 10, n, 1.2);
        for (const s of [-11, 11]) { S.tube([s, 0, 6], [s * .7, 0, 22], 1.6, STEEL); core(S, s * .7, 0, 23, 1.8, n); }
        halo(S, 0, 0, 18, 18, n); S.ball(0, 0, 17, 9, '#7ee8c4');
        ringFlat(S, 0, 0, 17, 11.4, n, 1); ringFlat(S, 0, 0, 24, 6, '#ffffff', .8);
        neon(S, [-3.6, 0, 27], [3.6, 0, 27], '#ffffff', 1.6); neon(S, [0, -3.6, 27], [0, 3.6, 27], '#ffffff', 1.6);
      }
    },
    beacon: {
      mods: ['shields', 'dish', 'holo'], static: true,
      draw(S, c) {
        const n = c.neon;
        S.ngon(0, 0, 9.4, 6, 4, 9, HULL, { fixed: true });
        S.ngon(0, 0, 7.6, 6, 13, 10, HULL2, { fixed: true });
        S.ngon(0, 0, 6, 6, 23, 8, HULL, { fixed: true });
        for (const [z, r] of [[13.4, 8.8], [23.4, 7]]) ringFlat(S, 0, 0, z, r, n, 1.3);
        S.cyl(0, 0, 7.6, 31, 2, BLK); core(S, 0, 0, 37, 4.6, n);
        for (const x of [-6, 6]) S.tube([x, 3, 33], [x * .2, 0, 45], .8, STEEL);
        core(S, 0, 0, 45.6, 1.4, PINK);
        S.quad([[-2.4, 8.2, 4], [2.4, 8.2, 4], [2.4, 8.2, 11], [-2.4, 8.2, 11]], BLK);
        neon(S, [0, 8.4, 4.6], [0, 8.4, 10.4], n, 1);
      }
    },
    supplydepot: {
      mods: ['tanks', 'antenna', 'drones'], static: true,
      draw(S, c) {
        const n = c.neon;
        const crate = (x, y, s, z, col) => {
          S.box(x, y, s, s, z, s * .85, col);
          neon(S, [x - s / 2 + 1, y + s / 2 + .2, z + s * .45], [x + s / 2 - 1, y + s / 2 + .2, z + s * .45], n, .8);
        };
        S.box(-3, -6, 17, 9, 4, 14, HULL);
        S.box(-3, -6, 19, 11, 18, 2.4, BLK);
        for (const x of [-8, -3, 2]) neon(S, [x, -1.4, 9], [x, -1.4, 15], x === -3 ? PINK : CYAN, 1.3);
        crate(8, -3, 9, 4, HULL2); crate(-7, 6, 10, 4, '#6a5a2c'); crate(5, 8, 8, 4, HULL2); crate(-4, 5, 7, 12.5, '#80692e');
        S.cyl(10, 7, 3.2, 4, 7, BLK, n);
        S.tube([-10, -7, 20], [-10, -7, 33], .7, STEEL);
        S.quad([[-10, -7, 33], [0, -7, 30], [-10, -7, 27]], n);
      }
    },
    cryogen: {
      mods: ['crown', 'reactor', 'halo'], static: true,
      draw(S, c) {
        const n = c.neon;
        S.ngon(0, 0, 11, 8, 4, 5, '#2c2866', { fixed: true }); ringFlat(S, 0, 0, 9.4, 8.6, n, 1.2);
        for (const [x, y] of [[-9, 0], [9, 0], [0, -9], [0, 9]].sort((a, b) => a[1] - b[1])) {
          S.tube([x, y, 8], [x * .8, y * .8, 19], 2.2, HULL2); S.tube([x * .8, y * .8, 19], [x * .4, y * .4, 27], 1.4, STEEL);
          core(S, x * .4, y * .4, 27.6, 1.7, n);
        }
        core(S, 0, 0, 18, 6, n);
      }
    },
    dartgun: {
      mods: ['cannons', 'reactor', 'holo'], muzzle: [27, 16],
      draw(S, c) {
        const n = c.neon;
        for (const [x, y] of [[-13, -9], [-13, 9], [13, 0]]) { S.tube([0, 0, 12], [x, y, 4], 1.7, STEEL); core(S, x, y, 4.6, 1.3, n); }
        S.cyl(0, 0, 4.8, 8, 5, BLK);
        S.box(-3 - c.rc, 0, 14, 12, 13, 9, HULL);
        for (const s of [-6.1, 6.1]) neon(S, [-9 - c.rc, s, 17], [3 - c.rc, s, 17], n, 1.2);
        for (const [dy, dz] of [[-2.8, 0], [2.8, 0], [0, 3], [0, -2.4]]) S.tube([3 - c.rc, dy, 16 + dz], [24 + c.lvl - c.rc, dy, 16 + dz], 1.2, STEEL, BLK);
        for (const x of [11, 21]) S.tube([x - c.rc, 0, 16.4], [x + 2 - c.rc, 0, 16.4], 4.6, HULL2);
        core(S, -5 - c.rc, 0, 25, 2.6, n);
      }
    },
    dino: {
      mods: ['spikes', 'antenna', 'holo'], muzzle: [20, 17],
      draw(S, c) {
        const n = c.neon;
        S.box(-3, 0, 14, 14, 4, 10, '#24463c');
        S.box(-3, 0, 16, 16, 14, 2, BLK);
        neon(S, [-10, 7.2, 8], [4, 7.2, 8], n, 1.2);
        S.tube([0 - c.rc, 0, 18], [13 + c.lvl - c.rc, 0, 18], 2.8, HULL2);
        S.tube([13 + c.lvl - c.rc, 0, 18], [18 + c.lvl - c.rc, 0, 18], 4.6, HULL, n);
        core(S, -6, 0, 22, 5, n);
        for (const s of [-7.4, 7.4]) { S.tube([-9, s, 14], [-9, s, 26], .9, LITE); core(S, -9, s, 27, 1.7, '#3dffa0'); }
      }
    },
    minefactory: {
      mods: ['cannons', 'exhaust', 'coils'], muzzle: null,
      draw(S, c) {
        const n = c.neon;
        S.box(-4, 0, 16, 17, 4, 12, HULL);
        S.box(-4, 0, 18, 19, 16, 2.4, '#8a6a14');
        for (let i = -7; i <= 7; i += 4.6) neon(S, [i - 4, 9.7, 17], [i - 2, 9.7, 18.6], n, 1.4);
        S.box(9, 0, 10, 11, 4, 4, BLK);
        S.tube([4, 0, 9], [15, 0, 6], 3.6, HULL2, BLK);
        S.cyl(12 + Math.max(0, .8 - c.rec) * 5, 0, 3.4, 8, 2.6, STEEL, n);
        S.cyl(-8, -4, 3, 18, 10, HULL2, BLK); neon(S, [-8, -1, 20], [-8, -1, 26], n, 1);
        core(S, 0, 3, 21, 2.6, '#ff3b5c');
      }
    },
    portal: {
      mods: ['blades', 'reactor', 'crown'], muzzle: [16, 16],
      draw(S, c) {
        const n = c.neon;
        const pts = [];
        for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); pts.push([0, Math.cos(a) * 13, 6 + Math.sin(a) * 26]); }
        for (let i = 0; i < 10; i++) { S.tube(pts[i], pts[i + 1], 3.2, i % 2 ? HULL : HULL2); }
        for (let i = 1; i < 10; i += 2) core(S, pts[i][0], pts[i][1], pts[i][2], 1.3, i % 4 === 1 ? CYAN : n);
        for (const s of [-13, 13]) { S.box(0, s, 7.6, 7.6, 4, 8, BLK); core(S, 0, s, 14.4, 2.2, CYAN); }
      }
    }
  };

  /* ---------- peças das linhas de upgrade ----------
   * n = nível comprado na linha (1..5). Cada nível acrescenta algo visível.
   */
  const trim = (n, col) => n >= 5 ? '#ffd23f' : col;
  const MODS = {
    // linha 1 — laterais
    cannons(S, n, col) {
      for (const s of [-1, 1]) {
        const y = s * 12.5;
        S.box(-1, y, 7 + n, 4.4, 9, 5, n >= 4 ? HULL2 : BLK);
        for (let i = 0; i < (n >= 3 ? 2 : 1); i++) S.tube([2, y, 11 + i * 3.4], [12 + n * 2, y, 11 + i * 3.4], 1.3 + (n >= 4 ? .4 : 0), STEEL, trim(n, col));
        if (n >= 2) neon(S, [-4, y + s * 2.3, 12], [3, y + s * 2.3, 12], col, 1);
        if (n >= 5) core(S, -4, y, 17, 1.8, col);
      }
    },
    pods(S, n, col) {
      for (const s of [-1, 1]) {
        const y = s * 13, h = 4 + (n >= 3 ? 4 : 0);
        S.box(-3, y, 8 + n * .8, 5.6, 9, h, HULL);
        const count = Math.min(4, n);
        for (let i = 0; i < count; i++) core(S, 2 + n * .4, y - 1.4 + (i % 2) * 2.8, 11 + (i > 1 ? 4 : 0), 1.1, trim(n, col));
        neon(S, [-6, y + s * 2.9, 10], [0, y + s * 2.9, 10], col, 1);
        if (n >= 5) S.tube([-6, y, 9 + h], [-9, y, 16 + h], .9, '#ffd23f');
      }
    },
    blades(S, n, col) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < Math.min(3, Math.ceil(n / 2) + (n >= 2 ? 1 : 0)); i++) {
          const z = 8 + i * 4.4, len = 7 + n * 1.7 - i * 2;
          S.quad([[1, s * 9, z], [-len, s * (12 + n), z + 3], [-4, s * 9, z + 3]], i === 0 ? HULL2 : HULL);
          neon(S, [1, s * 9, z], [-len, s * (12 + n), z + 3], trim(n, col), n >= 4 ? 1.5 : 1);
        }
      }
    },
    shields(S, n, col) {
      for (const s of [-1, 1]) {
        const y = s * 13, w = 7 + n * 1.6, h = 7 + n * 1.5;
        S.quad([[-w / 2, y, 5], [w / 2, y, 5], [w / 2 - 2, y, 5 + h], [-w / 2 + 2, y, 5 + h]], n >= 4 ? HULL2 : HULL);
        neon(S, [-w / 2 + 2, y, 5 + h], [w / 2 - 2, y, 5 + h], trim(n, col), 1.3);
        if (n >= 3) neon(S, [-w / 2 + 2, y, 8], [w / 2 - 2, y, 8], col, .8);
        if (n >= 4) core(S, 0, y, 6 + h * .55, 1.8, col);
      }
    },
    tanks(S, n, col) {
      for (const s of [-1, 1]) {
        const y = s * 12.4, h = 6 + n * 2;
        S.cyl(-4, y, 2.6 + n * .25, 6, h, BLK, trim(n, col));
        neon(S, [-4, y + s * (2.8 + n * .25), 8], [-4, y + s * (2.8 + n * .25), 4 + h], col, 1.4);
        if (n >= 3) { S.cyl(3, y, 2.2, 6, h * .65, HULL, col); S.tube([-4, y, 6 + h], [1, s * 5, 10 + h * .6], .8, STEEL); }
        if (n >= 5) core(S, -4, y, 9 + h, 2, col);
      }
    },
    spikes(S, n, col) {
      const count = 2 + n;
      for (let i = 0; i < count; i++) {
        const a = Math.PI * .45 + (i / (count - 1)) * Math.PI * 1.1;
        const x = Math.cos(a) * 12, y = Math.sin(a) * 12, k = 1.35 + n * .07;
        S.tube([x, y, 6], [x * k, y * k, 8 + n * 1.8], 1.5, STEEL);
        core(S, x * k, y * k, 8 + n * 1.8, .9 + (n >= 4 ? .5 : 0), trim(n, col));
      }
    },
    // linha 2 — traseira
    antenna(S, n, col) {
      const masts = n >= 4 ? [-6, 0, 6] : n >= 2 ? [-5, 5] : [0];
      for (const y of masts) {
        const h = 20 + n * 3.4 - Math.abs(y) * .6;
        S.tube([-13, y, 6], [-15, y, h], .8, STEEL);
        for (let i = 1; i <= Math.min(3, n); i++) neon(S, [-15, y - 2.4 + i * .3, h - i * 3.4], [-15, y + 2.4 - i * .3, h - i * 3.4], col, .7);
        core(S, -15, y, h + 1, 1.4 + (n >= 5 ? .8 : 0), trim(n, col));
      }
    },
    dish(S, n, col) {
      const r = 4 + n * 1.1, z = 20 + n * 2;
      S.tube([-12, -4, 6], [-14, -4, z], 1.2, HULL2);
      const p = S.P(-14, -4, z), g = S.g;
      g.beginPath(); g.ellipse(p[0], p[1], r, r * .62, -.5, 0, TAU); g.fillStyle = HULL; g.fill(); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke();
      g.beginPath(); g.ellipse(p[0], p[1], r * .72, r * .44, -.5, 0, TAU); g.lineWidth = 1.2; g.strokeStyle = col; g.stroke();
      core(S, -14, -4, z + 2, 1.2 + n * .2, trim(n, col));
      if (n >= 3) { S.tube([-12, 6, 6], [-13, 6, z - 6], .8, STEEL); core(S, -13, 6, z - 5, 1.6, col); }
      if (n >= 4) ringFlat(S, -14, -4, z, r + 3, col, .8);
    },
    reactor(S, n, col) {
      const h = 6 + n * 2.2;
      S.box(-14, 0, 7, 8 + n * 1.2, 4, h, BLK);
      for (let i = 0; i < Math.min(3, n); i++) neon(S, [-17.6, -3 - n * .4, 7 + i * 3.4], [-17.6, 3 + n * .4, 7 + i * 3.4], col, 1.3);
      core(S, -14, 0, 6 + h, 2 + n * .45, trim(n, col));
      if (n >= 3) for (const s of [-1, 1]) S.tube([-14, s * (5 + n * .5), 6], [-8, s * 6, 12 + n], 1.2, STEEL);
      if (n >= 4) ringFlat(S, -14, 0, 8 + h, 4 + n, col, 1);
    },
    exhaust(S, n, col) {
      const count = n >= 4 ? 4 : n >= 2 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const y = (i - (count - 1) / 2) * 5, h = 14 + n * 2.4;
        S.tube([-10, y, 8], [-15, y, h], 1.6 + n * .12, i % 2 ? HULL : HULL2, BLK);
        halo(S, -15.6, y, h + 1.5, 3 + n, col);
        if (n >= 3) neon(S, [-12.5, y, 11], [-13.6, y, h * .8], col, .7);
        if (n >= 5) core(S, -15.6, y, h + 3, 1.3, '#ffd23f');
      }
    },
    wings(S, n, col) {
      for (const s of [-1, 1]) {
        const feathers = 1 + Math.min(3, n);
        for (let i = 0; i < feathers; i++) {
          const z = 14 + i * 3.6 + n, x = -10 - i * 1.6, y = s * (11 + n * 2.2 - i * 2.6);
          S.tube([-7, s * 3, 11 + i], [x, y, z], 1.1, HULL2);
          neon(S, [-8, s * 5, 12 + i], [x - 1, y, z + .6], trim(n, col), 1 + (n >= 4 ? .5 : 0));
        }
      }
    },
    // linha 3 — topo
    halo(S, n, col) {
      const z = 36 + n;
      ringFlat(S, -4, 0, z, 7 + n, col, 1 + n * .18);
      if (n >= 2) for (let i = 0; i < n + 1; i++) { const a = i / (n + 1) * TAU; core(S, -4 + Math.cos(a) * (7 + n), Math.sin(a) * (7 + n), z, .9, trim(n, '#ffffff')); }
      if (n >= 3) ringFlat(S, -4, 0, z + 4, 3 + n * .6, trim(n, col), .9);
      if (n >= 4) for (const s of [-1, 1]) neon(S, [-4, s * (7 + n), z], [-10, s * 6, 14], col, .6);
    },
    holo(S, n, col) {
      const g = S.g, p = S.P(-6, 0, 37 + n), r = 3.4 + n * .9, sides = 2 + n;
      halo(S, -6, 0, 37 + n, r * 2.2, col);
      g.beginPath();
      for (let i = 0; i <= Math.max(3, sides); i++) { const a = i / Math.max(3, sides) * TAU - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); }
      g.fillStyle = col + '40'; g.fill(); g.lineWidth = 1.3; g.strokeStyle = trim(n, col); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0], p[1], 1 + n * .2, 0, TAU); g.fill();
      if (n >= 3) { g.beginPath(); g.moveTo(p[0] - r - 4, p[1]); g.lineTo(p[0] - r, p[1]); g.moveTo(p[0] + r, p[1]); g.lineTo(p[0] + r + 4, p[1]); g.stroke(); }
      if (n >= 4) { g.beginPath(); g.ellipse(p[0], p[1], r + 3, (r + 3) * .36, 0, 0, TAU); g.stroke(); }
      neon(S, [-8, 0, 16], [-6.4, 0, 33], col, .5);
    },
    crown(S, n, col) {
      const count = 1 + n;
      for (let i = 0; i < count; i++) {
        const y = (i - (count - 1) / 2) * 5, h = 34 + n * 1.6 - Math.abs(y) * .7;
        const t = S.P(-9, y, h), l = S.P(-9, y - 2, h - 6), b = S.P(-9, y, h - 11), r = S.P(-9, y + 2, h - 6);
        halo(S, -9, y, h - 5, 4 + n, col);
        S.path([t, l, b, r]); S.g.fillStyle = trim(n, col); S.g.fill(); S.stroke(.8);
        S.path([t, l, b]); S.g.fillStyle = 'rgba(255,255,255,.45)'; S.g.fill();
      }
    },
    drones(S, n, col) {
      const spots = [[-12, -13, 30], [-12, 13, 30], [2, -16, 34], [2, 16, 34], [-18, 0, 40]].slice(0, n);
      for (const [x, y, z] of spots) {
        S.ball(x, y, z, 3, HULL2); neon(S, [x, y - 5, z + 1], [x, y + 5, z + 1], STEEL, .8);
        core(S, x, y, z - .4, 1.4, trim(n, col));
        halo(S, x, y, z - 6, 4, col);
      }
    },
    coils(S, n, col) {
      const posts = n >= 3 ? [[-11, -10], [-11, 10], [11, -10], [11, 10]] : [[-11, -10], [-11, 10]];
      for (const [x, y] of posts.sort((a, b) => S.depth(a[0], a[1]) - S.depth(b[0], b[1]))) {
        const h = 10 + n * 2.6;
        S.tube([x, y, 5], [x, y, h + 6], 1.1, STEEL);
        for (let i = 0; i < Math.min(4, n); i++) ringFlat(S, x, y, 9 + i * 3, 2.8, col, .9);
        core(S, x, y, h + 7, 1.5 + (n >= 4 ? .8 : 0), trim(n, col));
      }
    }
  };

  /* ---------- plataforma ---------- */
  // acabamento: brilho de cima e sombra embaixo, só sobre o que foi pintado
  function gloss(g) {
    if (window.QZ_REAL) { window.QZ_REAL.finish(g.canvas, { desat: .14, grain: .38, light: .7 }); return; }
    g.save(); g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(-22, -52, 16, 14);
    gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(4,8,22,.24)');
    g.fillStyle = gr; g.fillRect(-80, -130, 160, 170); g.restore();
  }
  function drawBase(g, o) {
    const S = pen(g, 0);
    const TH = window.QZ_THEMES;
    if (TH) {   // chão e coroa no tema da torre
      const t = o.paragon ? 5 : o.tier;
      TH.backdrop(g, o.key, t, false);
      TH.ground(g, o.key, t);
      return;
    }
    const tier = o.paragon ? 5 : o.tier;
    const col = o.paragon ? '#ffd23f' : (tier >= 2 && o.dom >= 0 ? PATH_NEON[o.dom] : o.neon);
    g.fillStyle = 'rgba(4,6,14,.45)';
    g.beginPath(); g.ellipse(4, 6, 21, 13, 0, 0, TAU); g.fill();
    halo(S, 0, 0, -1, 26 + tier * 1.5, col);
    S.ngon(0, 0, 18.5, 6, -3, 4, BLK);
    S.ngon(0, 0, 16, 8, 1, 3.4, tier >= 4 ? HULL2 : HULL);
    ringFlat(S, 0, 0, 4.6, 13, col, 1 + tier * .16);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; core(S, Math.cos(a) * 16.4, Math.sin(a) * 16.4, 1.4, .8, i % 2 ? col : PINK); }
    if (tier >= 3) ringFlat(S, 0, 0, 4.8, 9, col, .7);
  }
  function drawPips(g, o) { // uma fileira de luzes por linha de upgrade
    for (let p = 0; p < 3; p++) {
      const n = Math.min(5, o.paths[p] || 0);
      for (let i = 0; i < n; i++) {
        g.fillStyle = OUT; g.fillRect(-14.2 + p * 10 + i * 1.8 - .5, 13.3, 2.4, 4);
        g.fillStyle = i === 4 ? '#ffd23f' : PATH_NEON[p]; g.fillRect(-14.2 + p * 10 + i * 1.8, 13.8, 1.4, 3);
      }
    }
  }
  /* ---------- sprites ---------- */
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // pega no cache (e marca como usada há pouco); sem orçamento, devolve a anterior da mesma torre
  function cached(key, base) {
    let c = cache.get(key);
    if (c) { cache.delete(key); cache.set(key, c); return c; }
    if (budget <= 0) return lastByBase.get(base) || null;
    return null;
  }
  function sprite(key, fn, base) {
    let c = cached(key, base);
    if (c) return c;
    budget--;
    if (lastByBase.size > 90) lastByBase.clear();
    c = makeCanvas(Math.round(BOX.w * spriteScale), Math.round(BOX.h * spriteScale));
    const g = c.getContext('2d');
    g.setTransform(spriteScale, 0, 0, spriteScale, BOX.ox * spriteScale, BOX.oy * spriteScale);
    fn(g);
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, c);
    lastByBase.set(base, c);
    return c;
  }
  function blit(g, img, dy) {
    const s = g.imageSmoothingEnabled;
    g.imageSmoothingEnabled = true;
    g.drawImage(img, -BOX.ox, -BOX.oy + (dy || 0), BOX.w, BOX.h);
    g.imageSmoothingEnabled = s;
  }

  function droneSprite(o, step) {
    return sprite('dr|' + step + '|' + o.tier + '|' + o.lvl + '|' + o.ac, g => {
      const S = pen(g, step / ANG_STEPS * TAU);
      const arms = [[-10, -10], [10, -10], [-10, 10], [10, 10]].sort((a, b) => S.depth(a[0], a[1]) - S.depth(b[0], b[1]));
      const arm = ([x, y]) => { S.tube([0, 0, 2], [x, y, 3], 1.4, '#48525f'); S.cyl(x, y, 2.4, 2, 4, '#2e3540'); };
      arm(arms[0]); arm(arms[1]);
      S.prism([[-7, -5.4], [4, -5.4], [9, 0], [4, 5.4], [-7, 5.4]], 0, 6, o.tier >= 4 ? HULL2 : HULL);
      neon(S, [-6, 0, 6.4], [5, 0, 6.4], o.neon, 1.4);
      S.ball(1, 0, 7, 3.6, '#4cc4f5');
      S.tube([4, 0, 0], [13 + o.lvl, 0, 0], 1.3, '#48525f', '#4cc4f5');
      arm(arms[2]); arm(arms[3]);
    });
  }

  /* ---------- animações por quadro ---------- */
  function live(g, o, ang) {
    const tm = o.tm, S = pen(g, ang), flat = pen(g, 0);
    const glow = (x, y, z, r, col) => {
      const p = flat.P(x, y, z), gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      gr.addColorStop(0, col + 'cc'); gr.addColorStop(1, col + '00');
      g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
    };
    switch (o.key) {
      case 'tesla': {
        glow(0, 0, 33, 12 + Math.sin(tm * 9) * 2 + (o.tw || 0) * 8, '#4cc4f5');
        g.strokeStyle = '#eaf8ff'; g.lineWidth = 1.1; g.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const a = tm * 7.5 + i * 2.09;
          g.beginPath(); g.moveTo(0, -33);
          g.lineTo(Math.cos(a) * 8, -27 + Math.sin(a * 2.3) * 4);
          g.lineTo(Math.cos(a + .5) * 9, -17 + Math.sin(a) * 4); g.stroke();
        }
        break;
      }
      case 'flame': {
        const p = S.P(22 + o.lvl - o.rec * 3, 1.6, 14), f = 2.6 + Math.sin(tm * 16) * .9 + o.rec * 3.5;
        g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(p[0], p[1], f, 0, TAU); g.fill();
        g.fillStyle = '#ffe98a'; g.beginPath(); g.arc(p[0], p[1], f * .55, 0, TAU); g.fill();
        break;
      }
      case 'ice':
        for (let i = 0; i < 4; i++) {
          const a = tm * 1.4 + i * TAU / 4;
          flat.ball(Math.cos(a) * 14, Math.sin(a) * 14, 14 + Math.sin(tm * 3 + i) * 2, 1.8, '#dff5ff');
        }
        break;
      case 'radar': {
        const a = tm * 2.4, c = Math.cos(a), s = Math.sin(a), R = pen(g, a);
        R.tube([-2, 0, 20], [1.5, 0, 24], 1, '#8793a3');
        g.save(); const p = flat.P(-2 * c, -2 * s, 26);
        g.translate(p[0], p[1]); g.scale(Math.max(.22, Math.abs(Math.cos(a - Math.PI / 2))), 1);
        g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fillStyle = s > 0 ? '#eef3f8' : '#9fb0c4'; g.fill();
        g.lineWidth = 1.6; g.strokeStyle = OUT; g.stroke(); g.restore();
        flat.ball(0, 0, 34, 1.8, ((tm * 4) | 0) % 2 ? '#ef4444' : '#4cc4f5');
        break;
      }
      case 'drone': {
        const bob = Math.sin(tm * 4.8) * 2, step = ((Math.round(ang / TAU * ANG_STEPS) % ANG_STEPS) + ANG_STEPS) % ANG_STEPS;
        blit(g, droneSprite(o, step), -22 + bob);
        const R = pen(g, step / ANG_STEPS * TAU);
        for (const [x, y] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) {
          const p = R.P(x, y, 29 - bob), a = tm * 31 + x + y;
          g.fillStyle = 'rgba(190,230,255,.38)'; g.beginPath(); g.ellipse(p[0], p[1], 6.6, 4.6, 0, 0, TAU); g.fill();
          g.strokeStyle = '#eef8ff'; g.lineWidth = 1.2; g.beginPath();
          g.moveTo(p[0] - Math.cos(a) * 6, p[1] - Math.sin(a) * 4); g.lineTo(p[0] + Math.cos(a) * 6, p[1] + Math.sin(a) * 4); g.stroke();
        }
        break;
      }
      case 'boomerang':
        if (o.rec < .5) {
          const R = pen(g, tm * 7);
          for (let i = 0; i < 3; i++) {
            const a = i * TAU / 3;
            R.tube([0, 0, 33], [Math.cos(a) * 9, Math.sin(a) * 9, 33], 1.7, '#f2b632');
          }
          R.ball(0, 0, 33, 2.4, '#2dd4bf');
        }
        break;
      case 'engineer':
        glow(-1, 0, 20, 9 + Math.sin(tm * 6) * 2.5, '#4cc4f5');
        break;
      case 'nanomed':
        for (let i = 0; i < 2; i++) {
          const a = tm * 2.8 + i * Math.PI;
          glow(Math.cos(a) * 16, Math.sin(a) * 16, 16, 6, '#2be3a1');
          flat.ball(Math.cos(a) * 16, Math.sin(a) * 16, 16, 2.6, '#8ff5cf');
        }
        break;
      case 'medstation':
        glow(-8, -6, 29, 6 + Math.sin(tm * 6) * 2.5, '#34d399');
        break;
      case 'beacon': {
        const a = tm * 1.8;
        g.save(); g.translate(0, -33); g.fillStyle = 'rgba(255,236,160,.28)';
        for (const s of [0, Math.PI]) {
          g.beginPath(); g.moveTo(0, 0);
          g.arc(0, 0, 30, a + s - .22, a + s + .22); g.closePath(); g.fill();
        }
        g.restore();
        break;
      }
      case 'cryogen':
        g.lineWidth = 1.6;
        for (const [sp, col] of [[2.5, '#d8b4fe'], [-2.1, '#7dd3fc']]) {
          g.save(); g.translate(0, -18); g.rotate(tm * sp); g.strokeStyle = col;
          g.beginPath(); g.ellipse(0, 0, 11, 4.2, 0, 0, TAU); g.stroke(); g.restore();
        }
        glow(0, 0, 18, 9 + Math.sin(tm * 7) * 2, '#c084fc');
        break;
      case 'portal': {
        g.save(); g.translate(0, -16);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 12);
        gr.addColorStop(0, '#f5f3ff'); gr.addColorStop(.45, '#a855f7cc'); gr.addColorStop(1, '#4cc4f500');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 9, 12, 0, 0, TAU); g.fill();
        g.strokeStyle = '#e9d5ff'; g.lineWidth = 1;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(0, 0, 3 + i * 2.4, 5 + i * 2.8, 0, tm * (3 - i) + i, tm * (3 - i) + i + 2.6); g.stroke(); }
        g.restore();
        break;
      }
      case 'dino':
        glow(-6, 0, 21, 8 + (o.tw || 0) * 10, '#f59e0b');
        break;
      case 'minefactory':
        if (((tm * 3) | 0) % 2) glow(0, 3, 20, 6, '#ef4444');
        break;
    }
  }

  /* ---------- entrada principal ----------
   * o: {key, ang, rec, lvl, spec, tm, tw, tier, ac, band, paragon}
   * Desenha centrado em (0,0) do contexto recebido.
   */
  // ascensão: sprite maior, trono próprio e composição exclusiva (modules/ascension-art.js)
  const BIG = { w: 156, h: 150, ox: 78, oy: 116 };
  function drawAscended(g, o, def) {
    const A = window.QZ_ASCENSION_ART, col = NEON[o.key] || CYAN, rec = o.rec || 0;
    const step = def.static ? 0 : ((Math.round((o.ang || 0) / TAU * ANG_STEPS) % ANG_STEPS) + ANG_STEPS) % ANG_STEPS;
    const kick = rec > .55 ? 2 : rec > .2 ? 1 : 0;
    const key = 'asc|' + o.key + '|' + step + '|' + kick + '|' + spriteScale;
    const base = 'asc|' + o.key;
    let c = cached(key, base);
    if (!c) {
      budget--;
      c = makeCanvas(Math.round(BIG.w * spriteScale), Math.round(BIG.h * spriteScale));
      const sg = c.getContext('2d');
      sg.setTransform(spriteScale, 0, 0, spriteScale, BIG.ox * spriteScale, BIG.oy * spriteScale);
      if (o.key === 'dino' && window.QZ_FORGE) window.QZ_FORGE.queen(sg, { ang: step / ANG_STEPS * TAU, rec: kick * .4 });
      else {
      if (window.QZ_THEMES) window.QZ_THEMES.backdrop(sg, o.key, 5, true);
      A.paint(sg, o.key, col, hg => {
        const S = pen(hg, step / ANG_STEPS * TAU);
        hg.save(); hg.translate(0, 1); hg.scale(1.24, 1.24);
        def.draw(S, { rc: kick * 2.2, rec: kick * .4, lvl: 4, tier: 5, ac: '#ffd23f', band: '#ffd23f', neon: col });
        hg.restore();
      });
      }
      if (window.QZ_REAL) window.QZ_REAL.finish(c, { desat: .18, grain: .36, light: .7 });
      if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
      cache.set(key, c);
      lastByBase.set(base, c);
    }
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
    g.drawImage(c, -BIG.ox, -BIG.oy, BIG.w, BIG.h); g.imageSmoothingEnabled = sm;
    if (o.key !== 'dino') { g.save(); A.live(g, o.key, col, o.tm || 0); g.restore(); }
  }

  function draw(g, o) {
    const def = DEFS[o.key] || DEFS.gunner;
    if (o.paragon && window.QZ_ASCENSION_ART) { drawAscended(g, o, def); return; }
    const tier = o.tier || 0, lvl = o.lvl || 1, rec = o.rec || 0;
    const paths = o.paths || [0, 0, 0];
    let dom = -1, best = 0;
    for (let i = 0; i < 3; i++) if ((paths[i] || 0) > best) { best = paths[i]; dom = i; }
    const neonCol = NEON[o.key] || CYAN;
    const norm = Object.assign({}, o, { tier, lvl, rec, paths, dom, neon: neonCol });
    const step = def.static ? 0 : ((Math.round((o.ang || 0) / TAU * ANG_STEPS) % ANG_STEPS) + ANG_STEPS) % ANG_STEPS;
    const kick = rec > .55 ? 2 : rec > .2 ? 1 : 0;
    const k = o.key + '|' + step + '|' + kick + '|' + lvl + '|' + o.spec + '|' + tier + '|' + o.ac + '|' + (o.paragon ? 1 : 0) + '|' + paths.join('');
    const F = window.QZ_FORGE, tamer = F && o.key === 'dino';
    const img = sprite(k, sg => {
      drawBase(sg, norm);
      const ang = step / ANG_STEPS * TAU;
      const S = pen(sg, ang);
      const scale = o.paragon ? 1.16 : tier >= 4 ? 1.08 : 1;
      if (tamer) { F.tamer(sg, { tier, col: dom >= 0 ? PATH_NEON[dom] : neonCol, ang, rec: kick * .4 }); gloss(sg); drawPips(sg, norm); return; }
      if (F && !tamer) F.gear(sg, o.key, tier);
      sg.save(); sg.translate(0, -2); sg.scale(scale, scale);
      const c = { rc: kick * 2.2, rec: kick * .4, lvl, tier, ac: o.ac, band: o.band, neon: neonCol };
      const mod = i => { const n = Math.min(5, paths[i] || 0); if (n > 0 && def.mods) MODS[def.mods[i]](S, n, PATH_NEON[i]); };
      // peças traseiras/laterais mais distantes vão atrás do corpo; as próximas, na frente
      const rearBehind = S.depth(-1, 0) <= 0.2;
      if (rearBehind) mod(1);
      mod(0);
      def.draw(S, c);
      if (!rearBehind) mod(1);
      mod(2);
      sg.restore();
      gloss(sg);
      drawPips(sg, norm);
    }, o.key + '|' + lvl + '|' + o.spec + '|' + tier + '|' + paths.join(''));
    blit(g, img);
    const ang = def.static ? 0 : step / ANG_STEPS * TAU;
    g.save(); g.translate(0, -2);
    if (!tamer) live(g, norm, o.key === 'drone' ? (o.ang || 0) : ang);
    // evoluções altas: faíscas de energia orbitando na cor de cada linha
    for (let i = 0; i < 3; i++) {
      const n = paths[i] || 0;
      if (n < 4) continue;
      for (let j = 0; j < n - 3; j++) {
        const a = (o.tm || 0) * (1.6 + i * .4) + j * Math.PI + i * 2.1;
        const x = Math.cos(a) * (19 + i * 2), y = -12 - i * 7 + Math.sin(a) * 8;
        g.fillStyle = PATH_NEON[i] + '40'; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill();
        g.fillStyle = PATH_NEON[i]; g.beginPath(); g.arc(x, y, .8, 0, TAU); g.fill();
      }
    }
    if (rec > .25 && def.muzzle && o.key !== 'flame' && !tamer) {
      const S = pen(g, ang), p = S.P(def.muzzle[0], o.key === 'sniper' || o.key === 'shotgun' ? 1.4 : 0, def.muzzle[1]);
      const fr = (rec - .2) * 7;
      const cold = ['railgun', 'radar', 'engineer', 'drone', 'portal'].includes(o.key);
      g.translate(p[0], p[1]); g.rotate(Math.atan2(Math.sin(ang) * K, Math.cos(ang)));
      g.fillStyle = cold ? '#4cc4f5' : '#ff9d2e';
      g.beginPath(); g.moveTo(-1, -fr); g.lineTo(fr * 2.1, 0); g.lineTo(-1, fr); g.lineTo(fr * .3, 0); g.closePath(); g.fill();
      g.fillStyle = '#fff6c2'; g.beginPath(); g.arc(1, 0, fr * .55, 0, TAU); g.fill();
    }
    g.restore();
  }

  window.QZ_TOWER_ART = {
    draw,
    keys: Object.keys(DEFS),
    setScale(s) { const v = Math.max((typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ? 1 : 2, Math.min(3, s)); if (v !== spriteScale) { spriteScale = v; cache.clear(); } },
    clear() { cache.clear(); lastByBase.clear(); },
    frame(n) { budget = n; }
  };
})();
