/* Quarentena Z — obstáculos reais dos mapas (no espírito dos TDs clássicos, com arte própria).
 * Ocupam o terreno, tapam o tiro direto e são demolidos com moedas.
 * Forma no chão: círculo {x,y,r} ou cápsula {x,y,l,a,r} (l = meio comprimento, a = ângulo em graus).
 * A geometria daqui vale para a regra do jogo: nada de sorteio (salas online precisam ser idênticas).
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;

  /* [tipo, x, y, r, l, a, h, custo, nome] */
  const LAYOUT = {
    bode: [
      ['boulder', 262, 398, 38, 0, 0, 44, 300, 'Pedra Cabeça de Bode'],
      ['oak', 548, 340, 30, 0, 0, 56, 350, 'Figueira Velha'],
      ['boulder', 696, 540, 42, 0, 0, 46, 350, 'Rocha do Cume']],
    bifurcacao: [
      ['ruin', 330, 320, 42, 0, 0, 49, 350, 'Prédio do Canteiro Central'],
      ['bus', 130, 320, 30, 34, 0, 34, 300, 'Ônibus Atravessado']],
    fenda: [
      ['obelisk', 430, 330, 40, 0, 0, 70, 450, 'Obelisco da Fenda'],
      ['crystal', 680, 220, 36, 0, 0, 55, 350, 'Cristal Instável']],
    four: [
      ['ruin', 646, 200, 48, 24, 48, 59, 450, 'Prédio Desabado'],
      ['bus', 358, 392, 32, 35, -48, 34, 350, 'Ônibus Tombado'],
      ['ruin', 110, 248, 42, 0, 0, 49, 300, 'Loja em Ruínas']],
    forest: [
      ['oak', 614, 256, 51, 0, 0, 71, 400, 'Árvore-Mãe Contaminada'],
      ['boulder', 206, 120, 48, 0, 0, 49, 300, 'Rochedo Musgoso'],
      ['oak', 582, 448, 43, 0, 0, 62, 300, 'Carvalho Antigo']],
    industrial: [
      ['tank', 486, 152, 51, 0, 0, 62, 450, 'Tanque de Pressão'],
      ['containers', 222, 208, 38, 30, -48, 62, 400, 'Pilha de Contêineres'],
      ['boiler', 694, 200, 43, 0, 0, 52, 300, 'Caldeira Enferrujada']],
    ferrovia: [
      ['wagon', 638, 408, 32, 46, 0, 37, 400, 'Vagão Abandonado'],
      ['tank', 430, 400, 43, 0, 0, 65, 350, 'Caixa-d’Água'],
      ['containers', 206, 240, 38, 27, 0, 59, 400, 'Carga Empilhada']],
    espiral: [
      ['reactor', 270, 392, 35, 0, 0, 44, 500, 'Reator Vazando'],
      ['generator', 622, 424, 25, 15, -48, 31, 350, 'Gerador de Contenção'],
      ['reactor', 622, 216, 27, 0, 0, 33, 300, 'Barril Gigante de Resíduo']],
    metro: [
      ['metrocar', 654, 104, 32, 49, 0, 40, 450, 'Composição Descarrilada'],
      ['generator', 406, 208, 38, 19, 48, 46, 350, 'Subestação'],
      ['ruin', 214, 224, 45, 0, 0, 52, 300, 'Desabamento do Túnel']],
    porto: [
      ['containers', 110, 440, 38, 35, 0, 68, 500, 'Muro de Contêineres'],
      ['containers', 494, 504, 38, 19, 0, 55, 350, 'Carga Retida'],
      ['boat', 110, 184, 32, 38, 0, 31, 300, 'Barco Encalhado']],
    artico: [
      ['ice', 582, 264, 51, 0, 0, 59, 400, 'Bloco de Gelo Azul'],
      ['snowtree', 326, 464, 45, 0, 0, 62, 300, 'Pinheiro Colossal'],
      ['ice', 126, 200, 42, 0, 0, 49, 250, 'Fragmento Glacial']],
    pantano: [
      ['deadtree', 182, 416, 48, 0, 0, 74, 400, 'Árvore Morta'],
      ['boat', 334, 520, 32, 35, 48, 31, 300, 'Casco Afundado'],
      ['mushtree', 478, 128, 46, 0, 0, 62, 350, 'Árvore Tóxica']],
    highway: [
      ['mesa', 318, 152, 58, 0, 0, 71, 550, 'Mesa de Arenito'],
      ['truck', 558, 304, 32, 44, 0, 40, 450, 'Carreta Incendiada'],
      ['mesa', 734, 464, 45, 0, 0, 52, 350, 'Pináculo de Pedra'],
      ['truck', 182, 256, 32, 24, 48, 37, 250, 'Caminhão Tanque']],
    zigzag: [
      ['wall', 118, 520, 32, 41, 48, 46, 400, 'Muralha de Concreto'],
      ['bunker', 694, 528, 45, 11, -48, 43, 450, 'Casamata'],
      ['wall', 510, 552, 32, 35, 48, 46, 350, 'Barreira Militar']],
    laboratorio: [
      ['servers', 102, 552, 36, 30, 48, 49, 450, 'Banco de Servidores'],
      ['cryo', 766, 584, 31, 0, 0, 44, 500, 'Tanque Criogênico'],
      ['servers', 662, 168, 27, 15, 0, 36, 300, 'Terminal Blindado']],
    cratera: [
      ['obsidian', 222, 488, 54, 0, 0, 68, 550, 'Pilar de Obsidiana'],
      ['obsidian', 510, 136, 43, 0, 0, 52, 350, 'Espinhaço Vulcânico'],
      ['boulder', 390, 552, 45, 0, 0, 49, 300, 'Rocha Basáltica'],
      ['obsidian', 78, 336, 40, 0, 0, 46, 250, 'Lasca Incandescente']],
    labirinto: [
      ['ruinwall', 134, 168, 32, 46, 0, 55, 450, 'Muralha Rúnica'],
      ['obelisk', 750, 160, 43, 0, 0, 74, 550, 'Obelisco Antigo'],
      ['ruinwall', 302, 336, 32, 35, 0, 52, 350, 'Muro do Labirinto'],
      ['crystal', 78, 344, 42, 0, 0, 65, 400, 'Cristal Selado']]
  };

  function build(mapId) {
    return (LAYOUT[mapId] || []).map((d, i) => {
      const [kind, x, y, r, l, a, h, cost, name] = d;
      return { id: i + 1, kind, x, y, r, l: l || 0, a: a || 0, h, cost, name, cleared: false };
    });
  }

  /* ---------- geometria ---------- */
  function ends(ob) {
    const c = Math.cos((ob.a || 0) * Math.PI / 180) * (ob.l || 0), s = Math.sin((ob.a || 0) * Math.PI / 180) * (ob.l || 0);
    return [ob.x - c, ob.y - s, ob.x + c, ob.y + s];
  }
  function pointSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy;
    let t = len ? ((px - x1) * dx + (py - y1) * dy) / len : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - x1 - dx * t, ey = py - y1 - dy * t;
    return Math.sqrt(ex * ex + ey * ey);
  }
  /* distância de um ponto até a borda do obstáculo (negativa = dentro) */
  function distance(ob, px, py) {
    const e = ends(ob);
    return pointSeg(px, py, e[0], e[1], e[2], e[3]) - ob.r;
  }
  const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  function segSeg(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1 = side(cx, cy, dx, dy, ax, ay), d2 = side(cx, cy, dx, dy, bx, by);
    const d3 = side(ax, ay, bx, by, cx, cy), d4 = side(ax, ay, bx, by, dx, dy);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
    return Math.min(pointSeg(ax, ay, cx, cy, dx, dy), pointSeg(bx, by, cx, cy, dx, dy),
      pointSeg(cx, cy, ax, ay, bx, by), pointSeg(dx, dy, ax, ay, bx, by));
  }
  /* o segmento (x1,y1)-(x2,y2) bate neste obstáculo? */
  function hits(ob, x1, y1, x2, y2) {
    const e = ends(ob), rad = ob.r * .9;
    // descarte rápido pela caixa envolvente
    const m = (ob.l || 0) + rad;
    if ((x1 < ob.x - m && x2 < ob.x - m) || (x1 > ob.x + m && x2 > ob.x + m) ||
        (y1 < ob.y - m && y2 < ob.y - m) || (y1 > ob.y + m && y2 > ob.y + m)) return false;
    if (!ob.l) return pointSeg(ob.x, ob.y, x1, y1, x2, y2) <= rad;
    return segSeg(x1, y1, x2, y2, e[0], e[1], e[2], e[3]) <= rad;
  }
  function blocks(list, x1, y1, x2, y2) {
    for (let i = 0; i < list.length; i++) {
      const ob = list[i];
      if (!ob.cleared && hits(ob, x1, y1, x2, y2)) return ob;
    }
    return null;
  }
  /* distância que um tiro no ângulo dado percorre antes de bater (para sombra e mira) */
  function reach(list, x, y, ang, max) {
    const c = Math.cos(ang), s = Math.sin(ang);
    if (!blocks(list, x, y, x + c * max, y + s * max)) return max;
    let lo = 0, hi = max;
    for (let i = 0; i < 11; i++) {
      const mid = (lo + hi) / 2;
      if (blocks(list, x, y, x + c * mid, y + s * mid)) hi = mid; else lo = mid;
    }
    return lo;
  }

  /* ---------- arte ---------- */
  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade(h, f) {
    const c = hex(h), t = f < 0 ? 0 : 255, p = Math.abs(f);
    return '#' + c.map(v => Math.round(v + (t - v) * p).toString(16).padStart(2, '0')).join('');
  }
  function seeded(n) { let s = (n % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  function trace(g, pts, dx, dy) {
    g.beginPath();
    g.moveTo(pts[0][0] + (dx || 0), pts[0][1] + (dy || 0));
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + (dx || 0), pts[i][1] + (dy || 0));
    g.closePath();
  }
  function paintPoly(g, pts, fill, line, width, dx, dy) {
    trace(g, pts, dx, dy);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = width || 1.2; g.stroke(); }
  }
  /* contorno no chão: retângulo girado, cápsula ou pedra irregular (centro em 0,0) */
  function boxShape(halfW, halfD, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    return [[-halfW, -halfD], [halfW, -halfD], [halfW, halfD], [-halfW, halfD]].map(([x, y]) => [x * c - y * s, x * s + y * c]);
  }
  function capsuleShape(l, r, ang, n) {
    const pts = [];
    for (let k = 0; k < 2; k++) {
      const cx = (k ? -l : l), a0 = (k ? Math.PI / 2 : -Math.PI / 2);
      for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI; pts.push([cx + Math.cos(a) * r, Math.sin(a) * r]); }
    }
    const c = Math.cos(ang), s = Math.sin(ang);
    return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
  }
  function rockShape(r, n, rng, jag, squash) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rng() * .25, q = r * (1 - jag / 2 + rng() * jag);
      pts.push([Math.cos(a) * q, Math.sin(a) * q * (squash || .9)]);
    }
    return pts;
  }
  /* sombra projetada: sol de cima e da esquerda */
  function castShadow(g, pts, h) {
    const n = 7;
    for (let i = 1; i <= n; i++) {
      trace(g, pts, h * .75 * i / n, h * .36 * i / n);
      g.fillStyle = 'rgba(4,8,20,.075)'; g.fill();
    }
    g.lineJoin = 'round';
    paintPoly(g, pts, 'rgba(0,0,0,.30)', 'rgba(0,0,0,.16)', 7, 1.5, 2.5);
  }
  /* prisma: paredes visíveis com luz pela esquerda + topo */
  function extrude(g, pts, h, side, top, base, deco) {
    const z = base || 0, n = pts.length;
    let cx = 0, cy = 0;
    for (const p of pts) { cx += p[0] / n; cy += p[1] / n; }
    const faces = [];
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      let nx = q[1] - p[1], ny = -(q[0] - p[0]);
      if (nx * ((p[0] + q[0]) / 2 - cx) + ny * ((p[1] + q[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
      const len = Math.hypot(nx, ny) || 1;
      if (ny / len > -.02) faces.push({ p, q, nx: nx / len, y: (p[1] + q[1]) / 2 });
    }
    faces.sort((a, b) => a.y - b.y);
    for (const f of faces) {
      const quad = [[f.p[0], f.p[1] - z], [f.q[0], f.q[1] - z], [f.q[0], f.q[1] - z - h], [f.p[0], f.p[1] - z - h]];
      const col = shade(side, f.nx < 0 ? -f.nx * .28 : -f.nx * .38);
      const grad = g.createLinearGradient(0, f.y - z - h, 0, f.y - z);
      grad.addColorStop(0, shade(col, .08)); grad.addColorStop(1, shade(col, -.34));
      paintPoly(g, quad, grad, col, .8);
      if (deco) deco(f, quad);
    }
    const lid = pts.map(p => [p[0], p[1] - z - h]);
    paintPoly(g, lid, top);
    paintPoly(g, lid, null, 'rgba(8,12,24,.55)', 1.2);
    // filete de luz na borda iluminada
    g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i < n; i++) {
      const p = lid[i], q = lid[(i + 1) % n];
      if ((p[0] + q[0]) / 2 < cx * 1 + 1 && (p[1] + q[1]) / 2 < cy - z - h + 2) { g.moveTo(p[0], p[1] + 1.2); g.lineTo(q[0], q[1] + 1.2); }
    }
    g.stroke();
    return lid;
  }
  /* ponto (u: 0..1 ao longo da parede, v: 0..1 de baixo para cima) */
  const onFace = (quad, u, v) => {
    const bx = quad[0][0] + (quad[1][0] - quad[0][0]) * u, by = quad[0][1] + (quad[1][1] - quad[0][1]) * u;
    const tx = quad[3][0] + (quad[2][0] - quad[3][0]) * u, ty = quad[3][1] + (quad[2][1] - quad[3][1]) * u;
    return [bx + (tx - bx) * v, by + (ty - by) * v];
  };
  const patch = (g, quad, u0, u1, v0, v1, col) => paintPoly(g, [onFace(quad, u0, v0), onFace(quad, u1, v0), onFace(quad, u1, v1), onFace(quad, u0, v1)], col);
  const faceLen = quad => Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]);
  function ellipse(g, x, y, rx, ry, fill, line) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = line; g.lineWidth = 1.1; g.stroke(); }
  }
  function glow(g, x, y, r, col) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, col.slice(0, 7) + '00');
    ellipse(g, x, y, r, r, gr);
  }
  function rubble(g, rng, rx, ry, n, col) {
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, x = Math.cos(a) * rx * (.85 + rng() * .3), y = Math.sin(a) * ry * (.85 + rng() * .3), s = 1.6 + rng() * 3;
      ellipse(g, x + 1, y + 1.5, s, s * .7, 'rgba(0,0,0,.3)');
      ellipse(g, x, y, s, s * .7, shade(col, rng() * .3 - .15), 'rgba(0,0,0,.35)');
    }
  }
  const angOf = ob => (ob.a || 0) * Math.PI / 180;

  /* ----- pintores ----- */
  const ART = {
    /* prédio em ruínas / bunker */
    building(g, ob, rng, opt) {
      const wall = opt.wall || '#9a8574', roof = opt.roof || '#5d6672';
      const pts = boxShape((ob.l || 0) + ob.r * .86, ob.r * .74, angOf(ob));
      castShadow(g, pts, ob.h);
      const lid = extrude(g, pts, ob.h, wall, shade(wall, .16), 0, (f, q) => {
        const len = faceLen(q), cols = Math.max(1, Math.round(len / 13));
        for (let i = 0; i < cols; i++) {
          const u0 = (i + .22) / cols, u1 = (i + .74) / cols;
          for (const [v0, v1] of [[.12, .38], [.55, .81]]) {
            patch(g, q, u0 - .02, u1 + .02, v0 - .05, v1 + .05, 'rgba(0,0,0,.35)');
            patch(g, q, u0, u1, v0, v1, rng() < .24 ? '#ffcf63' : '#1a2636');
            patch(g, q, u0, (u0 + u1) / 2, (v0 + v1) / 2, v1, 'rgba(160,210,255,.22)');
          }
        }
        patch(g, q, 0, 1, .93, 1, 'rgba(255,255,255,.16)');
      });
      // telhado recuado, caixa de ar e buraco de explosão
      const inner = lid.map(p => [p[0] * .78, (p[1] + ob.h) * .72 - ob.h]);
      paintPoly(g, inner, roof, 'rgba(0,0,0,.45)');
      const u = ob.r * .3;
      extrude(g, boxShape(u, u * .7, 0).map(p => [p[0] - ob.r * .25, p[1]]), 6, '#8d95a1', '#aeb6c2', ob.h);
      const hole = rockShape(ob.r * .28, 8, rng, .6, .6).map(p => [p[0] + ob.r * .34, p[1] - ob.h - 1]);
      paintPoly(g, hole, '#17131a', '#3b302b', 2);
      rubble(g, rng, (ob.l || 0) + ob.r, ob.r * .82, 9, wall);
    },
    /* veículos grandes: ônibus, carreta, vagão, barco */
    vehicle(g, ob, rng, opt) {
      const col = opt.body || '#c0473a', a = angOf(ob), L = (ob.l || 0) + ob.r, D = ob.r * .72;
      const prow = opt.boat ? [[-L, -D * .8], [L * .45, -D], [L, 0], [L * .45, D], [-L, D * .8]] : null;
      const c = Math.cos(a), s = Math.sin(a), rot = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
      const pts = prow ? prow.map(rot) : boxShape(L, D, a);
      castShadow(g, pts, ob.h);
      if (!opt.boat) for (const u of [-.72, -.44, .44, .72]) for (const v of [-1, 1]) { const p = rot([u * L, v * D]); ellipse(g, p[0], p[1] + 1, 7, 6, '#12151b', '#000'); ellipse(g, p[0], p[1] + 1, 3, 2.6, '#6b7280'); }
      const lid = extrude(g, pts, ob.h, col, shade(col, .2), opt.boat ? 0 : 4, (f, q) => {
        const len = faceLen(q);
        patch(g, q, 0, 1, .18, .3, opt.stripe || '#f2c14e');
        if (len > 30) { const n = Math.max(2, Math.round(len / 14)); for (let i = 0; i < n; i++) { patch(g, q, (i + .18) / n, (i + .82) / n, .46, .84, '#15202e'); patch(g, q, (i + .18) / n, (i + .45) / n, .66, .84, 'rgba(170,215,255,.35)'); } }
        for (let i = 0; i < 3; i++) patch(g, q, rng(), rng(), 0, .14, 'rgba(90,45,20,.5)');
      });
      let cx = 0, cy = 0; for (const p of lid) { cx += p[0] / lid.length; cy += p[1] / lid.length; }
      if (opt.boat) {
        extrude(g, boxShape(L * .34, D * .55, a).map(p => [p[0] - c * L * .25, p[1] - s * L * .25]), 12, '#d8dee6', '#f4f7fb', ob.h);
        ellipse(g, c * L * .3, s * L * .3 - ob.h - 3, 5, 3, '#e8b51c', '#000');
      } else {
        for (const u of [-.55, 0, .55]) extrude(g, boxShape(L * .17, D * .5, a).map(p => [p[0] + c * L * u, p[1] + s * L * u]), 3.5, shade(col, -.1), shade(col, .3), ob.h + 4);
        const front = rot([L - 3, 0]);
        glow(g, front[0], front[1] - ob.h * .45, 9, '#fff2b0cc');
      }
      rubble(g, rng, L, D + 5, 6, '#6f6a63');
    },
    /* pilha de contêineres */
    containers(g, ob, rng) {
      const cols = ['#b8452f', '#2d6ea8', '#3f8a54', '#c98a1e', '#7a5aa8'], a = angOf(ob), L = (ob.l || 0) + ob.r * .9, D = ob.r * .74;
      const base = boxShape(L, D, a);
      castShadow(g, base, ob.h);
      const ribs = (f, q) => { const n = Math.max(3, Math.round(faceLen(q) / 6)); for (let i = 0; i < n; i++) patch(g, q, (i + .55) / n, (i + .85) / n, .08, .92, 'rgba(0,0,0,.22)'); patch(g, q, 0, 1, 0, .09, 'rgba(0,0,0,.4)'); patch(g, q, 0, 1, .91, 1, 'rgba(255,255,255,.18)'); };
      const h1 = ob.h * .56, c1 = cols[(rng() * 5) | 0];
      extrude(g, base, h1, c1, shade(c1, .14), 0, ribs);
      const c2 = cols[(rng() * 5) | 0], shift = (rng() - .5) * L * .4;
      const upper = boxShape(L * .66, D * .92, a + (rng() - .5) * .16).map(p => [p[0] + shift, p[1]]);
      const lid = extrude(g, upper, ob.h - h1, c2, shade(c2, .14), h1, ribs);
      for (const p of lid) ellipse(g, p[0] * .92 + shift * .08, p[1] + 1.5, 1.6, 1.4, '#20242c');
    },
    /* tanque industrial / reator */
    tank(g, ob, rng, opt) {
      const col = opt.body || '#8f9aa8', r = ob.r * .96, ring = [];
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; ring.push([Math.cos(a) * r, Math.sin(a) * r * .78]); }
      castShadow(g, ring, ob.h);
      extrude(g, ring.map(p => [p[0] * 1.08, p[1] * 1.08]), 5, '#454b57', '#6b7280');
      extrude(g, ring, ob.h - 5, col, shade(col, .1), 5, (f, q) => {
        patch(g, q, 0, 1, .16, .24, 'rgba(0,0,0,.32)'); patch(g, q, 0, 1, .74, .82, 'rgba(0,0,0,.32)');
        const k = Math.round((Math.atan2(f.p[1], f.p[0]) + TAU) / TAU * 22);
        patch(g, q, 0, 1, .42, .56, k % 2 ? '#f2b632' : '#23262e');
      });
      const y = -ob.h;
      const dome = g.createRadialGradient(-r * .3, y - r * .45, 2, 0, y - 3, r * 1.05);
      dome.addColorStop(0, shade(col, .55)); dome.addColorStop(.6, col); dome.addColorStop(1, shade(col, -.45));
      g.beginPath(); g.ellipse(0, y, r * .86, r * .66, 0, 0, TAU); g.fillStyle = dome; g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.stroke();
      if (opt.glow) glow(g, 0, y - 4, r * .6, opt.glow + 'dd');
      ellipse(g, 0, y - 5, r * .2, r * .14, opt.cap || '#3a404c', '#000');
      g.strokeStyle = shade(col, -.5); g.lineWidth = 3.5; g.beginPath(); g.moveTo(r * .55, y); g.quadraticCurveTo(r * 1.05, y - 10, r * .98, -4); g.stroke();
      rubble(g, rng, r * 1.15, r * .85, 6, '#5b626e');
    },
    /* pedras: rocha, mesa do deserto, gelo, obsidiana */
    rock(g, ob, rng, opt) {
      const col = opt.stone || '#8a8f8b', n = 11, jag = opt.jag || .28;
      const base = rockShape(ob.r * 1.04, n, rng, jag, .86);
      castShadow(g, base, ob.h);
      const strata = (f, q) => { if (opt.strata) for (const v of [.24, .52, .78]) patch(g, q, 0, 1, v, v + .08, 'rgba(255,220,180,.2)'); if (rng() < .45) patch(g, q, .35, .62, rng() * .4, .55 + rng() * .4, 'rgba(0,0,0,.18)'); };
      extrude(g, base, ob.h * .5, col, shade(col, .06), 0, strata);
      const mid = rockShape(ob.r * .8, n - 2, rng, jag, .82).map(p => [p[0] - ob.r * .08, p[1] - ob.r * .03]);
      extrude(g, mid, ob.h * .34, shade(col, .05), shade(col, .14), ob.h * .5, strata);
      const top = rockShape(ob.r * .48, 7, rng, jag * 1.4, .8).map(p => [p[0] - ob.r * .15, p[1] - ob.r * .08]);
      const lid = extrude(g, top, ob.h * .22, shade(col, .1), opt.cap || shade(col, .28), ob.h * .84);
      if (opt.cap) paintPoly(g, lid.map(p => [p[0] * .92, p[1] - 1]), opt.cap);
      if (opt.veins) {
        g.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          let x = (rng() - .5) * ob.r * 1.4, y = (rng() - .2) * ob.r * .6;
          const p = [[x, y - ob.h * .45]];
          for (let k = 0; k < 3; k++) { x += (rng() - .5) * 10; y += rng() * 7; p.push([x, y - ob.h * .45]); }
          for (const [w, c] of [[4, opt.veins + '66'], [1.5, '#fff1b0']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p) g.lineTo(q[0], q[1]); g.stroke(); }
        }
      }
      if (opt.shine) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const x = (rng() - .6) * ob.r, y = -ob.h + (rng() - .3) * ob.r * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + rng() * 8, y - 3 - rng() * 5); g.stroke(); } }
      rubble(g, rng, ob.r * 1.2, ob.r * .95, 9, col);
    },
    /* árvore gigante */
    tree(g, ob, rng, opt) {
      const leaf = opt.leaf || '#2f7a35', r = ob.r, top = -ob.h;
      ellipse(g, r * .55, r * .22, r * 1.25, r * .82, 'rgba(4,14,8,.34)');
      for (let i = 0; i < 6; i++) { // raízes
        const a = i / 6 * TAU + rng() * .5;
        g.strokeStyle = '#4a2f1a'; g.lineWidth = 6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(Math.cos(a) * r * .45, Math.sin(a) * r * .35 - 3, Math.cos(a) * r * .85, Math.sin(a) * r * .66); g.stroke();
      }
      const trunk = g.createLinearGradient(-r * .3, 0, r * .3, 0);
      trunk.addColorStop(0, '#8a5c36'); trunk.addColorStop(1, '#341f10');
      paintPoly(g, [[-r * .34, 2], [-r * .2, top * .8], [r * .2, top * .8], [r * .34, 2], [0, 7]], trunk, '#1f1209');
      if (opt.dead) {
        g.strokeStyle = '#4b321f'; g.lineCap = 'round';
        const branch = (x, y, a, len, w) => { const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); if (w > 2) for (const d of [-.6, .55]) branch(ex, ey, a + d + (rng() - .5) * .4, len * .68, w * .62); };
        for (const a of [-2.7, -2.0, -1.2, -.45]) branch(0, top * .68, a, r * .52, 7);
        for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(150,200,60,.7)'; g.lineWidth = 1.4; const x = (rng() - .5) * r * 1.6, y = top - rng() * 14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y + 8, x - 1, y + 15); g.stroke(); }
        return;
      }
      const ball = (x, y, rad, c) => {
        const gr = g.createRadialGradient(x - rad * .4, y - rad * .45, 1, x, y, rad * 1.05);
        gr.addColorStop(0, shade(c, .4)); gr.addColorStop(.55, c); gr.addColorStop(1, shade(c, -.42));
        ellipse(g, x, y, rad, rad * .9, gr, 'rgba(6,24,10,.4)');
      };
      ellipse(g, 0, top + r * .2, r * 1.05, r * .8, shade(leaf, -.58));
      for (const [ring, lift, tone, n, size] of [[.74, r * .22, -.24, 12, .38], [.5, -r * .06, -.04, 9, .36], [.24, -r * .3, .16, 6, .33]]) {
        const off = rng() * TAU;
        for (let i = 0; i < n; i++) { const a = off + i / n * TAU; ball(Math.cos(a) * r * ring, top + lift + Math.sin(a) * r * ring * .72, r * size * (.9 + rng() * .25), shade(leaf, tone + rng() * .08 - .04)); }
      }
      ball(-r * .14, top - r * .42, r * .36, shade(leaf, .18));
      for (let i = 0; i < 40; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * r * .86; ellipse(g, Math.cos(a) * d - r * .08, top - r * .08 + Math.sin(a) * d * .72, 1.8, 1.1, rng() < .6 ? 'rgba(220,255,150,.4)' : 'rgba(4,26,8,.34)'); }
      if (opt.snow) for (let i = 0; i < 16; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * r * .6; ellipse(g, Math.cos(a) * d - r * .15, top - r * .34 + Math.sin(a) * d * .5, 4 + rng() * 4, 2.4 + rng() * 2, 'rgba(244,251,255,.92)'); }
    },
    /* muralha / barreira comprida */
    wall(g, ob, rng, opt) {
      const col = opt.stone || '#8e9098', a = angOf(ob), L = (ob.l || 0) + ob.r, D = ob.r * .62;
      castShadow(g, boxShape(L, D, a), ob.h);
      const c = Math.cos(a), s = Math.sin(a), n = Math.max(3, Math.round(L * 2 / 24)), seg = L * 2 / n;
      const parts = [];
      for (let i = 0; i < n; i++) { const u = -L + seg * (i + .5); parts.push({ x: c * u, y: s * u, h: ob.h * (.82 + rng() * .18) }); }
      parts.sort((p, q) => p.y - q.y || p.x - q.x);
      for (const p of parts) {
        const pts = boxShape(seg / 2 + .6, D, a).map(q => [q[0] + p.x, q[1] + p.y]);
        const lid = extrude(g, pts, p.h, col, shade(col, .18), 0, (f, q) => { patch(g, q, 0, 1, .46, .52, 'rgba(0,0,0,.28)'); patch(g, q, .48, .54, 0, .46, 'rgba(0,0,0,.28)'); if (opt.stripes) for (let k = 0; k < 3; k++) patch(g, q, k / 3 + .04, k / 3 + .2, .66, .86, '#f2b632'); });
        let mx = 0, my = 0; for (const q of lid) { mx += q[0] / 4; my += q[1] / 4; }
        extrude(g, boxShape(seg * .28, D * .8, a).map(q => [q[0] + mx, q[1] + my + p.h]), 5, shade(col, -.06), shade(col, .26), p.h);
        if (opt.rune && rng() < .6) glow(g, mx, my + p.h * .5, 8, opt.rune + 'cc');
      }
      rubble(g, rng, L * .95, D + 8, 12, col);
    },
    /* obelisco / cristais gigantes */
    spire(g, ob, rng, opt) {
      const col = opt.crystal || '#b06cf0', r = ob.r;
      const ped = rockShape(r, 8, rng, .08, .8);
      castShadow(g, ped, ob.h);
      extrude(g, ped, 7, opt.stone || '#5a5170', shade(opt.stone || '#5a5170', .2));
      extrude(g, ped.map(p => [p[0] * .7, p[1] * .7]), 5, opt.stone || '#5a5170', shade(opt.stone || '#5a5170', .3), 7);
      glow(g, 0, -ob.h * .6, r * 1.15, col + '77');
      const shards = [[-r * .42, -6, .58, .2], [r * .4, -4, .66, .2], [0, -2, 1.15, .3], [-r * .1, 8, .46, .17]];
      for (const [x, y, k, w] of shards) {
        const hh = ob.h * k, ww = r * w, by = y - 10;
        paintPoly(g, [[x - ww, by], [x - ww * .8, by - hh * .72], [x, by - hh], [x, by + 3]], shade(col, .25), shade(col, -.5), 1);
        paintPoly(g, [[x, by + 3], [x, by - hh], [x + ww * .8, by - hh * .72], [x + ww, by]], shade(col, -.25), shade(col, -.5), 1);
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - ww * .55, by - 4); g.lineTo(x - ww * .45, by - hh * .68); g.stroke();
        glow(g, x, by - hh, 7, '#ffffffcc');
      }
      rubble(g, rng, r * 1.15, r * .9, 7, opt.stone || '#5a5170');
    },
    /* racks de servidores / geradores */
    machine(g, ob, rng, opt) {
      const col = opt.body || '#2c3a52', led = opt.led || '#2be3a1', L = (ob.l || 0) + ob.r * .9, D = ob.r * .68, a = angOf(ob);
      const base = boxShape(L, D, a);
      castShadow(g, base, ob.h);
      extrude(g, base.map(p => [p[0] * 1.1, p[1] * 1.14]), 5, '#1b2232', '#39435a');
      const lid = extrude(g, base, ob.h - 5, col, shade(col, .18), 5, (f, q) => {
        const n = Math.max(2, Math.round(faceLen(q) / 13));
        for (let i = 0; i < n; i++) {
          patch(g, q, (i + .12) / n, (i + .88) / n, .1, .9, '#0d1320');
          for (let k = 0; k < 4; k++) patch(g, q, (i + .22) / n, (i + .22 + rng() * .5) / n, .18 + k * .18, .25 + k * .18, rng() < .7 ? led : '#ffb020');
        }
      });
      for (const u of [-.45, .45]) {
        const x = Math.cos(a) * L * u, y = Math.sin(a) * L * u - ob.h;
        ellipse(g, x, y, D * .5, D * .36, '#11182a', '#5b6884');
        glow(g, x, y, D * .45, led + 'aa');
        g.strokeStyle = '#8a97b4'; g.lineWidth = 1.4; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k * 2.1) * D * .46, y + Math.sin(k * 2.1) * D * .33); g.stroke(); }
      }
      g.strokeStyle = '#0b0f19'; g.lineWidth = 3; const p = lid[0]; g.beginPath(); g.moveTo(p[0] + 4, p[1] + 2); g.quadraticCurveTo(p[0] - 14, p[1] + 10, p[0] - 8, D); g.stroke();
    }
  };

  const STYLE = {
    ruin: ['building', {}], bunker: ['building', { wall: '#77705f', roof: '#4d5140' }],
    bus: ['vehicle', { body: '#d39a22', stripe: '#23262e' }], truck: ['vehicle', { body: '#b8402f', stripe: '#e8e2d0' }],
    wagon: ['vehicle', { body: '#7a4a38', stripe: '#f2b632' }], metrocar: ['vehicle', { body: '#9aa8bd', stripe: '#2f9fd8' }],
    boat: ['vehicle', { body: '#a8432f', stripe: '#f1f5f9', boat: true }],
    containers: ['containers', {}],
    tank: ['tank', {}], reactor: ['tank', { body: '#a59a4a', glow: '#b8ff3a', cap: '#6a7a1a' }], boiler: ['tank', { body: '#a0603f', cap: '#3a2a20' }],
    cryo: ['tank', { body: '#a8c8d8', glow: '#6ff7ff', cap: '#2b5566' }],
    boulder: ['rock', { stone: '#868d82', cap: '#5f8a3c' }], mesa: ['rock', { stone: '#b0603a', strata: true, jag: .22 }],
    ice: ['rock', { stone: '#8cc4e4', cap: '#eefaff', shine: true, jag: .4 }], obsidian: ['rock', { stone: '#3b2b30', veins: '#ff7a1a', jag: .5 }],
    oak: ['tree', {}], snowtree: ['tree', { leaf: '#2a5f52', snow: true }], deadtree: ['tree', { dead: true }], mushtree: ['tree', { leaf: '#5f7d22' }],
    wall: ['wall', { stripes: true }], ruinwall: ['wall', { stone: '#766a92', rune: '#e879f9' }],
    obelisk: ['spire', {}], crystal: ['spire', { crystal: '#38d6ff', stone: '#5c7488' }],
    servers: ['machine', {}], generator: ['machine', { body: '#4a5262', led: '#ffd24a' }]
  };

  /* desenha o obstáculo com o centro da base em (0,0) */
  function draw(g, ob) {
    const [painter, opt] = STYLE[ob.kind] || STYLE.boulder;
    const rng = seeded(Math.round(ob.x * 7 + ob.y * 13 + ob.id * 101));
    g.save();
    ART[painter](g, ob, rng, opt);
    g.restore();
  }
  /* o que sobra depois da demolição */
  function drawCleared(g, ob) {
    const rng = seeded(Math.round(ob.x * 3 + ob.y * 5 + 17));
    const pts = ob.l ? capsuleShape(ob.l, ob.r * .8, angOf(ob), 6) : rockShape(ob.r * .9, 12, rng, .3, .85);
    paintPoly(g, pts, 'rgba(20,14,10,.28)');
    rubble(g, rng, (ob.l || 0) * .8 + ob.r * .6, ob.r * .55, 11, '#7b736a');
  }
  /* caixa de desenho em volta da base (para o cache de imagem) */
  function bounds(ob) {
    const m = (ob.l || 0) + ob.r * 1.45 + 10;
    return { left: m, top: (ob.l || 0) + ob.h * 1.35 + ob.r * 1.4 + 10, right: m + ob.h * .8, bottom: m };
  }

  /* silhueta [x0,y0,x1,y1] das construções fixas do cenário (medida no desenho): torre não sobe nelas */
  const STRUCTURES = {
    four: [[218,145,271,186],[448,145,501,186],[678,345,731,386],[448,455,501,496],[22,18,115,95],[568,14,666,89],[800,16,915,97],[22,498,121,587],[144,514,241,587],[744,508,843,591],[848,496,940,579]],
    industrial: [[42,19,87,74],[462,19,507,74]],
    metro: [[218,261,259,306],[418,261,459,306],[608,301,649,346]],
    highway: [[94,365,136,395],[632,540,675,569],[223,524,266,554],[830,482,873,512],[720,30,763,60],[844,48,886,78],[23,330,66,360],[95,448,137,478],[811,415,853,444],[805,109,847,139],[198,466,240,496],[875,345,918,374],[504,183,546,213],[13,252,56,282],[367,29,409,59],[900,535,942,565],[305,556,348,586]],
    suburbio: [[34,18,111,93],[351,18,434,93],[546,18,627,91],[41,461,128,538],[671,391,754,466],[64,113,128,153],[691,518,763,560]],
    ferrovia: [[60,37,146,72],[150,37,236,72],[240,37,326,72],[330,37,416,72],[120,537,206,572],[210,537,296,572],[300,537,386,572],[520,537,606,572],[668,580,712,609],[66,455,110,484],[539,47,583,76],[838,504,882,533],[48,256,92,284],[84,576,128,605],[34,204,77,233],[264,371,308,400],[902,586,946,615],[420,201,463,230],[758,520,802,549],[704,24,748,53],[893,515,937,544],[22,364,66,393],[12,578,56,607],[403,580,447,609]],
    porto: [[60,241,99,337],[254,199,305,311],[564,159,615,271],[159,23,202,52],[46,537,90,566],[870,54,914,83],[796,585,840,614],[844,424,888,453],[892,506,936,535],[907,343,951,372],[276,26,320,55],[29,341,73,370],[815,73,859,102],[119,295,163,324],[615,469,659,498],[834,485,878,514]],
    artico: [[59,514,110,550],[559,529,610,565],[739,44,790,80]],
    zigzag: [[33,516,94,559],[198,28,259,71],[388,28,449,71],[578,28,639,71]],
    aneis: [[422,299,477,352]],
    laboratorio: [[271,229,318,297],[271,324,318,392],[551,229,598,297],[551,324,598,392]],
    represa: [[332,590,376,619],[63,383,107,412],[818,427,862,456],[86,496,129,525],[685,574,729,603],[607,194,651,223],[869,412,913,441],[186,26,230,54],[662,69,706,98],[505,29,548,58],[844,572,888,601],[895,593,939,622],[12,367,56,396]]
  };
  function onStructure(mapId, px, py, pad) {
    return (STRUCTURES[mapId] || []).some(([x0, y0, x1, y1]) => px > x0 - pad && px < x1 + pad && py > y0 - pad && py < y1 + pad);
  }
  /* o obstáculo aparece "de pé": a área ocupada na tela é o chão varrido até a altura dele */
  function covers(ob, px, py, pad) {
    const h = ob.h || 0, n = Math.max(1, Math.ceil(h / 10));
    for (let i = 0; i <= n; i++) if (distance(ob, px, py + h * i / n) < pad) return true;
    return false;
  }

  const api = { LAYOUT, STRUCTURES, build, distance, covers, onStructure, hits, blocks, reach, draw, drawCleared, bounds };
  root.QZ_OBSTACLES = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
