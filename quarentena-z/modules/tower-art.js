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
  const OUT = '#141b26';     // contorno
  const ANG_STEPS = 36;
  const BOX = { w: 108, h: 112, ox: 54, oy: 72 }; // área do sprite em unidades do jogo
  const cache = new Map();
  const MAX_CACHE = 420;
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
    function stroke(w, c) { g.lineWidth = w || 1.1; g.strokeStyle = c || OUT; g.stroke(); }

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
      line(r * 2 + 2, OUT);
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

  /* ---------- peças comuns ---------- */
  function sandbags(S, r, color) {
    const bags = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; bags.push([Math.cos(a) * r, Math.sin(a) * r]); }
    bags.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of bags) S.ball(x, y, 2.4, 4.6, color);
  }

  // Sobrevivente atarracado visto de cima, segurando a própria arma
  function survivor(S, o) {
    S.g.save(); S.g.scale(1.14, 1.14); S.g.translate(0, .6);
    drawSurvivor(S, o);
    S.g.restore();
  }
  function drawSurvivor(S, o) {
    const x = o.x || 0, z = o.z || 9;
    S.cyl(x - 1.5, 0, 5.6, z, 7, o.shirt);                       // tronco
    S.box(x - 6, 0, 3.6, 8.4, z + 1, 6.6, o.pack || '#5b4a33');  // mochila
    const hand = o.hand || [8, 2.4];
    const armFar = () => S.tube([x - 1, -4.6, z + 5.4], [hand[0] - 2.5, -1.2, z + 5], 2, o.shirt);
    const armNear = () => S.tube([x - 1, 4.6, z + 5.4], [hand[0], hand[1], z + 5], 2, o.shirt);
    if (S.depth(0, 1) > 0) { armFar(); if (o.weapon) o.weapon(z + 5); armNear(); }
    else { armNear(); if (o.weapon) o.weapon(z + 5); armFar(); }
    S.ball(hand[0], hand[1], z + 5.2, 1.9, '#e8b48c');
    S.ball(x - .5, 0, z + 11.8, 6.3, o.skin || '#e8b48c');       // cabeça
    if (o.hat) o.hat(x - .5, z + 11.6);
    // olhos (só quando o rosto aparece)
    if (S.depth(1, 0) > -.35 && !o.noFace) {
      for (const s of [-2.2, 2.2]) {
        const p = S.P(x + 5.2, s, z + 11.6);
        if (S.depth(5.2, s) > -.8) { S.g.fillStyle = OUT; S.g.beginPath(); S.g.arc(p[0], p[1], .3 * 1 + .85, 0, TAU); S.g.fill(); }
      }
    }
  }
  const helmet = (S, color, band) => (x, z) => {
    S.ball(x - .8, 0, z + 3, 5.9, color);
    S.disc(x - .8, 0, 6.4, z + 1.8, null, shade(color, -.35));
    if (band) S.ball(x + 1.4, 0, z + 6.6, 1.5, band);
  };
  const cap = (S, color) => (x, z) => {
    S.ball(x - .6, 0, z + 3.4, 5.4, color);
    S.quad([[x + 2, -3.4, z + 3], [x + 8, -2.6, z + 2.4], [x + 8, 2.6, z + 2.4], [x + 2, 3.4, z + 3]], shade(color, -.18));
  };
  const hood = (S, color) => (x, z) => {
    S.ball(x - 1.6, 0, z + 2.2, 6.4, color);
    S.ball(x - 4.6, 0, z + 5.6, 2.2, color);
  };

  /* ---------- as 26 torres ----------
   * base: estilo da plataforma; draw(S, c): corpo que gira; muzzle: [x, z] do clarão
   */
  const DEFS = {
    gunner: {
      base: 'bags', muzzle: [24, 14],
      draw(S, c) {
        survivor(S, {
          shirt: '#5f7a3a', hand: [9 - c.rc, 2.6], hat: helmet(S, '#4b5f2c', c.band),
          weapon(z) {
            S.box(2 - c.rc, 1.4, 11, 6.4, z - 2.6, 5, '#3c4552');
            const n = c.lvl >= 3 ? 3 : 2;
            for (let i = 0; i < n; i++) S.tube([7 - c.rc, -.6 + i * 2.2, z + (i === 1 ? 1.6 : 0)], [20 + c.lvl - c.rc, -.6 + i * 2.2, z + (i === 1 ? 1.6 : 0)], 1.35, '#8793a3', '#56606d');
            S.box(1 - c.rc, 6.2, 6, 4, z - 4, 5, '#c99a2e');
          }
        });
      }
    },
    sniper: {
      base: 'camo', muzzle: [34, 13],
      draw(S, c) {
        survivor(S, {
          shirt: '#3f5a3c', hand: [10 - c.rc, 2], hat: hood(S, '#4f6b45'),
          weapon(z) {
            S.box(1 - c.rc, 1.6, 13, 3.8, z - 2, 3.6, '#7a5636');
            S.tube([6 - c.rc, 1.6, z], [29 + c.lvl - c.rc, 1.6, z], 1.25, '#59636f', '#2f3742');
            S.tube([29 + c.lvl - c.rc, 1.6, z], [33 + c.lvl - c.rc, 1.6, z], 2, '#3b4450', '#222933');
            S.tube([1 - c.rc, 1.6, z + 3.6], [11 - c.rc, 1.6, z + 3.6], 1.9, '#2d333d', '#4fd4ff');
            S.tube([18 - c.rc, 1.6, z], [21 - c.rc, -3.4, z - 7], .8, '#59636f');
            S.tube([18 - c.rc, 1.6, z], [21 - c.rc, 6.6, z - 7], .8, '#59636f');
          }
        });
      }
    },
    archer: {
      base: 'wood', muzzle: [17, 14],
      draw(S, c) {
        S.cyl(-9, 6, 3, 4, 11, '#7a4a22', '#3c2410');
        for (const dy of [-1.2, 1, .2]) S.tube([-9, 6 + dy, 14], [-10, 6 + dy, 20], .6, '#e7d7b0', '#d94a3a');
        survivor(S, {
          shirt: '#2f6d52', pack: '#7a4a22', hand: [11, 1.6], hat: hood(S, '#2f7d4f'),
          weapon(z) {
            const tip = 9 + c.lvl * .4;
            S.tube([tip - 2, -11, z], [tip + 3, -5, z + 1], 1.3, '#b46a26');
            S.tube([tip + 3, -5, z + 1], [tip + 2, 0, z + 1], 1.3, '#b46a26');
            S.tube([tip + 2, 0, z + 1], [tip + 3, 5, z + 1], 1.3, '#b46a26');
            S.tube([tip + 3, 5, z + 1], [tip - 2, 11, z], 1.3, '#b46a26');
            S.tube([tip - 2, -11, z], [3 - c.rc, 0, z + 1], .3, '#e8eef5');
            S.tube([tip - 2, 11, z], [3 - c.rc, 0, z + 1], .3, '#e8eef5');
            S.tube([3 - c.rc, 0, z + 1], [18 - c.rc, 0, z + 1], .75, '#e7d7b0', c.ac);
          }
        });
      }
    },
    shotgun: {
      base: 'bags', muzzle: [21, 14],
      draw(S, c) {
        survivor(S, {
          shirt: '#8c4b2a', hand: [9 - c.rc, 2.6], hat: cap(S, '#b63b2e'),
          weapon(z) {
            S.box(1 - c.rc, 1.4, 9, 5, z - 2.4, 4.6, '#8a5a30');
            S.tube([5 - c.rc, -.4, z], [18 + c.lvl - c.rc, -.4, z], 1.8, '#77818e', '#c9d2dc');
            S.tube([5 - c.rc, 3.2, z], [18 + c.lvl - c.rc, 3.2, z], 1.8, '#77818e', '#c9d2dc');
            S.box(8 - c.rc, 1.4, 5, 5.6, z - 4, 2.6, '#5d3a1e');
          }
        });
        for (let i = 0; i < 3; i++) S.cyl(-7 + i * 3, -10, 1.4, 4, 4.5, '#d8402f', '#f2c14e');
      }
    },
    boomerang: {
      base: 'wood', muzzle: [14, 16],
      draw(S, c) {
        survivor(S, {
          shirt: '#1f7a78', hand: [8, 3], hat: cap(S, '#e2a21c'),
          weapon(z) {
            S.tube([8, 3, z + 2], [16 - c.rc, -4, z + 3], 1.9, '#f2b632');
            S.tube([8, 3, z + 2], [15 - c.rc, 10, z + 3], 1.9, '#f2b632');
          }
        });
      }
    },
    flame: {
      base: 'metal', muzzle: [21, 13],
      draw(S, c) {
        survivor(S, {
          shirt: '#c25a21', pack: '#4a2a1c', hand: [10 - c.rc, 2.4], noFace: true,
          hat: (x, z) => { S.ball(x, 0, z + 1.8, 6.3, '#4b535e'); if (S.depth(1, 0) > -.5) S.tube([x + 4.8, -2.4, z + 1], [x + 4.8, 2.4, z + 1], 1.5, '#ffb43a'); },
          weapon(z) {
            S.box(2 - c.rc, 1.6, 8, 4.6, z - 2.4, 4.4, '#3c4552');
            S.tube([6 - c.rc, 1.6, z], [17 + c.lvl - c.rc, 1.6, z], 2, '#8793a3');
            S.tube([17 + c.lvl - c.rc, 1.6, z], [20 + c.lvl - c.rc, 1.6, z], 3, '#ef7b24', '#ffcf4d');
          }
        });
        for (const s of [-4.2, 4.2]) { S.cyl(-9.5, s, 3.6, 7, 12, '#d8402f', '#f08a6a'); S.cyl(-9.5, s, 3.8, 12, 2, '#f2c14e'); }
      }
    },
    mortar: {
      base: 'bags', muzzle: [14, 27],
      draw(S, c) {
        S.box(-1, 0, 15, 13, 5, 3, '#4a5563');
        for (const s of [-6.2, 6.2]) S.tube([-4, s, 8], [2, s * .7, 16], 1.6, '#8793a3');
        S.tube([-5, 0, 8], [9 - c.rc, 0, 24 - c.rc * .6], 6, '#5b6b4a', '#7d8f66');
        S.tube([0 - c.rc * .5, 0, 13.5], [2.4 - c.rc * .5, 0, 16.3], 6.6, '#f2b632');
        S.tube([6 - c.rc, 0, 20.6], [8 - c.rc, 0, 23], 6.6, '#f2b632');
        for (const s of [-1, 1]) S.tube([-9, s * 8 + 1, 6], [-9, s * 8 + 1, 12], 2, '#59636f', c.ac);
      }
    },
    tesla: {
      base: 'tech', static: true,
      draw(S) {
        S.cyl(0, 0, 9, 4, 4, '#394656');
        S.cyl(0, 0, 3.4, 8, 20, '#c98a3c');
        for (const [z, r] of [[11, 8.6], [16.5, 7.2], [22, 5.8]]) { S.cyl(0, 0, r, z, 2.4, '#9fb0c4'); S.disc(0, 0, r * .6, z + 2.4, '#38bdf8'); }
        S.cyl(0, 0, 2.2, 24, 5, '#c98a3c');
        S.ball(0, 0, 33, 6.4, '#4cc4f5');
        for (const s of [-10, 10]) { S.cyl(s, 2, 2.6, 4, 9, '#1f86c9'); S.ball(s, 2, 14.4, 2.2, '#bfe9ff'); }
      }
    },
    ice: {
      base: 'ice', static: true,
      draw(S) {
        const crystal = (x, y, r, h, color) => {
          const t = S.P(x, y, h), l = S.P(x - r, y, h * .42), rr = S.P(x + r, y, h * .42), f = S.P(x, y + r * .8, h * .34), b = S.P(x, y, 3);
          const face = (pts, col) => { S.path(pts); S.g.fillStyle = col; S.g.fill(); S.stroke(1, '#0e4a75'); };
          face([t, l, b, rr], shade(color, -.2)); face([t, l, f], shade(color, .5)); face([t, f, rr], color); face([l, b, f], shade(color, .1)); face([f, b, rr], shade(color, -.28));
        };
        crystal(-8, -5, 4.6, 19, '#6fc9f2'); crystal(8, -4, 4.2, 17, '#6fc9f2');
        crystal(0, 0, 7.6, 34, '#8fdcff');
        crystal(-8, 7, 3.8, 14, '#7ad1f7'); crystal(8, 7, 4.2, 16, '#7ad1f7');
      }
    },
    poison: {
      base: 'metal', muzzle: [20, 13],
      draw(S, c) {
        S.box(-1, 0, 13, 12, 5, 6, '#4a6b2a');
        S.tube([5 - c.rc, -3, 11], [18 + c.lvl - c.rc, -3, 11], 2, '#6c7a58', '#a3e635');
        S.tube([5 - c.rc, 3, 11], [18 + c.lvl - c.rc, 3, 11], 2, '#6c7a58', '#a3e635');
        S.cyl(-3, 0, 6.4, 11, 9, '#7ccf2a', '#c6f56a');
        S.cyl(-3, 0, 6.8, 20, 2.4, '#48525f');
        S.ball(-3, 0, 24.4, 3, '#a3e635');
        S.tube([-8, -5, 8], [-3, -7, 18], 1.2, '#a3e635');
        S.tube([-8, 5, 8], [-3, 7, 18], 1.2, '#a3e635');
      }
    },
    acid: {
      base: 'metal', muzzle: [23, 13],
      draw(S, c) {
        S.box(0, 0, 15, 12, 5, 5, '#55702c');
        S.tube([2 - c.rc, 0, 13], [18 + c.lvl - c.rc, 0, 13], 3.4, '#7f9446', '#d9f99d');
        S.tube([18 + c.lvl - c.rc, 0, 13], [21 + c.lvl - c.rc, 0, 13], 4.8, '#bef264', '#ecfccb');
        S.tube([-10, -2, 14], [1, -2, 14], 5.4, '#a3e635', '#e4fca0');
        for (const x of [-9, -2]) S.tube([x, -2, 14], [x + 1.6, -2, 14], 6, '#4b5563');
        S.ball(-4, -2, 21, 2.2, '#d9f99d');
      }
    },
    antitank: {
      base: 'armor', muzzle: [37, 13],
      draw(S, c) {
        for (const s of [-9.6, 9.6]) S.box(0, s, 22, 5, 3, 6, '#2e3540');
        S.prism([[-11, -7.4], [6, -7], [11, -3], [11, 3], [6, 7], [-11, 7.4]], 8, 7, '#6b7446');
        S.tube([8 - c.rc, 0, 12.6], [31 + c.lvl - c.rc, 0, 12.6], 2.8, '#7b8457');
        S.tube([15 - c.rc, 0, 12.6], [20 - c.rc, 0, 12.6], 3.8, '#59613a');
        S.tube([31 + c.lvl - c.rc, 0, 12.6], [36 + c.lvl - c.rc, 0, 12.6], 4.2, '#4a5130', '#8b945f');
        S.cyl(-3, 0, 5, 15, 3.4, '#7b8457');
        S.disc(-3, 0, 2.4, 18.6, c.band);
        S.tube([-9, 5, 15], [-12, 6, 28], .5, '#cbd5e1');
      }
    },
    engineer: {
      base: 'tech', muzzle: [21, 14],
      draw(S, c) {
        S.box(-2, 0, 14, 13, 5, 7, '#e09a1c');
        S.box(-6, 0, 5, 15, 6, 4, '#2e3540');
        for (const s of [-7.4, 7.4]) {
          S.tube([-2, s, 12], [6 - c.rc, s * 1.15, 18], 2, '#f2b632');
          S.tube([6 - c.rc, s * 1.15, 18], [16 + c.lvl - c.rc, s * .55, 14], 1.8, '#f2b632', '#4cc4f5');
          S.ball(6 - c.rc, s * 1.15, 18, 2.4, '#48525f');
        }
        S.cyl(-1, 0, 5.4, 12, 3.4, '#8fa0b5');
        S.ball(-1, 0, 19.4, 5, '#4cc4f5');
      }
    },
    radar: {
      base: 'tech', muzzle: [20, 11],
      draw(S, c) {
        S.box(0, 0, 14, 13, 4, 6, '#44546a');
        S.tube([5 - c.rc, -4, 8], [17 + c.lvl - c.rc, -4, 8], 1.6, '#8793a3', '#4cc4f5');
        S.tube([5 - c.rc, 4, 8], [17 + c.lvl - c.rc, 4, 8], 1.6, '#8793a3', '#4cc4f5');
        S.cyl(-2, 0, 3, 10, 9, '#8fa0b5');
      }
    },
    drone: {
      base: 'pad', static: true,
      draw(S) {
        S.cyl(0, 0, 11, 4, 2, '#3a4658', '#2b3544');
        S.disc(0, 0, 8, 6, null, '#4cc4f5');
        for (const s of [-3, 3]) S.tube([-3, s, 6.2], [3, s, 6.2], .7, '#e8eef5');
        S.tube([0, -3, 6.2], [0, 3, 6.2], .7, '#e8eef5');
        for (const s of [-1, 1]) S.ball(s * 11, -7, 7, 1.8, '#4cc4f5');
      }
    },
    demolition: {
      base: 'armor', muzzle: [19, 19],
      draw(S, c) {
        S.cyl(-1, 0, 6, 5, 5, '#48525f');
        for (const s of [-6.6, 6.6]) {
          S.box(0 - c.rc, s, 18, 9, 10, 9, '#a8382c');
          S.box(-5 - c.rc, s, 3, 9.6, 9.6, 9.8, '#f2b632');
          for (const [dy, dz] of [[-2.2, 2.2], [2.2, 2.2], [-2.2, 6.6], [2.2, 6.6]]) {
            S.tube([9 - c.rc, s + dy, 10 + dz], [11.5 - c.rc, s + dy, 10 + dz], 1.7, '#2e3540', '#e8eef5');
          }
        }
        S.ball(-4, 0, 17, 3, '#8793a3');
      }
    },
    railgun: {
      base: 'tech', muzzle: [37, 15],
      draw(S, c) {
        S.cyl(-3, 0, 7.6, 4, 6, '#3b3670');
        S.box(-6, 0, 14, 13, 10, 9, '#4b46a0');
        S.tube([0 - c.rc, 0, 14.6], [31 + c.lvl - c.rc, 0, 14.6], 1.7, '#e879f9');
        for (const s of [-3.8, 3.8]) S.tube([0 - c.rc, s, 14], [33 + c.lvl - c.rc, s, 14], 1.8, '#8d86d8', '#c4b5fd');
        for (const x of [8, 16, 24]) { S.box(x - c.rc, 0, 2.6, 12, 9.6, 3, '#2a2660'); S.tube([x - c.rc, -5.4, 16], [x - c.rc, 5.4, 16], .9, '#c084fc'); }
        S.ball(-7, 0, 22, 4.2, '#c084fc');
      }
    },
    medstation: {
      base: 'metal', static: true,
      draw(S) {
        S.box(0, 0, 19, 17, 4, 11, '#eef4f2');
        S.box(0, 0, 21, 19, 15, 2.4, '#1fa97a');
        S.box(0, 0, 11, 4, 17.4, 1.6, '#e5484d'); S.box(0, 0, 4, 11, 17.4, 1.7, '#e5484d');
        S.quad([[-3, 8.6, 4], [3, 8.6, 4], [3, 8.6, 11], [-3, 8.6, 11]], '#2b6f8f');
        S.tube([-8, -6, 17], [-8, -6, 28], .9, '#8793a3');
        S.ball(-8, -6, 29.4, 2.4, '#34d399');
      }
    },
    nanomed: {
      base: 'tech', static: true,
      draw(S) {
        S.cyl(0, 0, 10.5, 4, 6, '#e8f3ef');
        S.cyl(0, 0, 11, 7, 1.8, '#2be3a1');
        S.ball(0, 0, 15, 9, '#9ff0d2');
        S.box(0, 0, 8.6, 3, 23.4, 1.4, '#ffffff'); S.box(0, 0, 3, 8.6, 23.4, 1.5, '#ffffff');
        S.tube([0, 0, 24], [0, 0, 29], .7, '#2be3a1');
        S.ball(0, 0, 30, 2.2, '#d1fae5');
      }
    },
    beacon: {
      base: 'stone', static: true,
      draw(S, c) {
        S.cyl(0, 0, 8.4, 4, 9, '#e8e2d0');
        S.cyl(0, 0, 7.4, 13, 8, '#d94a3a');
        S.cyl(0, 0, 6.4, 21, 7, '#e8e2d0');
        S.cyl(0, 0, 8.4, 28, 2, '#48525f');
        S.cyl(0, 0, 4.4, 30, 6, '#ffd75e', '#fff0b0');
        S.prism([[-6.4, -6.4], [6.4, -6.4], [6.4, 6.4], [-6.4, 6.4]], 36, 5, '#d94a3a', { taper: .12 });
        S.quad([[-2.2, 8.2, 4], [2.2, 8.2, 4], [2.2, 8.2, 10], [-2.2, 8.2, 10]], '#4a2f1c');
        void c;
      }
    },
    supplydepot: {
      base: 'wood', static: true,
      draw(S) {
        const crate = (x, y, s, z, col) => {
          S.box(x, y, s, s, z, s * .85, col);
          S.tube([x - s / 2 + 1, y + s / 2, z + 1], [x + s / 2 - 1, y + s / 2, z + s * .85 - 1], .7, shade(col, -.35));
        };
        S.box(-3, -6, 17, 9, 4, 12, '#7c8a94');
        S.box(-3, -6, 19, 11, 16, 2.6, '#c9822c');
        crate(8, -3, 9, 4, '#b8823f'); crate(-7, 6, 10, 4, '#c9944c'); crate(5, 8, 8, 4, '#a8742f'); crate(-4, 5, 7, 12.5, '#d8a55a');
        S.cyl(10, 7, 3.2, 4, 7, '#2f8f6a', '#8fe0bd');
        S.tube([-10, -7, 18], [-10, -7, 30], .7, '#8793a3');
        S.quad([[-10, -7, 30], [-2, -7, 28], [-10, -7, 25]], '#2be3a1');
      }
    },
    cryogen: {
      base: 'ice', static: true,
      draw(S) {
        S.cyl(0, 0, 9.4, 4, 5, '#4338a0');
        for (const [x, y] of [[-8, 0], [8, 0], [0, -8], [0, 8]].sort((a, b) => a[1] - b[1])) {
          S.tube([x, y, 8], [x * .55, y * .55, 22], 1.7, '#8d86d8');
          S.ball(x * .55, y * .55, 23, 2, '#c4b5fd');
        }
        S.ball(0, 0, 18, 5.6, '#c084fc');
      }
    },
    dartgun: {
      base: 'armor', muzzle: [27, 16],
      draw(S, c) {
        const energy = c.tier >= 4;
        for (const [x, y] of [[-12, -9], [-12, 9], [12, 0]]) S.tube([0, 0, 12], [x, y, 4], 1.5, '#59636f');
        S.cyl(0, 0, 4.6, 8, 5, '#48525f');
        S.box(-3 - c.rc, 0, 13, 11, 13, 8, energy ? '#155e86' : '#4b5a6e');
        for (const [dy, dz] of [[-2.6, 0], [2.6, 0], [0, 2.8]]) S.tube([3 - c.rc, dy, 15.4 + dz], [22 + c.lvl - c.rc, dy, 15.4 + dz], 1.3, energy ? '#7dd3fc' : '#9aa6b5', '#48525f');
        for (const x of [10, 19]) S.tube([x - c.rc, 0, 16.4], [x + 2 - c.rc, 0, 16.4], 4.4, energy ? '#38bdf8' : c.ac);
        S.box(-7 - c.rc, 0, 4, 9, 20, 3.4, '#22d3ee');
      }
    },
    dino: {
      base: 'stone', muzzle: [20, 17],
      draw(S, c) {
        S.box(-3, 0, 14, 14, 5, 9, '#2f6b52');
        S.box(-3, 0, 16, 16, 14, 2, '#1c3f33');
        S.tube([0 - c.rc, 0, 17], [13 + c.lvl - c.rc, 0, 17], 2.6, '#5a6b76', c.ac);
        S.tube([13 + c.lvl - c.rc, 0, 17], [17 + c.lvl - c.rc, 0, 17], 4.4, '#48525f', '#34d399');
        S.ball(-6, 0, 21, 5, '#f59e0b');
        for (const s of [-7, 7]) { S.tube([-9, s, 14], [-9, s, 25], .8, '#cbd5e1'); S.ball(-9, s, 26, 1.8, '#34d399'); }
      }
    },
    minefactory: {
      base: 'armor', muzzle: null,
      draw(S, c) {
        S.box(-4, 0, 16, 17, 4, 12, '#6b7280');
        S.box(-4, 0, 18, 19, 16, 2.4, '#e0a41c');
        S.box(9, 0, 10, 10, 4, 4, '#3a4350');
        S.tube([4, 0, 9], [15, 0, 6], 3.4, '#48525f', '#1f2937');
        S.cyl(12 + Math.max(0, .8 - c.rec) * 5, 0, 3.4, 8, 2.6, '#f2b632', '#ffd56b');
        S.cyl(-8, -4, 2.8, 18, 9, '#8793a3', '#3a4350');
        S.ball(0, 3, 20, 2.6, '#ef4444');
      }
    },
    portal: {
      base: 'stone', muzzle: [16, 16],
      draw(S, c) {
        const pts = [];
        for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); pts.push([0, Math.cos(a) * 12, 6 + Math.sin(a) * 24]); }
        for (let i = 0; i < 10; i++) S.tube(pts[i], pts[i + 1], 3, i % 2 ? '#6d5bd0' : '#8b7cf0');
        for (const s of [-12, 12]) { S.box(0, s, 7, 7, 4, 7, '#4b46a0'); S.ball(0, s, 13.6, 2.2, '#4cc4f5'); }
        void c;
      }
    }
  };

  /* ---------- plataforma ---------- */
  const BASES = {
    bags: { top: '#9a8a66', side: '#6f6248' },
    camo: { top: '#556b3f', side: '#3b4a2c' },
    wood: { top: '#b07c45', side: '#7a5230' },
    metal: { top: '#6f7f93', side: '#48566a' },
    tech: { top: '#4d627d', side: '#2e3c52' },
    armor: { top: '#66707c', side: '#3d4550' },
    ice: { top: '#bfe3f7', side: '#6aa9cf' },
    stone: { top: '#a9a49a', side: '#6f6a62' },
    pad: { top: '#566273', side: '#343d4b' }
  };
  function drawBase(g, o) {
    const S = pen(g, 0);
    const st = BASES[(DEFS[o.key] || {}).base] || BASES.metal;
    const tier = o.paragon ? 5 : o.tier;
    // sombra projetada (luz de cima e da esquerda)
    g.fillStyle = 'rgba(8,12,20,.34)';
    g.beginPath(); g.ellipse(4, 6, 20, 12.5, 0, 0, TAU); g.fill();
    const trim = o.paragon ? '#f7c531' : tier >= 4 ? o.ac : tier >= 2 ? shade(st.top, .2) : null;
    if (st === BASES.wood) {
      S.cyl(0, 0, 17, -2, 6, st.side, st.top);
      g.strokeStyle = shade(st.top, -.3); g.lineWidth = .8;
      for (let y = -8; y <= 8; y += 4) { const w = Math.sqrt(1 - (y * y) / 100) * 15; g.beginPath(); g.moveTo(-w, y - 4); g.lineTo(w, y - 4); g.stroke(); }
    } else if (st === BASES.bags) {
      S.cyl(0, 0, 16, -2, 5, st.side, '#7c6f52');
    } else {
      S.ngon(0, 0, 17.5, st === BASES.armor ? 6 : 8, -2, 6, st.top);
    }
    if (st === BASES.armor || st === BASES.metal) for (const [x, y] of [[-11, -7], [11, -7], [-11, 7], [11, 7]]) S.disc(x, y, 1.5, 4.2, '#c5ced9');
    if (st === BASES.tech) S.disc(0, 0, 12, 4.2, null, o.ac);
    if (st === BASES.ice) S.disc(0, 0, 12, 4.2, '#e8f8ff', '#6aa9cf');
    if (trim) { g.lineWidth = tier >= 4 || o.paragon ? 2.2 : 1.4; g.strokeStyle = trim; g.beginPath(); g.ellipse(0, -4, 14.6, 10.4, 0, 0, TAU); g.stroke(); }
    if (st === BASES.bags) sandbags(S, 14.5, '#c2a878');
  }
  function drawPips(g, o) {
    const S = pen(g, 0);
    const n = Math.min(4, o.lvl);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 5.6;
      S.box(x, 15.5, 4, 2.6, -2, 4.4, i === 3 && o.spec >= 0 ? o.band : o.ac);
    }
  }
  function drawCrown(g, o) {
    if (o.tier < 3 && !o.paragon) return;
    const col = o.paragon || o.tier >= 5 ? '#ffd23f' : o.tier >= 4 ? o.ac : '#d7dee8';
    const S = pen(g, 0);
    // estandarte de patente atrás da torre
    S.tube([-13, -9, 3], [-13, -9, 23], .8, '#d7dee8');
    S.quad([[-13, -9, 23], [-22, -9, 21], [-19, -9, 17], [-22, -9, 14], [-13, -9, 15]], o.ac);
    S.ball(-13, -9, 24.6, o.paragon || o.tier >= 5 ? 2.6 : 1.8, col);
    if (o.tier >= 5 || o.paragon) {
      S.tube([13, -9, 3], [13, -9, 18], .8, '#d7dee8');
      S.ball(13, -9, 20, 2.6, col);
    }
  }

  /* ---------- sprites ---------- */
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function sprite(key, fn) {
    let c = cache.get(key);
    if (c) return c;
    c = makeCanvas(Math.round(BOX.w * spriteScale), Math.round(BOX.h * spriteScale));
    const g = c.getContext('2d');
    g.setTransform(spriteScale, 0, 0, spriteScale, BOX.ox * spriteScale, BOX.oy * spriteScale);
    fn(g);
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, c);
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
      S.prism([[-7, -5.4], [4, -5.4], [9, 0], [4, 5.4], [-7, 5.4]], 0, 6, o.tier >= 4 ? o.ac : '#8fa0b5');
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
  function draw(g, o) {
    const def = DEFS[o.key] || DEFS.gunner;
    const tier = o.tier || 0, lvl = o.lvl || 1, rec = o.rec || 0;
    const norm = Object.assign({}, o, { tier, lvl, rec });
    const step = def.static ? 0 : ((Math.round((o.ang || 0) / TAU * ANG_STEPS) % ANG_STEPS) + ANG_STEPS) % ANG_STEPS;
    const kick = rec > .55 ? 2 : rec > .2 ? 1 : 0;
    const k = o.key + '|' + step + '|' + kick + '|' + lvl + '|' + o.spec + '|' + tier + '|' + o.ac + '|' + (o.paragon ? 1 : 0);
    const img = sprite(k, sg => {
      drawBase(sg, norm);
      drawCrown(sg, norm);
      const ang = step / ANG_STEPS * TAU;
      const S = pen(sg, ang);
      const scale = o.paragon ? 1.16 : tier >= 4 ? 1.08 : 1;
      sg.save(); sg.translate(0, -2); sg.scale(scale, scale);
      def.draw(S, { rc: kick * 2.2, rec: kick * .4, lvl, tier, ac: o.ac, band: o.band });
      sg.restore();
      drawPips(sg, norm);
    });
    blit(g, img);
    const ang = def.static ? 0 : step / ANG_STEPS * TAU;
    g.save(); g.translate(0, -2);
    live(g, norm, o.key === 'drone' ? (o.ang || 0) : ang);
    if (rec > .25 && def.muzzle && o.key !== 'flame') {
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
    setScale(s) { const v = Math.max(2, Math.min(3, s)); if (v !== spriteScale) { spriteScale = v; cache.clear(); } },
    clear() { cache.clear(); }
  };
})();
