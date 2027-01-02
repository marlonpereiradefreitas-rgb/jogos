/* Quarentena Z — arte dos 18 mapas (terreno texturizado, estrada com relevo e cenário em 3D).
 * Tudo é gerado por código e pintado uma única vez num canvas de fundo.
 * Luz sempre vinda de cima e da esquerda: sombras caem para baixo e para a direita.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = 'rgba(14,18,26,.45)';

  /* terreno: [escuro, médio, claro] · road: [borda, meio-fio, leito, trilha] */
  const THEMES = {
    four:        { ground: 'slab',  c: ['#474f58', '#5a636d', '#6d7782'], road: ['#20252c', '#c9ced6', '#3a4049', '#454c57'], style: 'urban',     mark: '#f6c945' },
    suburbio:    { ground: 'grass', c: ['#3f7a30', '#55963b', '#70ad48'], road: ['#34502a', '#d9dee5', '#59636f', '#646f7c'], style: 'suburb',    mark: '#f8fafc' },
    forest:      { ground: 'grass', c: ['#234d27', '#306533', '#477c3a'], road: ['#203a1e', '#7a5a38', '#a57c4e', '#b68d5c'], style: 'dirt',      mark: '#d9b982' },
    clareira:    { ground: 'grass', c: ['#2b2a52', '#3b3a6b', '#515086'], road: ['#1b1a33', '#8f8a86', '#6f6a70', '#7f7a82'], style: 'cobble',    mark: '#c084fc' },
    industrial:  { ground: 'plate', c: ['#4a3f37', '#5d5047', '#706157'], road: ['#231c17', '#e0ac1c', '#45494d', '#52575b'], style: 'hazard',    mark: '#f5b31a' },
    ferrovia:    { ground: 'sand',  c: ['#6f5c43', '#867054', '#9d8565'], road: ['#3c3123', '#8b8178', '#5a524b', '#665d55'], style: 'rails',     mark: '#f59e0b' },
    espiral:     { ground: 'plate', c: ['#3f3a22', '#514a2c', '#655c38'], road: ['#1d1a0c', '#facc15', '#46402a', '#554e33'], style: 'hazard',    mark: '#fde047' },
    metro:       { ground: 'tile',  c: ['#24344f', '#2f4263', '#3c5379'], road: ['#0d1420', '#4f9fd0', '#262f3d', '#2f3a4a'], style: 'rails',     mark: '#38bdf8' },
    cruzamento:  { ground: 'grass', c: ['#24503f', '#2f6650', '#438063'], road: ['#193629', '#dbe2ea', '#465365', '#526074'], style: 'viaduct',   mark: '#7dd3fc' },
    porto:       { ground: 'slab',  c: ['#3b5568', '#4a6a80', '#5d8098'], road: ['#1a2b39', '#e8b51c', '#48566a', '#546378'], style: 'dock',      mark: '#e8eef5' },
    artico:      { ground: 'snow',  c: ['#b9d6ea', '#d6eaf7', '#f4fbff'], road: ['#8fb6d0', '#f2f8fc', '#56687e', '#62758c'], style: 'arctic',    mark: '#bae6fd' },
    pantano:     { ground: 'mud',   c: ['#2e3d18', '#3d5020', '#52662c'], road: ['#1e260e', '#5a3f26', '#7a5836', '#866240'], style: 'boardwalk', mark: '#a3e635' },
    highway:     { ground: 'sand',  c: ['#9a5330', '#b5673c', '#cc8050'], road: ['#5e2f18', '#e2c49a', '#3a3d43', '#44484f'], style: 'highway',   mark: '#f6c945' },
    zigzag:      { ground: 'mud',   c: ['#4e3f2f', '#645240', '#7a6650'], road: ['#2b2118', '#a58a60', '#564e44', '#62594e'], style: 'trench',    mark: '#d6c39c' },
    aneis:       { ground: 'plate', c: ['#46262a', '#593236', '#6d4044'], road: ['#1f0f11', '#f59e0b', '#4a4a52', '#565660'], style: 'forge',     mark: '#38bdf8' },
    laboratorio: { ground: 'tile',  c: ['#2a5461', '#356a79', '#448292'], road: ['#0c2029', '#2be3a1', '#1b2942', '#243452'], style: 'circuit',   mark: '#38bdf8' },
    cratera:     { ground: 'rock',  c: ['#2c1512', '#412019', '#572b20'], road: ['#150806', '#f97316', '#382a27', '#453431'], style: 'lava',      mark: '#fde047' },
    labirinto:   { ground: 'tile',  c: ['#2e2347', '#3b2e5a', '#4b3b70'], road: ['#160f26', '#a855f7', '#453a5c', '#52456c'], style: 'crypt',     mark: '#e879f9' }
  };

  const LIGHTS = {
    four: [[245, 165, 170, '150,200,255'], [475, 475, 170, '255,220,120']],
    suburbio: [[235, 215, 220, '255,235,150']],
    forest: [[200, 120, 200, '180,255,160'], [540, 420, 190, '255,190,100']],
    clareira: [[405, 310, 230, '120,200,255'], [235, 165, 150, '192,132,252']],
    industrial: [[180, 280, 170, '255,160,70'], [580, 130, 160, '255,210,60']],
    ferrovia: [[320, 140, 190, '255,200,80'], [520, 475, 170, '255,140,50']],
    espiral: [[450, 320, 230, '255,215,40']],
    metro: [[150, 125, 190, '60,190,255'], [545, 170, 180, '60,230,200']],
    cruzamento: [[368, 295, 200, '80,200,255']],
    porto: [[280, 300, 200, '80,190,255'], [590, 260, 190, '255,215,80']],
    artico: [[635, 95, 170, '255,225,180']],
    pantano: [[235, 260, 200, '170,240,60'], [565, 360, 190, '140,210,40']],
    highway: [[265, 245, 220, '255,190,110']],
    zigzag: [[320, 300, 190, '255,200,80']],
    aneis: [[450, 320, 230, '60,190,255'], [250, 180, 160, '255,165,30']],
    laboratorio: [[295, 315, 190, '50,240,170'], [575, 315, 190, '60,190,255']],
    cratera: [[290, 310, 210, '255,120,30'], [570, 310, 210, '255,70,60']],
    labirinto: [[350, 240, 190, '192,132,252'], [580, 425, 180, '232,121,249']]
  };

  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function shade(h, f) {
    const c = hex(h), t = f < 0 ? 0 : 255, p = Math.abs(f);
    return '#' + c.map(v => Math.round(v + (t - v) * p).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- ruído ---------- */
  function noiseGrid(rng) {
    const N = 64, v = new Float32Array(N * N);
    for (let i = 0; i < v.length; i++) v[i] = rng();
    const s = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = s(x - xi), fy = s(y - yi);
      const a = xi & 63, b = (xi + 1) & 63, c = (yi & 63) * N, d = ((yi + 1) & 63) * N;
      return (v[c + a] * (1 - fx) + v[c + b] * fx) * (1 - fy) + (v[d + a] * (1 - fx) + v[d + b] * fx) * fy;
    };
  }
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function paintGround(g, env, th) {
    const { W, H, PADX, PADY, rng } = env;
    const tw = W + PADX * 2, th2 = H + PADY * 2, step = 4;
    const small = makeCanvas(Math.ceil(tw / step), Math.ceil(th2 / step)), sg = small.getContext('2d');
    const img = sg.createImageData(small.width, small.height), d = img.data;
    const n1 = noiseGrid(rng), n2 = noiseGrid(rng);
    const cols = th.c.map(hex);
    for (let y = 0; y < small.height; y++) {
      for (let x = 0; x < small.width; x++) {
        let v = n1(x / 26, y / 26) * .62 + n2(x / 9, y / 9) * .28 + n2(x / 2.5 + 7, y / 2.5 + 3) * .1;
        v = Math.max(0, Math.min(1, (v - .5) * 1.9 + .5));
        const a = v < .5 ? cols[0] : cols[1], b = v < .5 ? cols[1] : cols[2], t = v < .5 ? v * 2 : (v - .5) * 2;
        const k = (y * small.width + x) * 4;
        d[k] = a[0] + (b[0] - a[0]) * t; d[k + 1] = a[1] + (b[1] - a[1]) * t; d[k + 2] = a[2] + (b[2] - a[2]) * t; d[k + 3] = 255;
      }
    }
    sg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(small, -PADX, -PADY, small.width * step, small.height * step);
  }

  const inBlocked = (env, x, y, m) => (env.map.blocked || []).some(([bx, by, bw, bh]) => x > bx - m && x < bx + bw + m && y > by - m && y < by + bh + m);

  /* ---------- detalhes miúdos do solo ---------- */
  function groundDetail(g, env, th) {
    const { W, H, PADX, PADY, rng, distToPath } = env;
    const rnd = () => [-PADX + rng() * (W + PADX * 2), -PADY + rng() * (H + PADY * 2)];
    const each = (n, m, fn) => { for (let i = 0; i < n; i++) { const [x, y] = rnd(); if (distToPath(x, y) > m && !inBlocked(env, x, y, 8)) fn(x, y); } };
    const dot = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    const pebbles = (n, col) => each(n, 34, (x, y) => { const r = 1 + rng() * 2.4; dot(x + 1, y + 1, r, r * .7, 'rgba(0,0,0,.28)'); dot(x, y, r, r * .7, shade(col, rng() * .3 - .1)); });
    const tufts = (n, a, b) => each(n, 36, (x, y) => { const c = rng() < .5 ? a : b, s = 3 + rng() * 4; line([x - 2.5, y, x - 3.5, y - s * .7], 1.3, c); line([x, y, x, y - s], 1.4, c); line([x + 2.5, y, x + 4, y - s * .75], 1.3, c); });
    const cracks = (n, col) => each(n, 34, (x, y) => { const p = [x, y]; let a = rng() * TAU; for (let i = 0; i < 4; i++) { a += rng() - .5; p.push(p[p.length - 2] + Math.cos(a) * 9, p[p.length - 1] + Math.sin(a) * 6); } line(p, 1, col); });
    const grid = (size, dark, light) => {
      for (let x = -PADX - (PADX % size); x < W + PADX; x += size) { g.fillStyle = dark; g.fillRect(x, -PADY, 1.6, H + PADY * 2); g.fillStyle = light; g.fillRect(x + 1.6, -PADY, 1, H + PADY * 2); }
      for (let y = -PADY - (PADY % size); y < H + PADY; y += size) { g.fillStyle = dark; g.fillRect(-PADX, y, W + PADX * 2, 1.6); g.fillStyle = light; g.fillRect(-PADX, y + 1.6, W + PADX * 2, 1); }
    };

    if (th.ground === 'grass') {
      tufts(1500, shade(th.c[2], .14), shade(th.c[0], -.12));
      pebbles(130, '#a7a99a');
      const flowers = env.id === 'clareira' ? ['#e879f9', '#7dd3fc'] : ['#fde047', '#f8fafc', '#f472b6'];
      each(env.id === 'forest' ? 60 : 110, 38, (x, y) => { const c = flowers[(rng() * flowers.length) | 0]; for (let i = 0; i < 3; i++) dot(x + rng() * 9 - 4, y + rng() * 6 - 3, 1.5, 1.3, c); });
    } else if (th.ground === 'sand') {
      each(420, 34, (x, y) => { const l = 8 + rng() * 20; g.strokeStyle = rng() < .5 ? 'rgba(255,230,190,.28)' : 'rgba(60,30,10,.2)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); });
      pebbles(420, th.c[0]); cracks(60, 'rgba(50,25,10,.35)');
    } else if (th.ground === 'mud') {
      pebbles(300, th.c[2]); tufts(330, shade(th.c[2], .18), shade(th.c[0], -.15));
      each(90, 40, (x, y) => { dot(x, y, 8 + rng() * 14, 4 + rng() * 6, 'rgba(20,14,6,.28)'); dot(x - 2, y - 1, 4 + rng() * 5, 1.4, 'rgba(255,255,230,.12)'); });
    } else if (th.ground === 'snow') {
      each(700, 34, (x, y) => dot(x, y, .8 + rng(), .8 + rng(), 'rgba(255,255,255,.95)'));
      each(150, 40, (x, y) => { dot(x + 2, y + 3, 10 + rng() * 14, 3 + rng() * 4, 'rgba(70,130,180,.18)'); dot(x, y, 9 + rng() * 12, 3 + rng() * 3, 'rgba(255,255,255,.6)'); });
      cracks(45, 'rgba(40,120,180,.4)');
    } else if (th.ground === 'rock') {
      cracks(170, 'rgba(0,0,0,.5)'); pebbles(360, th.c[2]);
      each(90, 40, (x, y) => { const p = [x, y, x + 8 + rng() * 14, y + rng() * 8 - 4, x + 18 + rng() * 16, y + rng() * 10 - 5]; line(p, 4, 'rgba(249,115,22,.28)'); line(p, 1.5, 'rgba(255,214,90,.85)'); });
    } else if (th.ground === 'slab') {
      grid(64, 'rgba(0,0,0,.22)', 'rgba(255,255,255,.08)');
      cracks(90, 'rgba(10,15,20,.4)'); pebbles(200, th.c[2]);
      each(70, 36, (x, y) => dot(x, y, 6 + rng() * 14, 3 + rng() * 8, 'rgba(10,12,16,.16)'));
      if (env.id === 'four') tufts(150, '#6f8f4a', '#4c6a35');
    } else if (th.ground === 'plate') {
      grid(80, 'rgba(0,0,0,.34)', 'rgba(255,255,255,.1)');
      for (let x = -PADX - (PADX % 80); x < W + PADX; x += 80) for (let y = -PADY - (PADY % 80); y < H + PADY; y += 80) for (const [a, b] of [[7, 7], [73, 7], [7, 73], [73, 73]]) { dot(x + a + 1, y + b + 1, 2, 2, 'rgba(0,0,0,.4)'); dot(x + a, y + b, 1.6, 1.6, 'rgba(255,255,255,.28)'); }
      each(55, 38, (x, y) => dot(x, y, 8 + rng() * 14, 5 + rng() * 8, 'rgba(12,10,10,.3)'));
      cracks(45, 'rgba(0,0,0,.35)');
    } else if (th.ground === 'tile') {
      grid(40, 'rgba(0,0,0,.3)', 'rgba(255,255,255,.09)');
      for (let x = -PADX - (PADX % 40); x < W + PADX; x += 40) for (let y = -PADY - (PADY % 40); y < H + PADY; y += 40) if (rng() < .16) { g.fillStyle = rng() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.16)'; g.fillRect(x + 2.6, y + 2.6, 37, 37); }
      cracks(40, 'rgba(0,0,0,.4)');
    }

    if (env.id === 'suburbio') {
      for (const [lx, ly, lw, lh] of [[28, 28, 125, 115], [340, 28, 155, 110], [535, 28, 135, 120], [28, 365, 155, 225], [655, 355, 155, 235]]) {
        g.fillStyle = 'rgba(130,200,90,.2)'; g.fillRect(lx, ly, lw, lh);
        for (let x = lx; x <= lx + lw; x += 9) for (const y of [ly, ly + lh]) if (distToPath(x, y) > 34) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 1, y - 4, 4, 8); g.fillStyle = '#f1f5f9'; g.fillRect(x - 1, y - 7, 3.4, 9); }
      }
    }
    if (env.id === 'clareira' || env.id === 'labirinto') {
      for (const [x, y] of [[210, 165], [455, 165], [285, 475], [615, 475]]) if (distToPath(x, y) > 44) {
        g.strokeStyle = 'rgba(232,121,249,.45)'; g.lineWidth = 2;
        for (const r of [24, 16]) { g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; dot(x + Math.cos(a) * 20, y + Math.sin(a) * 14, 1.8, 1.8, '#f0abfc'); }
      }
    }
    if (env.id === 'aneis' || env.id === 'espiral') {
      g.strokeStyle = env.id === 'aneis' ? 'rgba(245,158,11,.3)' : 'rgba(250,204,21,.22)'; g.lineWidth = 3;
      for (let a = 0; a < TAU - .01; a += Math.PI / 6) { g.beginPath(); g.moveTo(450 + Math.cos(a) * 55, 320 + Math.sin(a) * 55); g.lineTo(450 + Math.cos(a) * 340, 320 + Math.sin(a) * 340); g.stroke(); }
    }
    if (env.id === 'pantano') {
      each(34, 46, (x, y) => { const rx = 14 + rng() * 20, ry = rx * .55; dot(x, y, rx + 3, ry + 3, '#22300d'); const gr = g.createRadialGradient(x - rx * .3, y - ry * .3, 1, x, y, rx); gr.addColorStop(0, '#b9f24a'); gr.addColorStop(1, '#4f7a12'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); dot(x + rx * .3, y, 2.2, 1.8, 'rgba(240,255,200,.8)'); });
    }
    if (env.id === 'metro') {
      for (let i = 0; i < 10; i++) { const x = 36 + i * 94; for (const y of [10, H - 18]) { g.fillStyle = '#0f172a'; g.fillRect(x, y, 46, 7); g.fillStyle = '#7dd3fc'; g.fillRect(x + 2, y + 2, 42, 3); } }
    }
  }

  /* ---------- zonas bloqueadas (água, lava, gelo...) ---------- */
  const LIQUID = {
    cratera: ['#fff0a0', '#ff7a1a', '#b81d12', '#3a0d08'], artico: ['#eafaff', '#8fd8f7', '#2f86bd', '#cfe6f4'],
    laboratorio: ['#c6ffe4', '#23c48a', '#075e47', '#8fa6b5'], pantano: ['#d5f57a', '#72a81f', '#2f4a0a', '#4a3a1e'],
    aneis: ['#eaf8ff', '#4cc4f5', '#1b4f9c', '#6b7280'], clareira: ['#9ff0ff', '#1f93c9', '#1f2a6b', '#8b857f']
  };
  function blob(g, x, y, w, h, grow, rng) {
    const r = 26, pts = [];
    const add = (cx, cy, a0) => { for (let i = 0; i <= 4; i++) { const a = a0 + i / 4 * Math.PI / 2; pts.push([cx + Math.cos(a) * (r + grow), cy + Math.sin(a) * (r + grow)]); } };
    add(x + w - r, y + r, -Math.PI / 2); add(x + w - r, y + h - r, 0); add(x + r, y + h - r, Math.PI / 2); add(x + r, y + r, Math.PI);
    g.beginPath();
    pts.forEach((p, i) => { const j = rng ? (rng() - .5) * 5 : 0; if (i) g.lineTo(p[0] + j, p[1] + j); else g.moveTo(p[0] + j, p[1] + j); });
    g.closePath();
  }
  function blockedZones(g, env, th) {
    const { rng } = env;
    for (const [bx, by, bw, bh] of (env.map.blocked || [])) {
      const [hi, mid, deep, rim] = LIQUID[env.id] || ['#8fdcff', '#1d7fc0', '#0a3d66', '#9a9488'];
      const cx = bx + bw / 2, cy = by + bh / 2;
      g.fillStyle = 'rgba(0,0,0,.3)'; blob(g, bx + 5, by + 7, bw, bh, 9); g.fill();
      g.fillStyle = shade(rim, -.4); blob(g, bx, by + 3, bw, bh, 9); g.fill();
      g.fillStyle = rim; blob(g, bx, by, bw, bh, 9); g.fill();
      g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke();
      // pedras na margem
      const peri = 2 * (bw + bh);
      for (let d = 0; d < peri; d += 15) {
        const x = d < bw ? bx + d : d < bw + bh ? bx + bw + 4 : d < bw * 2 + bh ? bx + bw - (d - bw - bh) : bx - 4;
        const y = d < bw ? by - 4 : d < bw + bh ? by + d - bw : d < bw * 2 + bh ? by + bh + 4 : by + bh - (d - bw * 2 - bh);
        const r = 3.5 + rng() * 3;
        g.fillStyle = shade(rim, -.25); g.beginPath(); g.ellipse(x + 1, y + 2, r, r * .75, 0, 0, TAU); g.fill();
        g.fillStyle = shade(rim, rng() * .35); g.beginPath(); g.ellipse(x, y, r, r * .75, 0, 0, TAU); g.fill();
      }
      // parede interna (profundidade) e superfície
      g.save();
      blob(g, bx, by, bw, bh, 0); g.fillStyle = shade(rim, -.55); g.fill(); g.clip();
      const gr = g.createRadialGradient(cx - bw * .15, cy - bh * .2, 8, cx, cy, Math.max(bw, bh) * .75);
      gr.addColorStop(0, hi); gr.addColorStop(.42, mid); gr.addColorStop(1, deep);
      g.fillStyle = gr; blob(g, bx, by + 17, bw, bh, 0); g.fill();
      // paredão da margem de cima, em fiadas, e a sombra dele sobre o líquido
      for (let yy = by + 5; yy < by + 16; yy += 5.5) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(bx - 30, yy, bw + 60, 1.4); for (let xx = bx + ((yy | 0) % 2) * 9; xx < bx + bw; xx += 19) g.fillRect(xx, yy - 4, 1.3, 4); }
      const sh = g.createLinearGradient(0, by + 16, 0, by + 40);
      sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh; g.fillRect(bx - 30, by + 16, bw + 60, 24);
      for (let i = 0; i < bw * bh / 900; i++) {
        const x = bx + rng() * bw, y = by + 10 + rng() * (bh - 10), l = 5 + rng() * 14;
        g.strokeStyle = 'rgba(255,255,255,' + (.14 + rng() * .3).toFixed(2) + ')'; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.6; blob(g, bx, by + 6, bw - 2, bh - 8, -3); g.stroke();
    }
  }

  /* ---------- estrada ---------- */
  function noisePattern(g, rng) {
    const c = makeCanvas(128, 128), p = c.getContext('2d');
    for (let i = 0; i < 1100; i++) {
      p.fillStyle = rng() < .5 ? 'rgba(255,255,255,' + (rng() * .13).toFixed(2) + ')' : 'rgba(0,0,0,' + (rng() * .2).toFixed(2) + ')';
      const s = rng() < .12 ? 3 : 1.6;
      p.fillRect(rng() * 126, rng() * 126, s, s);
    }
    return g.createPattern(c, 'repeat');
  }
  function road(g, env, th) {
    const { PADX, PATH_PTS, PATH_LEN, pathPos, rng } = env;
    const [edge, curb, bed, lane] = th.road;
    g.lineJoin = 'round'; g.lineCap = 'round';
    const stroke = (col, w, dash, dy) => {
      g.save(); if (dy) g.translate(dy * .5, dy);
      g.beginPath();
      for (const pts of env.PIECES || [PATH_PTS]) {
        if (pts[0][0] < 0) { g.moveTo(-PADX - 20, pts[0][1]); g.lineTo(pts[0][0], pts[0][1]); } else g.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts) g.lineTo(p[0], p[1]);
      }
      g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); g.restore();
    };
    // pista elevada como um viaduto: sombra longa e paredão visível embaixo de cada trecho
    const LIFT = 9;
    stroke('rgba(0,0,0,.10)', 80, null, LIFT + 12);
    stroke('rgba(0,0,0,.14)', 70, null, LIFT + 9);
    stroke('rgba(0,0,0,.22)', 63, null, LIFT + 5);
    stroke(shade(edge, -.35), 63, null, LIFT + 1.5);
    for (let k = LIFT; k >= 1; k -= 1) stroke(shade(curb, -.62 + (LIFT - k) * .035), 60, null, k);
    // juntas das pedras do paredão
    for (let d = 10; d < PATH_LEN; d += 17) {
      const q = {}; pathPos(d, q);
      for (const s of [-1, 1]) {
        const nx = -q.dy * s, ny = q.dx * s;
        if (ny < .35) continue;
        const x = q.x + nx * 30, y = q.y + ny * 30;
        if (env.distToPath(x, y + LIFT) < 29) continue;
        g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(x - .8, y + 1, 1.6, LIFT);
        g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + .8, y + 1, 1, LIFT);
      }
    }
    stroke(edge, 62);
    stroke(shade(curb, -.35), 57, null, 2.5);
    stroke(curb, 56);
    stroke('rgba(255,255,255,.28)', 54, null, -1);
    stroke(shade(bed, -.3), 48);
    stroke(bed, 45, null, 1.2);
    stroke(lane, 30);
    stroke(noisePattern(g, rng), 46);

    const tmp = {};
    const along = (every, start, fn) => { for (let d = start; d < PATH_LEN; d += every) { pathPos(d, tmp); g.save(); g.translate(tmp.x, tmp.y); g.rotate(Math.atan2(tmp.dy, tmp.dx)); fn(); g.restore(); } };
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const tracks = col => { stroke(col, 27); stroke(lane, 19); stroke(noisePattern(g, rng), 19); };
    const style = th.style;
    if (style === 'rails') {
      along(13, 10, () => { r(-3, -19, 7, 38, 'rgba(0,0,0,.4)'); r(-4, -20, 6, 38, '#5a4632'); r(-4, -20, 2, 38, '#7a6247'); });
      stroke('#20262f', 24); stroke(lane, 17); stroke(noisePattern(g, rng), 17);
      stroke('rgba(226,232,240,.5)', 25); stroke(lane, 20.5);
      along(13, 10, () => { r(-4, -8, 6, 16, '#4c3b2a'); });
      if (env.id === 'metro') stroke('rgba(56,189,248,.6)', 2.4, [10, 14]);
    } else if (style === 'boardwalk') {
      along(11, 8, () => { r(-4, -23, 10, 46, 'rgba(0,0,0,.35)'); const t = rng(); r(-5, -24, 9, 46, shade('#8a643c', t * .24 - .14)); r(-5, -24, 2, 46, 'rgba(255,230,190,.25)'); r(-2, -20, 2.4, 2.4, '#3b2614'); r(-2, 17, 2.4, 2.4, '#3b2614'); });
    } else if (style === 'trench') {
      tracks('rgba(30,22,14,.45)');
      along(12, 14, () => { for (const y of [-28, 22]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(1, y + 5, 7, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = '#b79c70'; g.beginPath(); g.ellipse(0, y + 3, 7, 4.4, 0, 0, TAU); g.fill(); g.strokeStyle = '#5e4c32'; g.lineWidth = 1; g.stroke(); } });
    } else if (style === 'cobble') {
      for (let d = 6; d < PATH_LEN; d += 9) { pathPos(d, tmp); for (const o of [-15, -5, 5, 15]) { const j = o + rng() * 4 - 2, x = tmp.x - tmp.dy * j, y = tmp.y + tmp.dx * j; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 1, y + 1.4, 4.8, 3.8, 0, 0, TAU); g.fill(); g.fillStyle = shade('#8b848c', rng() * .34 - .17); g.beginPath(); g.ellipse(x, y, 4.6, 3.6, 0, 0, TAU); g.fill(); } }
      stroke('rgba(192,132,252,.55)', 2, [6, 14]);
    } else if (style === 'circuit') {
      stroke('rgba(43,227,161,.55)', 28, [18, 10]); stroke(bed, 23); stroke('rgba(56,189,248,.35)', 7); stroke('#8fe3ff', 2);
      along(80, 40, () => { r(-4, -4, 8, 8, '#0b1b2a'); r(-2, -2, 4, 4, '#2be3a1'); });
    } else if (style === 'lava') {
      stroke('rgba(249,115,22,.75)', 45, [3, 22]); stroke(bed, 36); stroke(noisePattern(g, rng), 36);
      stroke('rgba(249,115,22,.45)', 6, [14, 20]); stroke('#ffd75a', 2, [10, 24]);
    } else if (style === 'crypt') {
      along(22, 12, () => { r(-10, -20, 1.6, 40, 'rgba(0,0,0,.4)'); r(-8.4, -20, 1, 40, 'rgba(255,255,255,.12)'); });
      stroke('rgba(232,121,249,.65)', 2.4, [4, 16]);
    } else if (style === 'arctic') {
      tracks('rgba(20,30,50,.35)');
      stroke('rgba(235,248,255,.55)', 3, [16, 18]);
      along(60, 30, () => { for (const y of [-30, 26]) { r(-1, y + 2, 7, 6, 'rgba(0,40,80,.3)'); r(-3, y - 5, 6, 10, '#f97316'); r(-3, y - 5, 6, 3, '#ffd0a0'); } });
    } else if (style === 'hazard') {
      tracks('rgba(0,0,0,.25)');
      stroke(th.mark, 5, [12, 10]); stroke(lane, 1.4);
    } else if (style === 'forge') {
      tracks('rgba(0,0,0,.28)');
      stroke('rgba(245,158,11,.4)', 8, [10, 12]); stroke('#ffd36b', 2.4, [10, 12]);
    } else if (style === 'dirt') {
      tracks('rgba(70,45,22,.4)');
      for (let i = 0; i < PATH_LEN / 7; i++) { pathPos(rng() * PATH_LEN, tmp); const o = rng() * 38 - 19; g.fillStyle = shade('#a57c4e', rng() * .5 - .2); g.beginPath(); g.ellipse(tmp.x - tmp.dy * o, tmp.y + tmp.dx * o, 1.6 + rng() * 1.6, 1.3, 0, 0, TAU); g.fill(); }
    } else {
      tracks('rgba(0,0,0,.2)');
      if (style === 'highway') { stroke(th.mark, 6); stroke(lane, 2.4); }
      else stroke(style === 'suburb' || style === 'dock' ? 'rgba(248,250,252,.8)' : th.mark, 2.8, [13, 12]);
      if (style === 'viaduct') {
        g.save(); g.translate(368, 295); g.rotate(-.62);
        r(-42, -28, 88, 68, 'rgba(0,0,0,.4)'); r(-42, 24, 84, 9, '#7d8a9a');
        r(-42, -33, 84, 58, '#dbe2ea'); r(-42, -24, 84, 40, '#465365'); r(-42, -5, 84, 2.6, '#7dd3fc');
        for (let x = -38; x < 40; x += 13) { r(x, -32, 4, 6, '#8996a8'); r(x, 18, 4, 6, '#8996a8'); }
        g.restore();
      }
    }

    // setas do sentido da horda
    along(150, 90, () => { g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.moveTo(-4, -6); g.lineTo(5, 1); g.lineTo(-4, 8); g.stroke(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(-5, -7); g.lineTo(4, 0); g.lineTo(-5, 7); g.stroke(); });
  }

  /* ---------- acabamento nobre: meio-fio lavrado, luminárias e medalhões ---------- */
  function glowAt(g, x, y, r, col) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function roadTrim(g, env, th) {
    const { PATH_LEN, pathPos, distToPath } = env, curb = th.road[1], tmp = {};
    // blocos alternados no meio-fio, dos dois lados
    for (let d = 8, i = 0; d < PATH_LEN - 4; d += 13, i++) {
      pathPos(d, tmp);
      for (const s of [-1, 1]) {
        const x = tmp.x - tmp.dy * 27 * s, y = tmp.y + tmp.dx * 27 * s;
        if (distToPath(x, y) < 24.5) continue;   // não invade outro trecho da pista
        g.save(); g.translate(x, y); g.rotate(Math.atan2(tmp.dy, tmp.dx));
        g.fillStyle = shade(curb, i % 2 ? .22 : -.22); g.fillRect(-5.6, -3, 11.2, 6);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-5.6, -3, 11.2, 1.4);
        g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = .8; g.strokeRect(-5.6, -3, 11.2, 6); g.restore();
      }
    }
    // luminárias na cor do mapa
    for (let d = 60, i = 0; d < PATH_LEN - 90; d += 118, i++) {
      pathPos(d, tmp);
      const s = i % 2 ? 1 : -1, x = tmp.x - tmp.dy * 37 * s, y = tmp.y + tmp.dx * 37 * s;
      if (distToPath(x, y) < 33 || inBlocked(env, x, y, 16) || x > 795) continue;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 4, y + 3, 7, 3.6, 0, 0, TAU); g.fill();
      glowAt(g, x, y - 11, 24, th.mark);
      g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(x, y + 1, 5, 3, 0, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#2b3142'; g.fillRect(x - 1.6, y - 10, 3.2, 11); g.fillStyle = '#e8c66a'; g.fillRect(x - 3.4, y - 11, 6.8, 2);
      g.fillStyle = th.mark; g.beginPath(); g.arc(x, y - 14, 3.6, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1, y - 15, 1.3, 0, TAU); g.fill();
    }
  }
  /* platôs de terreno: topo claro, paredão em camadas e sombra, longe da pista */
  function terraces(g, env, th) {
    const { W, H, PADX, PADY, rng, distToPath } = env, done = [];
    const liquid = env.map.blocked || [];
    const O = window.QZ_OBSTACLES, obs = O ? O.build(env.id) : [];
    const fits = (x, y, rx, ry) => {
      if (distToPath(x, y) < 44) return false;
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; if (distToPath(px, py) < 41 || distToPath(px, py + 22) < 36 || distToPath((px + x) / 2, (py + y) / 2) < 41) return false; }
      if (liquid.some(([bx, by, bw, bh]) => x + rx > bx - 20 && x - rx < bx + bw + 20 && y + ry > by - 20 && y - ry < by + bh + 34)) return false;
      if (obs.some(o => O.distance(o, x, y) < Math.max(rx, ry) * .8 + 8)) return false;
      if (x + rx > 760 && x - rx < W + 20 && y + ry > 150 && y - ry < 390) return false;
      return !done.some(d => Math.hypot(d.x - x, d.y - y) < d.rx + rx + 16);
    };
    for (let i = 0; i < 2600 && done.length < 16; i++) {
      const rx = 28 + rng() * (i < 900 ? 76 : 30), ry = rx * (.48 + rng() * .2);
      const x = -PADX + rng() * (W + PADX * 2), y = -PADY + rng() * (H + PADY * 2);
      if (fits(x, y, rx, ry)) done.push({ x, y, rx, ry });
    }
    done.sort((a, b) => a.y - b.y);
    const wall = env.id === 'artico' ? '#6d9cbd' : shade(th.c[1], -.34), top = shade(th.c[2], env.id === 'artico' ? .35 : .1), lip = shade(th.c[2], .45);
    for (const d of done) {
      const pts = [], n = 16;
      for (let k = 0; k < n; k++) { const a = k / n * TAU, q = .82 + rng() * .3; pts.push([d.x + Math.cos(a) * d.rx * q, d.y + Math.sin(a) * d.ry * q]); }
      const path = (dx, dy) => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.closePath(); };
      const high = 11 + Math.min(9, d.rx * .1);
      for (let k = 5; k >= 1; k--) { path(k * 3.4, high * .5 + k * 2.4); g.fillStyle = 'rgba(0,0,0,.07)'; g.fill(); }
      g.lineJoin = 'round';
      for (let k = high; k >= 1; k--) { path(0, k); g.fillStyle = shade(wall, -k / high * .34 + (k % 5 === 0 ? .14 : 0)); g.fill(); }
      // estrias verticais na rocha
      for (const p of pts) if (p[1] > d.y) { g.strokeStyle = 'rgba(0,0,0,.34)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p[0], p[1] + 2); g.lineTo(p[0] + rng() * 3 - 1.5, p[1] + high - 1); g.stroke(); }
      path(0, 0); g.fillStyle = top; g.fill();
      g.save(); g.clip();
      const light = g.createLinearGradient(d.x - d.rx, d.y - d.ry, d.x + d.rx, d.y + d.ry);
      light.addColorStop(0, 'rgba(255,245,215,.22)'); light.addColorStop(.5, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(0,0,20,.18)');
      g.fillStyle = light; g.fillRect(d.x - d.rx * 1.3, d.y - d.ry * 1.3, d.rx * 2.6, d.ry * 2.6);
      for (let k = 0; k < d.rx * d.ry / 70; k++) { const x = d.x + (rng() - .5) * d.rx * 2, y = d.y + (rng() - .5) * d.ry * 2; g.fillStyle = rng() < .5 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.14)'; g.fillRect(x, y, 1.5 + rng() * 2.5, 1.2); }
      if (th.ground === 'grass' || th.ground === 'mud') for (let k = 0; k < d.rx / 3; k++) { const x = d.x + (rng() - .5) * d.rx * 1.6, y = d.y + (rng() - .5) * d.ry * 1.5; g.strokeStyle = shade(th.c[2], rng() * .35); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 2.5, y - 3); g.lineTo(x, y); g.lineTo(x + 2.5, y - 4); g.stroke(); }
      g.restore();
      path(0, 0); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2.4; g.stroke();
      path(0, -1); g.strokeStyle = lip; g.globalAlpha = .7; g.lineWidth = 1.4; g.stroke(); g.globalAlpha = 1;
    }
  }
  function medallions(g, env, th) {
    const { W, H, rng, distToPath } = env, done = [];
    for (let i = 0; i < 500 && done.length < 6; i++) {
      const x = 70 + rng() * (W - 220), y = 70 + rng() * (H - 140), r = 30 + rng() * 14;
      if (distToPath(x, y) < r + 36 || inBlocked(env, x, y, r + 16) || done.some(q => Math.hypot(q[0] - x, q[1] - y) < 190)) continue;
      done.push([x, y]);
      g.save(); g.translate(x, y); g.scale(1, .74);
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(0, 0, r + 5, 0, TAU); g.fill();
      g.fillStyle = shade(th.c[1], .08); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      for (const [rr, col, w] of [[r, shade(th.c[2], .3), 3], [r - 6, th.mark, 1.2], [r * .45, shade(th.c[2], .3), 2]]) { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = .75; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); }
      g.fillStyle = th.mark; g.globalAlpha = .32;
      g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, q = k % 2 ? r * .22 : r * (k % 4 ? .52 : .76); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill();
      g.globalAlpha = .8; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.fillStyle = shade(th.c[2], .4); g.beginPath(); g.arc(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3), 1.6, 0, TAU); g.fill(); }
      g.restore();
    }
  }
  /* margem trabalhada dos lagos: lajes, pilares com lume nos cantos e enfeites na água */
  function waterOrnaments(g, env, th) {
    const { rng } = env, gold = '#e8c66a';
    for (const [bx, by, bw, bh] of (env.map.blocked || [])) {
      const rim = (LIQUID[env.id] || [0, 0, 0, '#9a9488'])[3], cx = bx + bw / 2, cy = by + bh / 2;
      for (const [grow, col, w] of [[14, 'rgba(0,0,0,.35)', 5], [12, shade(rim, .25), 3], [6, gold, 1.6]]) { g.strokeStyle = col; g.lineWidth = w; blob(g, bx, by, bw, bh, grow); g.stroke(); }
      // lajes lavradas
      const tile = (x, y, vert) => { g.fillStyle = shade(rim, rng() * .24 - .04); g.fillRect(x - (vert ? 5 : 8), y - (vert ? 8 : 5), vert ? 10 : 16, vert ? 16 : 10); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(x - (vert ? 5 : 8), y - (vert ? 8 : 5), vert ? 10 : 16, vert ? 16 : 10); g.fillStyle = th.mark; g.fillRect(x - 1.5, y - 1.5, 3, 3); };
      for (let x = bx + 28; x < bx + bw - 22; x += 20) { tile(x, by - 4, false); tile(x, by + bh + 4, false); }
      for (let y = by + 28; y < by + bh - 22; y += 20) { tile(bx - 4, y, true); tile(bx + bw + 4, y, true); }
      // reflexo central e círculos na água
      glowAt(g, cx, cy, Math.min(bw, bh) * .45, th.mark);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2;
      for (const r of [34, 52, 70]) if (r < Math.min(bw, bh) / 2 - 8) { g.beginPath(); g.ellipse(cx, cy, r, r * .72, 0, 0, TAU); g.stroke(); }
      // vitórias-régias / placas flutuantes
      if (env.id !== 'cratera' && env.id !== 'aneis') for (let i = 0; i < 9; i++) {
        const x = bx + 18 + rng() * (bw - 36), y = by + 22 + rng() * (bh - 36), r = 4 + rng() * 4;
        if (Math.hypot(x - cx, y - cy) < 46) continue;
        g.fillStyle = env.id === 'artico' ? '#f4fbff' : env.id === 'laboratorio' ? '#b6ffe0' : '#3f8f52';
        g.beginPath(); g.ellipse(x, y, r * 1.3, r * .8, 0, .4, TAU - .2); g.lineTo(x, y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
        if (i % 3 === 0) { g.fillStyle = '#ffd6f6'; g.beginPath(); g.arc(x, y - 2, 2.4, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 2.6, 1, 0, TAU); g.fill(); }
      }
      // pilares nos quatro cantos
      for (const [x, y] of [[bx - 2, by - 2], [bx + bw + 2, by - 2], [bx - 2, by + bh + 2], [bx + bw + 2, by + bh + 2]]) {
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 5, y + 5, 13, 7, 0, 0, TAU); g.fill();
        g.fillStyle = shade(rim, -.15); g.fillRect(x - 8, y - 12, 16, 17); g.fillStyle = shade(rim, .15); g.fillRect(x - 8, y - 12, 7, 17);
        g.strokeStyle = OUT; g.lineWidth = 1.2; g.strokeRect(x - 8, y - 12, 16, 17);
        g.fillStyle = gold; g.fillRect(x - 10, y - 15, 20, 4); g.strokeRect(x - 10, y - 15, 20, 4); g.fillRect(x - 8, y + 2, 16, 2);
        glowAt(g, x, y - 22, 22, th.mark);
        g.fillStyle = th.mark; g.beginPath(); g.moveTo(x, y - 31); g.lineTo(x + 5, y - 21); g.lineTo(x, y - 16); g.lineTo(x - 5, y - 21); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x - 3.6, y - 22); g.lineTo(x, y - 20); g.closePath(); g.fill();
      }
    }
  }

  /* ---------- objetos 3D do cenário ---------- */
  function props(g, rng) {
    const fill = c => { g.fillStyle = c; g.fill(); };
    const line = (w, c) => { g.lineWidth = w || 1.2; g.strokeStyle = c || OUT; g.stroke(); };
    const path = pts => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
    const poly = (pts, c, ol) => { path(pts); fill(c); if (ol !== false) line(1.1); };
    const oval = (x, y, rx, ry, c, ol) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (c) fill(c); if (ol) line(1.2); };
    const shadow = (x, y, rx, ry) => { oval(x + rx * .45, y + ry * .3, rx * 1.12, ry, 'rgba(6,10,18,.3)'); };
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // bloco: (x,y) = canto do chão, w x d de base, h de altura
    const block = (x, y, w, d, h, col, roof) => {
      path([x, y + d, x + w, y + d, x + w + h * .55, y + d - h * .1, x + w + h * .55, y - h * .1 + 4, x + w, y]); fill('rgba(6,10,18,.3)');
      poly([x, y + d - h, x + w, y + d - h, x + w, y + d, x, y + d], shade(col, -.3));
      // perspectiva oblíqua: face lateral sombreada e topo inclinado dão o volume
      const s = Math.max(3, Math.min(11, h * .34, w * .24));
      poly([x + w, y + d - h, x + w + s, y - h, x + w + s, y, x + w, y + d], shade(col, -.52));
      poly([x + s, y - h, x + w + s, y - h, x + w, y + d - h, x, y + d - h], roof || shade(col, .12));
      g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + s + 1.5, y - h + 1.6); g.lineTo(x + w + s - 1.5, y - h + 1.6); g.stroke();
    };
    const cylinder = (x, y, r, h, col, top) => {
      shadow(x, y, r * 1.1, r * .7);
      g.beginPath(); g.ellipse(x, y, r, r * .6, 0, 0, Math.PI); g.lineTo(x - r, y - h); g.ellipse(x, y - h, r, r * .6, 0, Math.PI, TAU); g.closePath();
      const gr = g.createLinearGradient(x - r, 0, x + r, 0); gr.addColorStop(0, shade(col, .18)); gr.addColorStop(.4, col); gr.addColorStop(1, shade(col, -.45));
      fill(gr); line(1.2);
      oval(x, y - h, r, r * .6, top || shade(col, .2), true);
    };
    const leafBall = (x, y, r, c) => { const gr = g.createRadialGradient(x - r * .4, y - r * .45, 1, x, y, r * 1.05); gr.addColorStop(0, shade(c, .34)); gr.addColorStop(.55, c); gr.addColorStop(1, shade(c, -.38)); oval(x, y, r, r * .9, gr, false); };

    const P = {
      tree(x, y, col) {
        const r = 15 + rng() * 7, c = col || ['#3c7d2c', '#2f6d33', '#4a8a2e', '#5a8f2a'][(rng() * 4) | 0];
        // sombra longa e macia no chão
        for (let i = 3; i > 0; i--) oval(x + r * .75, y + 3, r * (1 + i * .16), r * (.52 + i * .08), 'rgba(4,14,8,.11)');
        poly([x - 3.6, y + 3, x - 2.2, y - 11, x + 2.2, y - 11, x + 3.6, y + 3], '#5b3d24', false);
        rect(x - 2, y - 11, 1.6, 13, 'rgba(255,220,170,.28)');
        const cy = y - 17;
        oval(x, cy + r * .2, r * 1.05, r * .86, shade(c, -.55));
        // três coroas de tufos, da mais escura (embaixo) à mais clara (topo)
        for (const [ring, lift, tone, n] of [[.8, r * .26, -.26, 11], [.56, -r * .08, -.04, 8], [.3, -r * .4, .16, 6]]) {
          const off = rng() * TAU;
          for (let i = 0; i < n; i++) {
            const a = off + i / n * TAU, lx = x + Math.cos(a) * r * ring - (tone > 0 ? r * .1 : 0), ly = cy + lift + Math.sin(a) * r * ring * .74;
            leafBall(lx, ly, r * (.34 + rng() * .1), shade(c, tone + rng() * .08 - .04));
          }
        }
        leafBall(x - r * .16, cy - r * .5, r * .38, shade(c, .2));
        for (let i = 0; i < 26; i++) {
          const a = rng() * TAU, d = Math.sqrt(rng()) * r * .82;
          oval(x + Math.cos(a) * d - r * .1, cy - r * .12 + Math.sin(a) * d * .74, 1.5, .9, rng() < .6 ? 'rgba(230,255,160,.34)' : 'rgba(6,30,10,.3)');
        }
      },
      pine(x, y) {
        for (let i = 3; i > 0; i--) oval(x + 10, y + 3, 14 + i * 3, 6 + i, 'rgba(4,14,18,.1)');
        rect(x - 2.5, y - 6, 5, 9, '#4a2c14');
        for (let l = 0; l < 5; l++) {
          const w = 17 - l * 3, py = y - 2 - l * 7, pts = [x, py - 14];
          for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(x + w - k * w * 2, py + Math.sin(k * Math.PI) * 4 + (i % 2 ? 3.4 : -.6)); }
          poly(pts, shade('#24543f', l * .05), false);
          path([x, py - 14, x + w, py - .6, x + 1, py + 3]); fill('rgba(0,14,16,.26)');
          poly([x - w * .5, py - 6, x, py - 14, x + w * .34, py - 8, x + w * .05, py - 8.6, x - w * .2, py - 5.6], 'rgba(240,250,255,.82)', false);
        }
      },
      rock(x, y, col) {
        const c = col || '#8a8f8b';
        shadow(x, y + 3, 12, 6);
        poly([x - 11, y + 3, x - 8, y - 6, x - 1, y - 10, x + 8, y - 7, x + 11, y + 2, x + 4, y + 6, x - 5, y + 6], c);
        poly([x - 8, y - 6, x - 1, y - 10, x + 8, y - 7, x + 2, y - 3, x - 5, y - 2], shade(c, .24), false);
        poly([x + 2, y - 3, x + 8, y - 7, x + 11, y + 2, x + 4, y + 6], shade(c, -.28), false);
        oval(x - 13, y + 5, 3.4, 2.4, shade(c, -.1), true);
      },
      car(x, y) {
        const c = ['#c2402f', '#2f74b5', '#6f8a3a', '#d39a22', '#8d949e'][(rng() * 5) | 0];
        g.save(); g.translate(x, y); g.rotate((rng() - .5) * .9);
        for (const [wx, wy] of [[-13, -7], [8, -7], [-13, 6], [8, 6]]) { rect(wx, wy - 1, 8, 5, '#15181d'); }
        block(-18, -7, 36, 14, 7, c);
        poly([-9, -13, 7, -13, 9, -1, -11, -1], '#1d2b3c');
        poly([-7, -16, 5, -16, 7, -5, -9, -5], shade(c, .08));
        rect(-6, -15, 5, 2, 'rgba(255,255,255,.35)');
        rect(15, -3, 3, 3, '#ffe98a'); rect(-18, -3, 3, 3, '#ff6b5e');
        g.restore();
      },
      barrel(x, y) {
        const c = rng() < .5 ? '#b83a2c' : '#3f7f6a';
        cylinder(x, y + 3, 6.4, 13, c);
        for (const dy of [-1, -7]) { g.beginPath(); g.ellipse(x, y + dy, 6.6, 3.9, 0, 0, Math.PI); line(2, '#f2c14e'); }
      },
      pipe(x, y) {
        rect(x - 17, y + 3, 40, 5, 'rgba(6,10,18,.28)');
        const gr = g.createLinearGradient(0, y - 8, 0, y + 3); gr.addColorStop(0, '#d5dde7'); gr.addColorStop(.45, '#8794a5'); gr.addColorStop(1, '#3f4a58');
        rect(x - 19, y - 8, 38, 11, gr); g.beginPath(); g.rect(x - 19, y - 8, 38, 11); line(1.2);
        for (const dx of [-13, 8]) { rect(x + dx, y - 10, 5, 15, '#566273'); g.beginPath(); g.rect(x + dx, y - 10, 5, 15); line(1); }
      },
      vent(x, y) {
        block(x - 14, y - 8, 28, 18, 8, '#66758a');
        for (let i = 0; i < 4; i++) rect(x - 10, y - 13 + i * 4, 20, 2, '#1c2532');
        oval(x + 10, y - 13, 1.8, 1.8, '#4cc4f5');
      },
      crate(x, y) {
        block(x - 8, y - 7, 16, 14, 11, '#b07a3d', '#cf9a58');
        g.beginPath(); g.moveTo(x - 6.5, y - 16.5); g.lineTo(x + 6.5, y - 6); g.moveTo(x + 6.5, y - 16.5); g.lineTo(x - 6.5, y - 6); line(1.6, '#7a4f24');
        g.beginPath(); g.rect(x - 6.5, y - 16.5, 13, 11); line(1.6, '#7a4f24');
      },
      hazard(x, y) {
        block(x - 14, y - 4, 28, 9, 10, '#2e3540', '#48525f');
        for (let i = 0; i < 4; i++) poly([x - 13 + i * 7, y + 4, x - 9 + i * 7, y - 4, x - 5.5 + i * 7, y - 4, x - 9.5 + i * 7, y + 4], '#f2b632', false);
        oval(x - 8, y - 12, 2.6, 2.6, '#ff5a45', true); oval(x + 8, y - 12, 2.6, 2.6, '#ff5a45', true);
      },
      container(x, y) {
        const c = ['#c8392c', '#2a68c4', '#23914f', '#d5831c'][(rng() * 4) | 0];
        block(x - 20, y - 8, 40, 16, 14, c);
        for (let cx = x - 16; cx < x + 18; cx += 5) rect(cx, y - 5, 2, 12, 'rgba(0,0,0,.26)');
        for (let cx = x - 16; cx < x + 18; cx += 5) rect(cx, y - 20, 1.6, 12, 'rgba(255,255,255,.14)');
      },
      tankTrap(x, y) {
        shadow(x, y + 4, 11, 5);
        g.lineCap = 'round';
        const beam = (a, b, c, d) => { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + c, y + d); line(6.8); g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + c, y + d); line(4.4, '#7a5a48'); g.beginPath(); g.moveTo(x + a, y + b - 1); g.lineTo(x + c, y + d - 1); line(1.2, '#c5ced9'); };
        beam(-11, 6, 9, -11); beam(11, 6, -9, -11); oval(x, y - 3, 3.4, 3.4, '#4a3a30', true);
      },
      cactus(x, y) {
        shadow(x, y + 2, 10, 5);
        g.lineCap = 'round'; g.lineJoin = 'round';
        const arm = (pts, w) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); line(w + 2.4); line(w, '#3f9a4a'); g.save(); g.translate(-1.2, 0); line(w * .3, '#7fd17a'); g.restore(); };
        arm([x, y, x, y - 22], 8); arm([x, y - 9, x - 9, y - 9, x - 9, y - 17], 5); arm([x, y - 13, x + 9, y - 13, x + 9, y - 21], 5);
        oval(x, y - 26, 2.6, 2.4, '#ff7aa8', true);
      },
      mesa(x, y) {
        shadow(x + 3, y + 5, 24, 11);
        poly([x - 22, y + 8, x - 16, y - 14, x + 14, y - 16, x + 22, y + 6, x + 6, y + 11], '#a4461e');
        poly([x - 16, y - 14, x - 6, y - 20, x + 8, y - 20, x + 14, y - 16, x + 2, y - 11], '#e0804a');
        for (const dy of [-6, 0]) { g.beginPath(); g.moveTo(x - 18, y + dy); g.lineTo(x + 2, y + dy + 3); g.lineTo(x + 19, y + dy - 1); line(1.6, 'rgba(255,200,150,.5)'); }
      },
      crystal(x, y, col) {
        const c = col || '#6fc9f2';
        oval(x + 3, y + 4, 14, 6, 'rgba(10,60,110,.3)');
        for (const [dx, h, w] of [[-7, 15, 4.5], [7, 13, 4], [0, 25, 6]]) {
          poly([x + dx - w, y + 2, x + dx - w, y - h * .6, x + dx, y - h, x + dx + w, y - h * .6, x + dx + w, y + 2, x + dx, y + 5], c);
          poly([x + dx - w, y - h * .6, x + dx, y - h, x + dx, y + 5, x + dx - w, y + 2], shade(c, .5), false);
        }
      },
      shroom(x, y) {
        shadow(x, y + 3, 12, 6);
        const one = (cx, cy, r, c) => { poly([cx - r * .3, cy, cx - r * .24, cy - r, cx + r * .24, cy - r, cx + r * .3, cy], '#e8e2cf'); g.beginPath(); g.ellipse(cx, cy - r, r, r * .82, 0, Math.PI, TAU); g.ellipse(cx, cy - r, r, r * .32, 0, 0, Math.PI); g.closePath(); fill(c); line(1.2); oval(cx - r * .35, cy - r * 1.4, r * .2, r * .14, '#f4ffd0'); oval(cx + r * .3, cy - r * 1.22, r * .14, r * .1, '#f4ffd0'); };
        one(x - 5, y + 1, 9, '#7ab51f'); one(x + 8, y + 4, 6, '#a3e635');
      },
      obsidian(x, y) {
        oval(x, y + 3, 16, 8, 'rgba(249,115,22,.35)');
        for (const [dx, h, w] of [[-7, 13, 5], [7, 11, 4.5], [0, 23, 6.5]]) {
          poly([x + dx - w, y + 3, x + dx - 1, y - h, x + dx + w, y + 3, x + dx, y + 6], '#2a2430');
          poly([x + dx - w, y + 3, x + dx - 1, y - h, x + dx, y + 6], '#554a5e', false);
          g.beginPath(); g.moveTo(x + dx, y + 2); g.lineTo(x + dx + 1, y - h * .5); line(1.6, '#ff8a2a');
        }
      },
      brazier(x, y) {
        const gr = g.createRadialGradient(x, y - 14, 2, x, y - 10, 24); gr.addColorStop(0, 'rgba(216,140,255,.6)'); gr.addColorStop(1, 'rgba(168,85,247,0)');
        oval(x, y - 10, 24, 22, gr);
        cylinder(x, y + 3, 5, 10, '#726b85');
        cylinder(x, y - 6, 8, 4, '#8a839e', '#2a2038');
        poly([x - 5, y - 11, x - 2, y - 19, x, y - 15, x + 2, y - 23, x + 5, y - 11], '#c084fc');
        poly([x - 2, y - 11, x, y - 17, x + 2, y - 11], '#fae8ff', false);
      },
      server(x, y) {
        block(x - 11, y - 3, 22, 11, 22, '#24324a', '#3b4d6e');
        for (let sy = y - 11; sy < y + 6; sy += 5) { rect(x - 8, sy, 11, 2.4, '#38bdf8'); oval(x + 7, sy + 1.2, 1.4, 1.4, rng() < .5 ? '#2be3a1' : '#f2b632'); }
      }
    };
    return { P, block, cylinder, poly, oval, shadow, rect, line, path };
  }

  function scenery(g, env, th) {
    const { W, H, PADX, PADY, rng, extRng, distToPath, PATH_PTS, map } = env;
    const tools = props(g, rng), P = tools.P;
    const items = [];
    const table = {
      four: [['car', 24, 4], ['tree', 20, 3], ['barrel', 11, 2], ['hazard', 16, 1]],
      suburbio: [['tree', 22, 7], ['car', 24, 2], ['rock', 12, 1]],
      forest: [['tree', 22, 10], ['rock', 14, 3], ['shroom', 15, 1]],
      clareira: [['mtree', 22, 8], ['brazier', 14, 3], ['rock', 14, 3]],
      industrial: [['pipe', 22, 5], ['barrel', 11, 5], ['crate', 12, 4], ['hazard', 16, 2], ['vent', 18, 2]],
      ferrovia: [['container', 26, 5], ['crate', 12, 4], ['barrel', 11, 3]],
      espiral: [['hazard', 16, 5], ['barrel', 11, 5], ['vent', 18, 3]],
      metro: [['vent', 18, 6], ['pipe', 22, 4], ['hazard', 16, 3], ['crate', 12, 2]],
      cruzamento: [['tree', 22, 6], ['car', 24, 3], ['rock', 14, 2]],
      porto: [['container', 26, 7], ['crate', 12, 4], ['barrel', 11, 3]],
      artico: [['pine', 18, 7], ['crystal', 15, 4], ['srock', 14, 3]],
      pantano: [['shroom', 16, 5], ['stree', 22, 5], ['barrel', 11, 2], ['rock', 14, 2]],
      highway: [['mesa', 28, 4], ['cactus', 15, 6], ['car', 24, 3], ['drock', 14, 2]],
      zigzag: [['tankTrap', 15, 7], ['crate', 12, 4], ['barrel', 11, 3], ['rock', 14, 2]],
      aneis: [['hazard', 16, 5], ['pipe', 22, 4], ['vent', 18, 4], ['barrel', 11, 2]],
      laboratorio: [['server', 16, 7], ['vent', 18, 4], ['gcrystal', 15, 2]],
      cratera: [['obsidian', 16, 8], ['lrock', 14, 5]],
      bode: [['pine', 18, 6], ['tree', 22, 5], ['rock', 14, 3]],
      labirinto: [['brazier', 15, 7], ['prock', 14, 4], ['pcrystal', 15, 2]]
    };
    const variants = {
      mtree: (x, y) => P.tree(x, y, rng() < .5 ? '#8b44c9' : '#6a4fc0'), stree: (x, y) => P.tree(x, y, rng() < .5 ? '#5f7d22' : '#6d8a2b'),
      srock: (x, y) => P.rock(x, y, '#a9c3d6'), drock: (x, y) => P.rock(x, y, '#b5693c'), lrock: (x, y) => P.rock(x, y, '#5a3a33'), prock: (x, y) => P.rock(x, y, '#6b5c86'),
      gcrystal: (x, y) => P.crystal(x, y, '#2be3a1'), pcrystal: (x, y) => P.crystal(x, y, '#c084fc'),
      tree: (x, y) => P.tree(x, y, env.id === 'forest' && rng() < .3 ? '#d5761f' : null)
    };
    const kinds = table[env.id] || table[env.map.like] || table.four;
    const total = kinds.reduce((a, k) => a + k[2], 0);
    const pick = r => { let v = r() * total; for (const k of kinds) { v -= k[2]; if (v <= 0) return k; } return kinds[0]; };
    const solid = window.QZ_OBSTACLES ? window.QZ_OBSTACLES.build(env.id) : [];
    const free = (x, y, r) => {
      if (distToPath(x, y) < r + 34) return false;
      if (x > 790 && y > 160 && y < 360) return false;
      if (x < 100 && y < 70) return false;
      if (inBlocked(env, x, y, r + 14)) return false;
      if (mechAt(env.map, x, y, r + 8)) return false;
      if ((env.map.clear || []).some(c => Math.hypot(c[0] - x, c[1] - y) < c[2] + r)) return false;
      // o cenário não se amontoa nos obstáculos demolíveis
      if (solid.some(o => window.QZ_OBSTACLES.distance(o, x, y) < r + 12)) return false;
      return !items.some(it => Math.hypot(it.x - x, it.y - y) < it.r + r);
    };
    const landmarks = buildings(env, tools);
    for (const l of landmarks) items.push({ x: l.x, y: l.y, r: l.r, draw: l.draw });
    let placed = 0;
    for (let i = 0; i < 1100 && placed < 62; i++) {
      const k = pick(rng), x = 26 + rng() * (W - 52), y = 42 + rng() * (H - 66);
      if (!free(x, y, k[1])) continue;
      items.push({ x, y, r: k[1], kind: k[0] }); placed++;
    }
    const spY = PATH_PTS[0][1] || 150;
    let ext = 0;
    for (let i = 0; i < 900 && ext < 90; i++) {
      const k = pick(extRng), left = extRng() < .5;
      const x = left ? -PADX + 26 + extRng() * (PADX - 52) : W + 26 + extRng() * (PADX - 52);
      const y = -PADY + 36 + extRng() * (H + PADY * 2 - 60);
      if (left && Math.abs(y - spY) < k[1] + 46) continue;
      if (items.some(it => Math.hypot(it.x - x, it.y - y) < it.r + k[1])) continue;
      items.push({ x, y, r: k[1], kind: k[0] }); ext++;
    }
    // de trás para a frente, para a sobreposição ficar correta
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.draw) it.draw();
      else (variants[it.kind] || P[it.kind])(it.x, it.y);
    }
    void th; void map;
  }

  /* ---------- construções marcantes de cada mapa ---------- */
  function buildings(env, t) {
    const { distToPath, rng } = env, g = env.g;
    const out = [];
    const add = (x, y, r, draw, clear) => { if (distToPath(x, y) > (clear === undefined ? r + 22 : clear)) out.push({ x, y, r, draw }); };
    const id = env.id;
    if (id === 'four') {
      for (const [x, y] of [[245, 165], [475, 165], [705, 365], [475, 475]]) out.push({ x, y, r: 28, draw: () => {
        t.cylinder(x, y + 6, 27, 7, '#aab3bf', '#c6ced8');
        t.oval(x, y - 1, 22, 13, '#1f86c9', true);
        t.cylinder(x, y, 6, 13, '#aab3bf');
        t.oval(x, y - 15, 9, 5, '#bfe9ff', true);
        g.strokeStyle = 'rgba(220,245,255,.85)'; g.lineWidth = 1.6;
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y - 17); g.quadraticCurveTo(x + s * 13, y - 26, x + s * 17, y - 4); g.stroke(); }
      } });
      const tall = (x, y, w, d, h, col) => add(x + w / 2, y + d / 2, Math.min(w, d) / 2 + 8, () => {
        t.block(x, y, w, d, h, col);
        for (let wx = x + 7; wx < x + w - 9; wx += 14) for (let wy = y + d - h + 4; wy < y + d - 7; wy += 9) t.rect(wx, wy, 8, 5, rng() < .3 ? '#ffd75e' : '#1b2735');
        t.block(x + 10, y - h + 16, w * .3, d * .25, 6, '#8b95a3');
        t.cylinder(x + w - 18, y - h + 20, 7, 8, '#7c6a58');
      }, Math.hypot(w, d) * .4 + 18);
      [[22, 40, 86, 56, 22, '#8d6e5c'], [348, 40, 90, 50, 20, '#6e7f91'], [568, 40, 90, 50, 26, '#96765a'], [800, 40, 108, 58, 24, '#7d8794'], [22, 522, 92, 66, 24, '#71808f'], [144, 532, 92, 56, 18, '#9a6b58'], [744, 530, 92, 62, 22, '#80715f'], [848, 522, 84, 58, 26, '#6e7f91']].forEach(b => tall(...b));
    } else if (id === 'suburbio') {
      const house = (x, y, w, d, roof) => add(x + w / 2, y + d / 2, d / 2 + 6, () => {
        const h = 18;
        t.block(x, y, w, d, h, '#e9e2d2');
        t.poly([x - 4, y - h + d * .5, x + w * .12, y - h - 14, x + w * .88, y - h - 14, x + w + 4, y - h + d * .5], shade(roof, .1));
        t.poly([x - 4, y - h + d * .5, x + w + 4, y - h + d * .5, x + w + 2, y - h + d + 3, x - 2, y - h + d + 3], shade(roof, -.18));
        t.block(x + w - 20, y - h - 6, 8, 6, 10, '#8a6a5a');
        t.rect(x + w / 2 - 5, y + d - 13, 10, 13, '#6b4527');
        for (const wx of [x + 8, x + w - 19]) { t.rect(wx, y + d - 13, 11, 8, '#8fd3ff'); t.rect(wx + 4.8, y + d - 13, 1.4, 8, '#f8fafc'); }
      }, 42);
      house(38, 52, 68, 42, '#c93a30'); house(355, 52, 74, 42, '#2f6fd0'); house(550, 52, 72, 40, '#d5831c'); house(45, 495, 78, 44, '#c93a30'); house(675, 425, 74, 42, '#14907f');
      for (const [x, y, w, d] of [[68, 120, 54, 30], [695, 525, 62, 32]]) add(x + w / 2, y + d / 2, 26, () => { t.block(x - 4, y - 4, w + 8, d + 8, 3, '#e2e8f0'); t.rect(x, y - 2, w, d - 1, '#1ea7e0'); t.rect(x + 4, y + 2, w - 8, d - 9, '#5ccdf5'); });
    } else if (id === 'ferrovia') {
      for (const ry of [62, 562]) out.push({ x: -999, y: ry - 30, r: 0, draw: () => {
        t.rect(14, ry - 8, 776, 18, '#4a3d2e');
        for (let x = 20; x < 780; x += 13) t.rect(x, ry - 8, 5, 18, '#6b5236');
        t.rect(14, ry - 5, 776, 2.4, '#c5ced9'); t.rect(14, ry + 4, 776, 2.4, '#c5ced9');
      } });
      for (const [x, y, c] of [[60, 62, '#c8392c'], [150, 62, '#2a68c4'], [240, 62, '#d5831c'], [330, 62, '#23914f'], [120, 562, '#c8392c'], [210, 562, '#66707c'], [300, 562, '#2a68c4'], [520, 562, '#d5831c']]) out.push({ x: x + 40, y, r: 30, draw: () => {
        for (const wx of [x + 8, x + 22, x + 50, x + 64]) t.oval(wx, y + 7, 5, 4, '#15181d', true);
        t.block(x, y - 8, 78, 14, 17, c);
        for (let cx = x + 6; cx < x + 74; cx += 9) t.rect(cx, y - 9, 2.4, 14, 'rgba(0,0,0,.26)');
        t.rect(x + 78, y - 4, 9, 4, '#2e3540');
      } });
    } else if (id === 'industrial') {
      for (let i = 0; i < 6; i++) { const x = 65 + i * 140; add(x, 52, 24, () => { t.cylinder(x, 62, 21, 30, '#8e9bac', '#b7c2d0'); t.oval(x, 32, 13, 8, null, true); g.strokeStyle = '#f2b632'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, 48, 21, 12.6, 0, 0, Math.PI); g.stroke(); }, 52); }
    } else if (id === 'artico') {
      for (const [x, y] of [[85, 540], [585, 555], [765, 70]]) add(x, y, 28, () => {
        t.shadow(x, y + 4, 27, 15);
        g.beginPath(); g.ellipse(x, y, 26, 26, 0, Math.PI, TAU); g.ellipse(x, y, 26, 11, 0, 0, Math.PI); g.closePath();
        const gr = g.createRadialGradient(x - 10, y - 18, 2, x, y - 6, 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8fb0c8'); g.fillStyle = gr; g.fill(); t.line(1.4);
        g.strokeStyle = '#f97316'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y - 9, 24, 8, 0, 0, Math.PI); g.stroke();
        g.strokeStyle = 'rgba(90,120,150,.6)'; g.lineWidth = 1; for (const k of [8, 18]) { g.beginPath(); g.ellipse(x, y, k, 26, 0, Math.PI, TAU); g.stroke(); }
        t.rect(x - 6, y - 2, 12, 12, '#2b394a');
      }, 50);
    } else if (id === 'porto') {
      add(80, 310, 26, () => {
        t.cylinder(80, 326, 20, 8, '#aab3bf');
        ['#d94a3a', '#f4f1e8', '#d94a3a', '#f4f1e8'].forEach((c, i) => t.cylinder(80, 318 - i * 13, 13 - i * 1.6, 13, c));
        t.cylinder(80, 266, 9, 10, '#ffd75e', '#fff0b0');
        t.poly([68, 256, 80, 240, 92, 256], '#d94a3a');
      }, 40);
      for (const [x, y] of [[280, 260], [590, 220]]) out.push({ x, y, r: 0, draw: () => {
        t.shadow(x, y + 45, 40, 14);
        t.poly([x - 26, y - 40, x, y - 62, x + 26, y - 40, x + 26, y + 40, x, y + 52, x - 26, y + 40], '#a8432f');
        t.block(x - 20, y - 30, 40, 66, 6, '#c9ced6', '#7a8696');
        t.block(x - 13, y - 22, 26, 22, 14, '#e8eef5');
        t.rect(x - 9, y - 30, 18, 5, '#2a68c4');
        t.cylinder(x, y + 24, 7, 12, '#d94a3a', '#1b2735');
      } });
    } else if (id === 'zigzag') {
      for (const [x, y] of [[65, 540], [230, 52], [420, 52], [610, 52]]) add(x, y, 28, () => {
        t.block(x - 24, y - 10, 48, 24, 14, '#848c96');
        t.rect(x - 16, y + 3, 32, 5, '#12161d');
        for (let bx = x - 26; bx < x + 28; bx += 10) t.oval(bx, y + 16, 6.4, 4, '#b79c70', true);
      }, 46);
    } else if (id === 'metro') {
      for (const [x, y] of [[235, 295], [435, 295], [625, 335]]) add(x, y, 26, () => {
        t.block(x - 17, y - 10, 34, 22, 24, '#46597a');
        t.rect(x - 11, y - 30, 22, 9, '#0b1220'); t.rect(x - 9, y - 28, 13, 2, '#38bdf8'); t.rect(x - 9, y - 24, 17, 2, '#2be3a1');
        for (let i = 0; i < 4; i++) t.poly([x - 17 + i * 9, y + 12, x - 12 + i * 9, y + 5, x - 8 + i * 9, y + 5, x - 13 + i * 9, y + 12], '#f2b632', false);
      }, 46);
    } else if (id === 'clareira') {
      out.push({ x: -999, y: 320, r: 0, draw: () => {
        const [bx, by, bw, bh] = env.map.blocked[0], cx = bx + bw / 2, cy = by + bh / 2;
        // passadeiras de pedra até a ilha
        for (let x = bx + 10, i = 0; x < cx - 38; x += 19, i++) { t.oval(x, cy + 4 + (i % 2) * 3, 9, 6, '#57527a'); t.oval(x, cy + (i % 2) * 3, 9, 6, '#cfc9ea', true); t.oval(x, cy + (i % 2) * 3, 4, 2.6, '#a78bfa'); }
        t.oval(cx + 5, cy + 16, 46, 24, 'rgba(0,0,0,.3)');
        t.cylinder(cx, cy + 10, 38, 10, '#8d86b4', '#b9b3dc'); t.cylinder(cx, cy, 28, 8, '#aaa3cf', '#e4e0f6');
        g.strokeStyle = '#e8c66a'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, cy - 8, 22, 13, 0, 0, TAU); g.stroke();
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5, x = cx + Math.cos(a) * 25, y = cy - 8 + Math.sin(a) * 15; t.poly([x - 3, y, x, y - 12, x + 3, y, x, y + 3], '#7fe0ff'); }
        const gr = g.createRadialGradient(cx, cy - 34, 0, cx, cy - 34, 34); gr.addColorStop(0, 'rgba(233,213,255,.85)'); gr.addColorStop(1, 'rgba(168,85,247,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy - 34, 34, 0, TAU); g.fill();
        t.cylinder(cx, cy - 8, 7, 12, '#d9d4ee', '#f4f1ff');
        t.poly([cx - 10, cy - 36, cx, cy - 58, cx + 10, cy - 36, cx, cy - 22], '#a855f7'); t.poly([cx - 10, cy - 36, cx, cy - 58, cx, cy - 22], '#e9d5ff', false);
        g.strokeStyle = '#e8c66a'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(cx, cy - 36, 18, 5.4, 0, 0, TAU); g.stroke();
      } });
    } else if (id === 'laboratorio') {
      for (const [bx, by, bw, bh] of env.map.blocked) for (const y of [by + 55, by + bh - 40]) out.push({ x: bx + bw / 2, y, r: 0, draw: () => {
        const x = bx + bw / 2;
        t.cylinder(x, y + 8, 24, 8, '#8fa6b5');
        g.fillStyle = 'rgba(190,255,230,.4)'; g.beginPath(); g.ellipse(x, y - 14, 17, 24, 0, 0, TAU); g.fill(); t.line(1.4);
        t.oval(x, y - 12, 6, 13, 'rgba(10,80,60,.6)'); t.oval(x - 7, y - 22, 4, 8, 'rgba(255,255,255,.55)');
        t.cylinder(x, y - 34, 11, 5, '#8fa6b5');
      } });
    } else if (id === 'aneis') {
      out.push({ x: 450, y: 330, r: 0, draw: () => {
        t.cylinder(450, 336, 28, 12, '#566273', '#2e3540');
        for (const r of [21, 13]) { g.strokeStyle = '#ffd36b'; g.lineWidth = 3; g.beginPath(); g.ellipse(450, 322, r, r * .6, 0, 0, TAU); g.stroke(); }
        const gr = g.createRadialGradient(450, 308, 1, 450, 312, 15); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#7dd3fc'); gr.addColorStop(1, '#1b6fc0');
        t.oval(450, 312, 13, 13, gr, true);
      } });
    }
    return out;
  }

  /* ---------- entrada dos zumbis e base ---------- */
  function gate(g, env) {
    const t = props(g, env.rng);
    const starts = (env.PIECES || [env.PATH_PTS]).filter(p => p[0][0] < 0).map(p => Math.max(46, Math.min(env.H - 46, p[0][1] || 150)));
    for (const y of starts) {
    const gr = g.createRadialGradient(14, y, 4, 14, y, 74);
    gr.addColorStop(0, 'rgba(255,60,40,.55)'); gr.addColorStop(1, 'rgba(255,60,40,0)');
    g.fillStyle = gr; g.fillRect(-20, y - 74, 110, 148);
    for (const s of [-1, 1]) {
      t.block(2, y + s * 33 - 8, 16, 14, 24, '#6d6a66');
      t.rect(2, y + s * 33 - 24, 16, 4, '#f2b632');
      t.oval(10, y + s * 33 - 36, 4.4, 4.4, '#ff4b3a', true);
    }
    }
    t.rect(6, 12, 82, 24, 'rgba(0,0,0,.35)'); t.rect(4, 9, 82, 24, '#1a1216');
    g.strokeStyle = '#ff5a45'; g.lineWidth = 2; g.strokeRect(4, 9, 82, 24);
    g.fillStyle = '#ff6b57'; g.font = 'bold 11px "Segoe UI",sans-serif'; g.textAlign = 'left'; g.fillText('☣ INVASÃO', 13, 25);
  }
  /* ---------- marcas das mecânicas no chão ---------- */
  function mechAt(map, x, y, pad) {
    const hit = e => { const a = (x - e.x) / (e.rx + pad), b = (y - e.y) / (e.ry + pad); return a * a + b * b <= 1; };
    return (map.pads || []).some(p => Math.hypot(p[0] - x, p[1] - y) < map.padR + pad) || (map.zones || []).some(hit) || (map.floods || []).some(hit);
  }
  function mechanics(g, env, th) {
    const map = env.map, rng = env.rng;
    const oval = (x, y, rx, ry, fill, stroke, w) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w || 2; g.stroke(); } };
    for (const z of map.zones || []) {
      if (z.kind === 'mud') {
        oval(z.x, z.y + 4, z.rx, z.ry, 'rgba(20,12,4,.4)');
        oval(z.x, z.y, z.rx, z.ry, 'rgba(92,62,30,.9)', '#3a250f', 3);
        for (let i = 0; i < 26; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * .85; oval(z.x + Math.cos(a) * z.rx * d, z.y + Math.sin(a) * z.ry * d, 4 + rng() * 9, 2 + rng() * 4, rng() < .5 ? 'rgba(52,33,14,.7)' : 'rgba(150,112,64,.55)'); }
        continue;
      }
      const ice = z.kind === 'ice', gr = g.createRadialGradient(z.x - z.rx * .3, z.y - z.ry * .3, 4, z.x, z.y, Math.max(z.rx, z.ry));
      gr.addColorStop(0, ice ? 'rgba(225,250,255,.86)' : 'rgba(255,255,255,.96)'); gr.addColorStop(1, ice ? 'rgba(70,170,235,.62)' : 'rgba(205,220,240,.82)');
      oval(z.x, z.y + 4, z.rx, z.ry, 'rgba(20,50,90,.28)');
      oval(z.x, z.y, z.rx, z.ry, gr, ice ? '#e0f7ff' : '#aebfd6', 2.4);
      if (ice) for (let i = 0; i < 14; i++) {
        const a = rng() * TAU, d = rng() * .75, x = z.x + Math.cos(a) * z.rx * d, y = z.y + Math.sin(a) * z.ry * d;
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9 + rng() * 10, y - 6 - rng() * 6); g.lineTo(x + 20, y - 4); g.stroke();
      }
      else for (let i = 0; i < 34; i++) {
        const a = rng() * TAU, d = Math.sqrt(rng()) * .9, x = z.x + Math.cos(a) * z.rx * d, y = z.y + Math.sin(a) * z.ry * d;
        oval(x + 2, y + 2.5, 8, 5, 'rgba(90,120,160,.35)'); oval(x, y, 8, 5, '#f8fbff');
      }
    }
    for (const f of map.floods || []) {
      if (map.floodKind === 'meteor') {
        oval(f.x, f.y + 3, f.rx + 7, f.ry + 7, '#6b6f80', '#242735', 3); oval(f.x, f.y, f.rx, f.ry, '#3a3d4c'); oval(f.x, f.y + 6, f.rx * .66, f.ry * .66, '#272a36');
        for (let i = 0; i < 16; i++) { const a = rng() * TAU, d = .75 + rng() * .45; oval(f.x + Math.cos(a) * f.rx * d, f.y + Math.sin(a) * f.ry * d, 3 + rng() * 6, 2 + rng() * 4, '#8a8fa2', '#2a2d39', 1); }
        g.fillStyle = '#ffd0a0'; g.font = 'bold 11px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText('☄ ZONA DE METEOROS', f.x, f.y - f.ry + 20);
        continue;
      }
      oval(f.x, f.y, f.rx, f.ry, 'rgba(20,45,60,.42)');
      oval(f.x, f.y + 3, f.rx - 7, f.ry - 7, 'rgba(70,55,35,.5)', 'rgba(15,30,40,.6)', 2);
      g.setLineDash([9, 7]); oval(f.x, f.y, f.rx, f.ry, null, '#5ecbff', 2.4); g.setLineDash([]);
      for (let i = 0; i < 12; i++) { const x = f.x + (rng() - .5) * f.rx * 1.2, y = f.y + (rng() - .5) * f.ry * 1.4; oval(x, y, 7 + rng() * 9, 3 + rng() * 3, 'rgba(80,190,240,.4)'); }
      g.fillStyle = '#bfe8ff'; g.font = 'bold 11px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText('🌊 ÁREA DE ENCHENTE', f.x, f.y - f.ry + 20);
    }
    for (const [x, y] of map.pads || []) {
      const r = map.padR, hex = (rr, dy) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, px = x + Math.cos(a) * rr, py = y + dy + Math.sin(a) * rr * .72; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); };
      oval(x + 7, y + 8, r + 4, r * .7, 'rgba(0,0,0,.32)');
      for (let d = 7; d >= 1; d--) { hex(r, d); g.fillStyle = d > 3 ? '#2a2f3a' : '#3b4252'; g.fill(); }
      hex(r, 0); g.fillStyle = '#6b7385'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke();
      hex(r - 6, 0); g.fillStyle = '#2d3444'; g.fill(); g.strokeStyle = '#fde047'; g.lineWidth = 2.4; g.stroke();
      glowAt(g, x, y, r + 14, '#fde047');
      g.fillStyle = '#fde047'; g.beginPath(); g.moveTo(x + 3, y - 11); g.lineTo(x - 7, y + 2); g.lineTo(x, y + 2); g.lineTo(x - 3, y + 11); g.lineTo(x + 7, y - 2); g.lineTo(x, y - 2); g.closePath(); g.fill();
    }
    const pieces = env.PIECES || [];
    if (pieces.length > 1 && pieces.filter(p => p[0][0] < 0).length === 1) pieces.forEach((pts, i) => {
      const ends = [];
      if (i < pieces.length - 1) ends.push([pts[pts.length - 1], '#c084fc']);
      if (i > 0) ends.push([pts[0], '#38bdf8']);
      for (const [[x, y], col] of ends) {
        oval(x, y + 8, 34, 16, 'rgba(0,0,0,.4)');
        oval(x, y + 4, 30, 15, '#262d3d', col, 2);
        glowAt(g, x, y - 14, 46, col);
        oval(x, y - 14, 23, 32, 'rgba(8,6,26,.9)', '#3a4258', 8);
        oval(x, y - 14, 23, 32, null, col, 2.6);
      }
    });
    void th;
  }

  /* ---------- a base defendida: uma construção própria para cada mapa ----------
   * Área: x 812..950, y 190..320. A frente (porta) fica voltada para baixo.
   */
  const BASE_NAMES = {
    four: 'QG CENTRAL', suburbio: 'CASA SEGURA', forest: 'FORTE DA MATA', clareira: 'SANTUÁRIO', industrial: 'REFINARIA',
    ferrovia: 'ESTAÇÃO', espiral: 'REATOR', metro: 'COFRE DO METRÔ', cruzamento: 'TORRE DE COMANDO', porto: 'FAROL',
    artico: 'DOMO POLAR', pantano: 'PALAFITA', highway: 'POSTO 66', zigzag: 'BUNKER', aneis: 'CIDADELA',
    laboratorio: 'LAB ÔMEGA', cratera: 'FORTALEZA ÍGNEA', labirinto: 'TEMPLO'
  };
  /* cidadela atrás da base: muralha, duas torres altas com telhado, brasão, vitral e farol */
  const STONE = { artico: ['#9fc4dd', '#d9efff', '#2f5f88'], lagogelado: ['#9fc4dd', '#d9efff', '#2f5f88'], cratera: ['#4a3a3e', '#7a5a58', '#c2410c'], lunar: ['#6a6f86', '#a8afc8', '#5b4bb0'],
    forest: ['#6a7258', '#99a584', '#2f6a38'], pantano: ['#5e6648', '#8a9468', '#4f6a24'], clareira: ['#8d86b4', '#d9d4ee', '#6d3fb8'], suburbio: ['#a8947a', '#d8c7a4', '#a83e30'],
    highway: ['#a88a66', '#e2c49a', '#b8402f'], industrial: ['#6f625a', '#a8948a', '#a04a32'], ferrovia: ['#7a6458', '#b49684', '#8a4a2a'], porto: ['#7b8a9a', '#c0ced9', '#1f6a8a'] };
  function citadel(g, env, th) {
    const t = props(g, env.rng), [st, hi, roofC] = STONE[env.id] || ['#59637f', '#96a3c4', '#3a4a8a'], gold = '#e8c66a', mark = th.mark;
    const glow = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const grad = (x0, x1, a, b) => { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, shade(a, .1)); gr.addColorStop(.45, b); gr.addColorStop(1, shade(a, -.4)); return gr; };
    const solid = (pts, fill, w) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = w || 1.3; g.strokeStyle = OUT; g.stroke(); };
    // facho de luz do farol
    const beam = g.createLinearGradient(0, 196, 0, 60); beam.addColorStop(0, mark + '55'); beam.addColorStop(1, mark + '00');
    g.fillStyle = beam; g.beginPath(); g.moveTo(876, 196); g.lineTo(856, 60); g.lineTo(916, 60); g.lineTo(894, 196); g.closePath(); g.fill();
    // muralha com ameias e fiadas de pedra
    const top = 222, base = 272;
    solid([[820, base], [820, top], [950, top], [950, base]], grad(820, 950, st, hi));
    for (let x = 822; x < 946; x += 13) solid([[x, top], [x, top - 9], [x + 8, top - 9], [x + 8, top]], shade(hi, -.05), 1);
    g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 1;
    for (let y = top + 10, r = 0; y < base; y += 10, r++) { g.beginPath(); g.moveTo(821, y); g.lineTo(949, y); g.stroke(); for (let x = 826 + (r % 2) * 9; x < 948; x += 18) { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y); g.stroke(); } }
    g.fillStyle = gold; g.fillRect(820, top + 1, 130, 2.4);
    // torres laterais altas
    for (const [cx, s] of [[824, -1], [934, 1]]) {
      solid([[cx - 15, 282], [cx - 12, 192], [cx + 12, 192], [cx + 15, 282]], grad(cx - 15, cx + 15, st, hi), 1.6);
      solid([[cx - 16, 192], [cx - 16, 182], [cx + 16, 182], [cx + 16, 192]], shade(st, -.1));
      g.fillStyle = gold; g.fillRect(cx - 16, 189.5, 32, 2.4);
      solid([[cx - 15, 182], [cx, 142], [cx + 15, 182]], grad(cx - 15, cx + 15, roofC, shade(roofC, .4)), 1.6);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(cx, 143); g.lineTo(cx - 6, 181); g.moveTo(cx, 143); g.lineTo(cx + 6, 181); g.stroke();
      solid([[cx - 2.4, 142], [cx, 128], [cx + 2.4, 142]], gold, 1);
      solid([[cx, 130], [cx + s * 22, 134], [cx + s * 16, 138], [cx + s * 22, 143], [cx, 141]], mark, 1);
      for (const y of [206, 234]) { glow(cx, y + 6, 13, mark); solid([[cx - 4, y + 12], [cx - 4, y + 3], [cx, y - 2], [cx + 4, y + 3], [cx + 4, y + 12]], '#fff3c4', 1); g.fillStyle = OUT; g.fillRect(cx - .6, y, 1.2, 12); }
      // estandarte comprido
      solid([[cx - 7, 252], [cx + 7, 252], [cx + 7, 278], [cx, 271], [cx - 7, 278]], shade(mark, -.42), 1);
      g.strokeStyle = gold; g.lineWidth = 1.2; g.strokeRect(cx - 5, 254, 10, 13);
    }
    // corpo central com frontão, rosácea e brasão
    solid([[858, top], [858, 196], [884, 176], [910, 196], [910, top]], grad(858, 910, st, hi), 1.6);
    g.strokeStyle = gold; g.lineWidth = 2.2; g.beginPath(); g.moveTo(858, 196); g.lineTo(884, 176); g.lineTo(910, 196); g.stroke();
    glow(884, 204, 30, mark);
    g.beginPath(); g.arc(884, 204, 11, 0, TAU); g.fillStyle = '#10141f'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = gold; g.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; solid([[884, 204], [884 + Math.cos(a - .3) * 8.6, 204 + Math.sin(a - .3) * 8.6], [884 + Math.cos(a + .3) * 8.6, 204 + Math.sin(a + .3) * 8.6]], i % 2 ? mark : '#fff3c4', .7); }
    solid([[877, 176], [884, 158], [891, 176], [884, 183]], mark, 1.2); glow(884, 168, 20, mark);
  }

  function fortress(g, env, th) {
    const t = props(g, env.rng), id = env.id;
    const glow = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + 'bb'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const lamp = (x, y, col, r) => { glow(x, y, (r || 2.4) * 4, col); t.oval(x, y, r || 2.4, r || 2.4, col); t.oval(x, y, (r || 2.4) * .45, (r || 2.4) * .45, '#ffffff'); };
    const windows = (x, y, n, col, step) => { for (let i = 0; i < n; i++) { glow(x + i * step + 4, y + 3, 9, col); t.rect(x + i * step, y, 8, 6, col); t.rect(x + i * step, y, 8, 1.6, '#ffffff'); } };
    const door = (x, y, col) => { t.rect(x, y, 18, 20, '#10141f'); t.rect(x + 2, y + 2, 14, 18, '#1d2536'); t.rect(x + 8.4, y + 2, 1.2, 18, col); lamp(x + 9, y - 4, col, 1.8); };
    const dome = (x, y, rx, h, col, line) => {
      const gr = g.createRadialGradient(x - rx * .4, y - h * .7, 2, x, y - h * .3, rx * 1.2);
      gr.addColorStop(0, shade(col, .55)); gr.addColorStop(.5, col); gr.addColorStop(1, shade(col, -.45));
      g.beginPath(); g.ellipse(x, y, rx, h, 0, Math.PI, TAU); g.ellipse(x, y, rx, rx * .26, 0, 0, Math.PI); g.closePath(); g.fillStyle = gr; g.fill(); t.line(1.2);
      if (line) for (const k of [.35, .7]) { g.beginPath(); g.ellipse(x, y, rx * k, h, 0, Math.PI, TAU); t.line(1, line); }
    };
    const roof = (x, y, w, h, col) => { t.poly([x + w / 2, y - h, x + w / 2 + 9, y - h - 6, x + w + 9, y - 6, x + w, y], shade(col, -.48)); t.poly([x, y, x + w / 2, y - h, x + w, y], col); t.poly([x + w / 2, y - h, x + w, y, x + w / 2, y], shade(col, -.3), false); };
    const flag = (x, y, h, col) => { g.strokeStyle = '#dfe6f2'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); t.poly([x, y - h, x + 18, y - h + 4, x + 14, y - h + 9, x + 18, y - h + 14, x, y - h + 12], col); };

    // pátio nobre: plataforma em dois degraus, filete dourado, pilares, estandartes e tapete de entrada
    const gold = '#e8c66a';
    const oct = (d, top) => { const p = [808 + d, 248, 832 + d * .4, 224 + d * .8, 938 - d * .4, 224 + d * .8, 962 - d, 248, 962 - d, 300, 936 - d * .4, 322 - d * .6, 834 + d * .4, 322 - d * .6, 808 + d, 300]; if (top === null) return p; return p; };
    t.oval(890, 306, 92, 32, 'rgba(0,0,0,.35)');
    t.poly(oct(0).map((v, i) => i % 2 ? v + 8 : v), '#141a28');
    t.poly(oct(0), '#3a435c');
    g.strokeStyle = gold; g.lineWidth = 2.4; g.stroke();
    t.poly(oct(9), '#262e44'); g.strokeStyle = th.mark; g.lineWidth = 1.6; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let x = 832; x < 944; x += 16) { g.beginPath(); g.moveTo(x, 236); g.lineTo(x, 314); g.stroke(); }
    t.poly([868, 296, 902, 296, 912, 334, 858, 334], '#7a1f33'); g.strokeStyle = gold; g.lineWidth = 1.4; g.stroke();
    const pillar = (x, y) => { t.cylinder(x, y, 7, 22, '#8a90a8', '#c9cde0'); t.rect(x - 8, y - 25, 16, 4, gold); lamp(x, y - 32, th.mark, 3.6); };
    const banner = (x, y) => { t.rect(x, y - 40, 2, 42, gold); t.poly([x + 2, y - 38, x + 14, y - 38, x + 14, y - 14, x + 8, y - 20, x + 2, y - 14], shade(th.mark, -.35)); t.rect(x + 5, y - 33, 6, 6, gold); };
    pillar(816, 250); pillar(954, 250); banner(812, 296); banner(944, 296);

    if (id === 'four') {
      t.block(832, 276, 104, 30, 34, '#4a5872', '#61728f');
      t.block(860, 244, 48, 26, 58, '#3a475e', '#53637f');
      for (let y = 196; y < 238; y += 11) windows(866, y, 3, '#4af2ff', 13);
      t.rect(836, 262, 30, 2, '#ff4fd8'); windows(838, 281, 2, '#ffd75e', 13); windows(906, 281, 2, '#ffd75e', 13); door(875, 286, '#4af2ff');
      flag(884, 188, 26, '#4af2ff'); lamp(938, 244, '#ff4fd8');
    } else if (id === 'suburbio') {
      t.block(836, 272, 96, 32, 30, '#d8c7a4', '#c9b48e');
      roof(830, 244, 108, 38, '#a83e30'); t.block(906, 232, 12, 8, 18, '#7a6a5a');
      windows(846, 282, 2, '#ffd75e', 14); windows(900, 282, 2, '#ffd75e', 14); door(875, 284, '#ff8a2a');
      for (let x = 830; x < 944; x += 11) if (x < 866 || x > 900) { t.rect(x, 310, 6, 12, '#eef2f7'); t.rect(x, 308, 6, 3, '#cbd3df'); }
      flag(840, 244, 34, '#3dffa0'); lamp(884, 222, '#ffd75e');
    } else if (id === 'forest') {
      for (let x = 828; x < 944; x += 12) { t.cylinder(x + 6, 300, 6, 38 + (x % 24 ? 0 : 6), '#7a5230', '#b88a56'); t.poly([x, 262 - (x % 24 ? 0 : 6), x + 6, 250 - (x % 24 ? 0 : 6), x + 12, 262 - (x % 24 ? 0 : 6)], '#8d6038'); }
      t.block(862, 248, 46, 20, 40, '#8a5c34', '#a87444'); roof(854, 208, 62, 34, '#2f6a38');
      windows(872, 224, 2, '#ffd75e', 16); door(875, 282, '#ffcf4a'); flag(885, 176, 22, '#ffcf4a'); lamp(832, 250, '#ff8a2a'); lamp(940, 250, '#ff8a2a');
    } else if (id === 'clareira') {
      // santuário da lua: escadaria de mármore, colunata, arco em crescente e cristal suspenso
      const marble = '#d9d4ee', gold2 = '#e8c66a';
      glow(884, 240, 96, '#a855f7');
      for (const [rx, y, col] of [[60, 304, '#8d86b4'], [50, 296, '#aaa3cf'], [40, 288, marble]]) t.cylinder(884, y, rx, 8, col, shade(col, .18));
      g.strokeStyle = gold2; g.lineWidth = 1.6; g.beginPath(); g.ellipse(884, 280, 34, 19, 0, 0, TAU); g.stroke();
      // lua crescente atrás
      g.beginPath(); g.arc(884, 218, 40, 0, TAU); g.arc(897, 208, 34, 0, TAU, true); g.fillStyle = '#f2ecff'; g.fill('evenodd');
      g.strokeStyle = gold2; g.lineWidth = 2; g.beginPath(); g.arc(884, 218, 43, Math.PI * .2, Math.PI * 1.72); g.stroke();
      const column = (x, y, h) => { t.cylinder(x, y, 5.6, h, marble, '#f4f1ff'); t.rect(x - 7.5, y - h - 5, 15, 5, gold2); t.rect(x - 7, y - 2, 14, 3, gold2); for (const dx of [-2, 2]) t.rect(x + dx - .5, y - h + 3, 1, h - 8, 'rgba(80,60,130,.35)'); };
      column(846, 276, 52); column(922, 276, 52); column(832, 296, 40); column(936, 296, 40);
      // arco que liga as colunas do fundo
      g.lineCap = 'round'; for (const [w, c] of [[9, OUT], [6.6, marble], [1.6, gold2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(846, 220); g.quadraticCurveTo(884, 176, 922, 220); g.stroke(); }
      for (const [x, h] of [[846, 52], [922, 52], [832, 40], [936, 40]]) { const y = (h > 45 ? 276 : 296) - h - 13; lamp(x, y, '#9ff0ff', 2.6); t.poly([x - 4, y, x, y - 11, x + 4, y, x, y + 5], '#7fe0ff'); }
      // cristal central suspenso com anéis
      t.cylinder(884, 282, 14, 9, '#6d6890', '#b4aed8'); glow(884, 240, 34, '#e9d5ff');
      t.poly([869, 244, 876, 216, 884, 202, 892, 216, 899, 244, 884, 266], '#a855f7'); t.poly([869, 244, 876, 216, 884, 202, 884, 266], '#d8b4fe', false); t.poly([884, 202, 892, 216, 884, 224, 876, 216], '#f3e8ff', false);
      for (const [rx, ry] of [[24, 7], [19, 5]]) { g.strokeStyle = gold2; g.lineWidth = 2; g.beginPath(); g.ellipse(884, ry > 6 ? 244 : 228, rx, ry, 0, 0, TAU); g.stroke(); }
      lamp(884, 238, '#ffffff', 3.6);
      for (const x of [860, 908]) { t.cylinder(x, 303, 5, 8, '#6d6890'); t.cylinder(x, 296, 8, 4, '#8a839e', '#2a2038'); t.poly([x - 5, 290, x - 2, 281, x, 286, x + 2, 277, x + 5, 290], '#c084fc'); glow(x, 284, 16, '#c084fc'); }
    } else if (id === 'industrial') {
      t.block(830, 270, 68, 34, 36, '#7a5a42', '#8f6d52');
      for (let i = 0; i < 3; i++) roof(830 + i * 23, 234, 23, 14, '#5d4330');
      for (const [x, h] of [[910, 82], [932, 66]]) { t.cylinder(x, 290, 10, h, '#a04a32'); t.rect(x - 10, 290 - h + 8, 20, 6, '#f2f4f8'); lamp(x, 288 - h, '#ff8a2a', 3); glow(x + 6, 274 - h, 16, '#c9d2dc'); glow(x + 14, 262 - h, 13, '#aab4c2'); }
      windows(838, 280, 3, '#ffab2a', 17); door(874, 284, '#ffd23f'); t.cylinder(822, 312, 9, 20, '#3f7f6a');
    } else if (id === 'ferrovia') {
      t.block(832, 262, 100, 28, 34, '#b6713f', '#c9854e');
      roof(826, 228, 112, 28, '#3f4a5c'); t.block(872, 232, 24, 14, 34, '#8a5530'); t.oval(884, 214, 8, 8, '#f4f7ff', true);
      g.strokeStyle = '#10141f'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(884, 214); g.lineTo(884, 209); g.moveTo(884, 214); g.lineTo(888, 216); g.stroke();
      windows(840, 270, 2, '#ffd75e', 13); windows(904, 270, 2, '#ffd75e', 13); door(875, 272, '#f59e0b');
      t.block(826, 302, 58, 12, 12, '#2f3a4c'); t.block(890, 302, 50, 12, 12, '#a33a30'); for (const x of [836, 870, 900, 928]) t.oval(x, 316, 5, 4, '#10141f'); lamp(832, 298, '#ffd75e');
    } else if (id === 'espiral') {
      glow(884, 244, 74, '#facc15');
      t.cylinder(884, 302, 52, 24, '#4c4a34', '#6a6746');
      t.cylinder(884, 280, 30, 50, '#8a8668', '#a8a482');
      for (const y of [266, 250]) { g.beginPath(); g.ellipse(884, y, 31, 17, 0, 0, Math.PI); t.line(4, '#facc15'); }
      lamp(884, 226, '#fff06a', 11);
      for (const x of [830, 938]) { t.cylinder(x, 298, 8, 40, '#55523a'); lamp(x, 254, '#facc15', 3.4); g.strokeStyle = '#fff6a0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, 254); g.lineTo((x + 884) / 2, 232); g.lineTo(884, 226); g.stroke(); }
    } else if (id === 'metro') {
      t.block(830, 272, 108, 34, 32, '#33476b', '#46608c');
      g.beginPath(); g.ellipse(884, 306, 32, 46, 0, Math.PI, TAU); g.closePath(); g.fillStyle = '#10141f'; g.fill(); t.line(5, '#8d9bb8');
      t.oval(884, 286, 17, 17, '#53627f', true); for (let a = 0; a < TAU; a += Math.PI / 3) { g.beginPath(); g.moveTo(884, 286); g.lineTo(884 + Math.cos(a) * 15, 286 + Math.sin(a) * 15); t.line(2.4, '#c5cfe4'); } lamp(884, 286, '#4af2ff', 4);
      t.oval(884, 222, 15, 15, '#38bdf8', true); g.fillStyle = '#fff'; g.font = 'bold 17px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText('M', 884, 228); g.textAlign = 'left';
      windows(836, 282, 1, '#4af2ff', 12); windows(924, 282, 1, '#4af2ff', 12);
    } else if (id === 'cruzamento') {
      t.block(836, 280, 96, 28, 20, '#3f6b5c', '#53877a');
      t.cylinder(884, 268, 18, 56, '#8fa6b8');
      t.cylinder(884, 214, 34, 14, '#465a70', '#5f7690'); windows(856, 204, 5, '#7dd3fc', 12);
      t.oval(884, 196, 20, 9, '#c5d2e4', true); g.beginPath(); g.moveTo(884, 196); g.lineTo(898, 178); t.line(2, '#e2e8f0'); lamp(899, 177, '#ff3b5c');
      door(875, 288, '#7dd3fc'); lamp(840, 258, '#3dffa0'); lamp(928, 258, '#3dffa0');
    } else if (id === 'porto') {
      t.block(824, 286, 38, 18, 18, '#2a68c4'); t.block(824, 268, 38, 18, 18, '#c8392c'); t.block(910, 290, 38, 18, 18, '#23914f');
      t.cylinder(886, 304, 24, 12, '#6b7a8a', '#8b9aaa');
      for (let i = 0; i < 4; i++) t.cylinder(886, 292 - i * 19, 18 - i * 2, 19, i % 2 ? '#d94a3a' : '#eef2f7');
      glow(886, 204, 54, '#ffd75e'); t.cylinder(886, 216, 11, 14, '#ffd75e', '#fff2b0'); roof(871, 202, 30, 18, '#2f3a4c'); lamp(886, 209, '#fff2a0', 4);
      g.fillStyle = 'rgba(255,232,150,.2)'; g.beginPath(); g.moveTo(886, 209); g.lineTo(808, 180); g.lineTo(808, 212); g.closePath(); g.fill();
    } else if (id === 'artico') {
      dome(884, 296, 54, 66, '#dbefff', '#7fb2d6'); dome(832, 306, 22, 24, '#c8e4f8', '#7fb2d6'); dome(938, 306, 22, 24, '#c8e4f8', '#7fb2d6');
      t.block(868, 298, 32, 14, 22, '#5d7a96'); door(875, 290, '#7de3ff'); windows(848, 262, 2, '#7de3ff', 14); windows(902, 262, 2, '#7de3ff', 14);
      g.beginPath(); g.moveTo(884, 230); g.lineTo(884, 196); t.line(2.4, '#8fa6bc'); lamp(884, 194, '#ff5a45', 3); flag(930, 264, 30, '#f97316');
    } else if (id === 'pantano') {
      for (const x of [836, 866, 902, 932]) t.cylinder(x, 312, 4.4, 30, '#4a3520');
      t.block(826, 268, 116, 20, 6, '#7a5836', '#8f6a42');
      t.block(846, 250, 76, 24, 32, '#6a5a34', '#80703f'); roof(834, 216, 100, 36, '#4f6a24');
      windows(854, 250, 2, '#c8ff4a', 14); door(890, 254, '#c8ff4a'); lamp(830, 250, '#a3e635', 3.4); lamp(938, 250, '#a3e635', 3.4);
      for (let i = 0; i < 5; i++) t.rect(876, 290 + i * 6, 16, 3, '#8f6a42');
    } else if (id === 'highway') {
      t.block(866, 254, 70, 26, 34, '#e2c49a', '#c9a878');
      t.block(826, 284, 62, 20, 8, '#d8402f', '#ef5a45'); for (const x of [832, 878]) t.cylinder(x, 312, 3.4, 30, '#c5ced9');
      t.block(826, 270, 62, 22, 7, '#eef2f7', '#d8402f');
      for (const x of [842, 866]) { t.block(x, 306, 10, 7, 16, '#d8402f'); t.rect(x + 2, 294, 6, 5, '#bfe9ff'); }
      t.cylinder(934, 252, 3, 58, '#8794a5'); t.oval(934, 190, 17, 14, '#d8402f', true); g.fillStyle = '#fff'; g.font = 'bold 13px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText('66', 934, 195); g.textAlign = 'left';
      windows(900, 260, 2, '#ffd75e', 14); door(906, 280, '#ff8a2a');
    } else if (id === 'zigzag') {
      t.block(832, 274, 104, 34, 26, '#6a6450', '#847c62');
      dome(884, 252, 40, 30, '#736c54', '#514b38');
      t.rect(846, 280, 76, 7, '#10141f'); for (const x of [858, 884, 910]) { g.beginPath(); g.moveTo(x, 283); g.lineTo(x, 298); t.line(4, '#3d4350'); }
      for (let r = 0; r < 2; r++) for (let x = 826 + r * 6; x < 944 - r * 6; x += 14) t.oval(x, 316 - r * 7, 8, 5, r ? '#c2a878' : '#a89066', true);
      door(875, 288, '#ffd23f'); flag(920, 236, 40, '#ffd23f'); lamp(848, 242, '#ff5a45');
    } else if (id === 'aneis') {
      t.block(834, 272, 100, 30, 30, '#6d4044', '#8a5458');
      for (const x of [830, 918]) { t.block(x, 268, 22, 18, 54, '#57343a', '#6d4044'); roof(x - 3, 214, 28, 22, '#f59e0b'); windows(x + 7, 232, 1, '#ffab2a', 10); }
      glow(884, 246, 40, '#ffab2a'); t.cylinder(884, 250, 18, 16, '#4a4a52', '#2a2a30'); lamp(884, 230, '#ffab2a', 8);
      door(875, 284, '#ffab2a'); windows(856, 280, 1, '#4cc4f5', 10); windows(904, 280, 1, '#4cc4f5', 10);
    } else if (id === 'laboratorio') {
      t.block(826, 280, 116, 30, 24, '#dfe8f0', '#c5d6e2');
      glow(884, 248, 60, '#2be3a1'); dome(884, 260, 42, 56, '#8ff0d2', '#1d7a60');
      t.cylinder(884, 254, 9, 26, '#2be3a1', '#c6ffe4'); lamp(884, 222, '#ffffff', 3);
      for (const x of [834, 934]) { t.cylinder(x, 280, 9, 34, '#9ff0d8', '#e0fff4'); t.rect(x - 9, 244, 18, 5, '#52607a'); }
      windows(838, 289, 2, '#4cc4f5', 13); windows(908, 289, 2, '#4cc4f5', 13); door(875, 290, '#2be3a1');
    } else if (id === 'cratera') {
      glow(884, 270, 80, '#ff5a1a');
      t.block(836, 272, 96, 32, 30, '#2a2430', '#3d3446');
      for (const [x, h, w] of [[840, 68, 13], [928, 68, 13], [866, 52, 10], [904, 52, 10], [884, 92, 17]]) { t.poly([x - w, 278, x, 278 - h, x + w, 278], '#2a2430'); t.poly([x - w, 278, x, 278 - h, x, 278], '#4a3d55', false); g.beginPath(); g.moveTo(x, 272); g.lineTo(x + 1, 278 - h * .7); t.line(2, '#ff8a2a'); }
      lamp(884, 196, '#ffd75a', 4); door(875, 284, '#ff7a1a'); windows(846, 282, 1, '#ff7a1a', 10); windows(916, 282, 1, '#ff7a1a', 10);
      t.rect(826, 312, 116, 6, '#ff7a1a'); t.rect(826, 312, 116, 2, '#ffe08a');
    } else { // labirinto
      glow(884, 244, 70, '#a855f7');
      for (let i = 0; i < 3; i++) t.block(826 + i * 8, 306 - i * 8, 116 - i * 16, 14, 8, '#4b3b70', '#5e4c88');
      t.block(844, 262, 80, 22, 8, '#3b2e5a'); for (const x of [848, 866, 902, 920]) t.cylinder(x, 288, 5.4, 44, '#8a83a8', '#b4aed0');
      t.block(840, 228, 88, 20, 10, '#5e4c88'); roof(838, 218, 92, 30, '#6d4aa8');
      lamp(884, 204, '#e879f9', 5); door(875, 268, '#e879f9'); lamp(832, 270, '#c084fc', 3); lamp(936, 270, '#c084fc', 3);
    }

    for (const x of [818, 952]) { t.cylinder(x, 314, 6, 14, '#8a90a8', '#c9cde0'); t.rect(x - 7, 297, 14, 3, '#e8c66a'); lamp(x, 292, th.mark, 3); }
    // placa com o nome da base
    const name = env.map.base || BASE_NAMES[id] || 'BASE';
    g.font = 'bold 10px "Segoe UI",sans-serif'; g.textAlign = 'center';
    const tw = g.measureText(name).width + 18;
    t.rect(884 - tw / 2, 325, tw, 16, 'rgba(8,12,22,.94)');
    g.strokeStyle = th.mark; g.lineWidth = 1.4; g.strokeRect(884 - tw / 2, 325, tw, 16);
    g.fillStyle = '#f4f7ff'; g.fillText(name, 884, 336.5); g.textAlign = 'left';
  }

  function lighting(g, env) {
    const { W, H, PADX, PADY } = env;
    g.globalCompositeOperation = 'soft-light';
    for (const [x, y, r, c] of (LIGHTS[env.id] || [])) {
      const lg = g.createRadialGradient(x, y, 0, x, y, r);
      lg.addColorStop(0, 'rgba(' + c + ',.85)'); lg.addColorStop(1, 'rgba(' + c + ',0)');
      g.fillStyle = lg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // luz do sol no canto superior esquerdo
    const sun = g.createLinearGradient(0, 0, W, H);
    sun.addColorStop(0, 'rgba(255,240,200,.45)'); sun.addColorStop(.55, 'rgba(255,255,255,0)'); sun.addColorStop(1, 'rgba(10,20,60,.4)');
    g.fillStyle = sun; g.fillRect(-PADX, -PADY, W + PADX * 2, H + PADY * 2);
    g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .82);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,8,18,.42)');
    g.fillStyle = v; g.fillRect(-PADX, -PADY, W + PADX * 2, H + PADY * 2);
  }

  /* env: {g,id,map,W,H,PADX,PADY,rng,extRng,PATH_PTS,PATH_LEN,pathPos,distToPath} */
  function paint(env) {
    // mapas novos reaproveitam o tema de um mapa parecido
    const like = env.map.like || env.id, g = env.g;
    let th = THEMES[like] || THEMES.four;
    const themed = Object.assign({}, env, { id: like });
    if (env.map.theme) th = Object.assign({}, th, env.map.theme);
    paintGround(g, themed, th);
    groundDetail(g, themed, th);
    terraces(g, env, th);
    medallions(g, env, th);
    blockedZones(g, env, th);
    waterOrnaments(g, env, th);
    road(g, themed, th);
    roadTrim(g, themed, th);
    mechanics(g, env, th);
    scenery(g, env, th);
    if (env.ponds && window.QZ_WATER) window.QZ_WATER.paint(g, env.id, env.extRng);
    const goat = env.id === 'bode' && window.QZ_GOAT;
    if (goat) {
      const solid = window.QZ_OBSTACLES ? window.QZ_OBSTACLES.build(env.id) : [];
      goat.scenery(g, Object.assign({}, env, { clear: (x, y, m) => env.distToPath(x, y) > m && Math.hypot(x - goat.BELL.x, y - goat.BELL.y) > 60 && !solid.some(o => window.QZ_OBSTACLES.distance(o, x, y) < 22) }));
    }
    gate(g, env);
    // a base domina o fim da pista: um pouco maior e com sombra longa no chão
    g.save();
    for (let i = 5; i >= 1; i--) { g.fillStyle = 'rgba(2,6,18,.07)'; g.beginPath(); g.ellipse(892 + i * 9, 318 + i * 4, 92, 34, 0, 0, TAU); g.fill(); }
    g.translate(902, 318); g.scale(1.14, 1.14); g.translate(-902, -318);
    if (goat) goat.base(g);
    else { citadel(g, themed, th); fortress(g, themed, th); }
    g.restore();
    lighting(g, env);
    // granulação fina: textura de foto em vez de cor chapada
    let n = 4321; const grain = () => (n = (n * 16807) % 2147483647) / 2147483647;
    g.globalAlpha = .5; g.fillStyle = noisePattern(g, grain); g.fillRect(-env.PADX, -env.PADY, env.W + env.PADX * 2, env.H + env.PADY * 2); g.globalAlpha = 1;
  }

  /* obstáculo demolível, desenhado centrado em (0,0) */
  const obstacleCache = {};
  function drawObstacle(ctx, kind) {
    const key = kind === 'wagon' || kind === 'crate' ? kind : 'debris';
    let c = obstacleCache[key];
    if (!c) {
      c = obstacleCache[key] = makeCanvas(192, 192);
      const g = c.getContext('2d'); g.setTransform(3, 0, 0, 3, 96, 96);
      let n = 7; const rng = () => (n = (n * 16807) % 2147483647) / 2147483647;
      const t = props(g, rng);
      if (key === 'wagon') {
        for (const x of [-13, -6, 6, 13]) t.oval(x, 9, 4.4, 3.6, '#15181d', true);
        t.block(-18, -6, 36, 14, 15, '#8a4638', '#a85a48');
        for (const x of [-13, -3, 7]) { t.rect(x, -3, 7, 7, '#1b2735'); t.rect(x + 1, -2, 2, 2, '#9fd8ff'); }
        t.rect(-18, 5, 36, 2.4, '#f2b632');
      } else if (key === 'crate') {
        t.block(-16, -4, 32, 15, 13, '#4f6b3a', '#6b8a4f');
        for (let x = -12; x < 14; x += 6) t.rect(x, -1, 2, 11, 'rgba(0,0,0,.28)');
        t.P.crate(3, -6);
      } else {
        t.shadow(0, 8, 19, 9);
        t.P.rock(-8, 4, '#8d8a85'); t.P.rock(9, 6, '#7b7873');
        t.poly([-14, 2, -2, -14, 9, -11, 14, 3, 2, 8], '#6f7b8a');
        t.poly([-2, -14, 9, -11, 3, -4, -6, -5], '#95a2b2', false);
        g.lineCap = 'round';
        for (const [a, b, c2, d] of [[-4, -6, -12, -20], [4, -5, 13, -18]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); t.line(4); g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); t.line(2, '#b5683a'); }
        t.P.rock(0, 8, '#a19d96');
      }
    }
    const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, -32, -32, 64, 64);
    ctx.imageSmoothingEnabled = s;
  }

  window.QZ_MAP_ART = { paint, drawObstacle, themes: THEMES };
})();
