/* Quarentena Z — águas do mapa: onde a fera da água do Domador pode viver. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  /* lagos cavados em mapas sem água própria: [x, y, raio x, raio y] (fora da pista e das construções) */
  const PONDS = {bode:[[702,100,56,38],[92,560,56,38]],four:[[470,310,56,38],[230,310,56,38]],forest:[[160,270,56,38],[390,170,56,38]],industrial:[[460,320,56,38],[700,530,56,38]],metro:[[130,390,56,38],[750,470,56,38]],highway:[[290,320,56,38],[90,180,42,28]],suburbio:[[390,540,56,38],[140,380,56,38]],ferrovia:[[280,400,56,38],[600,210,48,32]],espiral:[[400,420,56,38],[530,210,48,32]],cruzamento:[[600,430,56,38],[180,540,56,38]],zigzag:[[100,360,42,28],[420,120,48,32]],aneis:[[110,250,48,32],[300,540,56,38]],laboratorio:[[260,450,48,32],[510,160,48,32]],labirinto:[[440,170,56,38],[320,480,56,38]],bifurcacao:[[440,300,56,38],[710,230,56,38]],fenda:[[530,410,56,38],[100,240,56,38]],lagogelado:[[680,510,56,38],[110,200,48,32]],usina:[[150,390,56,38],[650,250,56,38]],represa:[[730,260,48,32],[400,540,48,32]],nevoa:[[450,540,56,38],[190,540,56,38]],apagao:[[400,460,56,38],[640,460,56,38]],garimpo:[[180,130,56,38],[270,450,48,32]],tridente:[[540,470,56,38],[540,170,56,38]],valeperdido:[[540,110,56,38],[170,490,56,38]],coracao:[[530,320,48,32],[110,190,48,32]]};
  const DRY = ['cratera', 'lunar'];   // lava e lua: sem água

  const ponds = id => (PONDS[id] || []).map(([x, y, rx, ry]) => ({ k: 'e', x, y, rx, ry }));
  function bodies(id, map) {
    if (DRY.includes(id)) return [];
    const own = ((map && map.blocked) || []).map(([x, y, w, h]) => ({ k: 'r', x, y, w, h }));
    return own.concat(ponds(id));
  }
  /* ponto dentro da água mais próximo de (px,py); a fera nunca sai disto */
  function clamp(b, px, py) {
    if (b.k === 'r') {
      const m = Math.min(28, b.w * .3), n = Math.min(28, b.h * .3);
      return { x: Math.max(b.x + m, Math.min(b.x + b.w - m, px)), y: Math.max(b.y + n, Math.min(b.y + b.h - n, py)) };
    }
    const dx = (px - b.x) / (b.rx * .6), dy = (py - b.y) / (b.ry * .55), l = Math.hypot(dx, dy);
    return l <= 1 ? { x: px, y: py } : { x: b.x + dx / l * b.rx * .6, y: b.y + dy / l * b.ry * .55 };
  }
  /* distância de (px,py) até a margem */
  function gap(b, px, py) {
    if (b.k === 'r') return Math.hypot(Math.max(b.x - px, 0, px - b.x - b.w), Math.max(b.y - py, 0, py - b.y - b.h));
    return Math.max(0, Math.hypot(px - b.x, (py - b.y) * b.rx / b.ry) - b.rx);
  }
  function nearest(id, map, px, py, max) {
    let best = null, bd = max;
    for (const b of bodies(id, map)) { const d = gap(b, px, py); if (d <= bd) { bd = d; best = b; } }
    return best;
  }
  /* a torre não é construída em cima de um lago */
  const covers = (id, px, py, r) => ponds(id).some(b => ((px - b.x) / (b.rx + r)) ** 2 + ((py - b.y) / (b.ry + r)) ** 2 < 1);

  function paint(g, id, rng) {
    const ice = id === 'artico' || id === 'lagogelado', bog = id === 'pantano' || id === 'nevoa';
    const [hi, mid, deep, rim] = ice ? ['#d8f6ff', '#4aa0cc', '#15486c', '#d6e6f0'] : bog ? ['#b7d96a', '#4f7a34', '#1e3a1c', '#6f6a4c'] : ['#8fe0ff', '#1f86c4', '#0a3a62', '#9a9488'];
    for (const b of ponds(id)) {
      const e = (dx, dy, rx, ry) => { g.beginPath(); g.ellipse(b.x + dx, b.y + dy, rx, ry, 0, 0, TAU); };
      g.fillStyle = 'rgba(0,0,0,.3)'; e(4, 7, b.rx + 7, b.ry + 6); g.fill();
      g.fillStyle = rim; e(0, 0, b.rx + 6, b.ry + 5); g.fill(); g.strokeStyle = '#0d1018'; g.lineWidth = 1.5; g.stroke();
      const gr = g.createRadialGradient(b.x - b.rx * .3, b.y - b.ry * .2, 4, b.x, b.y, b.rx);
      gr.addColorStop(0, hi); gr.addColorStop(.45, mid); gr.addColorStop(1, deep);
      g.save(); e(0, 0, b.rx, b.ry); g.fillStyle = '#0d1822'; g.fill(); g.clip(); g.fillStyle = gr; e(0, 7, b.rx, b.ry); g.fill(); g.restore();
      for (let i = 0, n = Math.round((b.rx + b.ry) / 5.4); i < n; i++) {
        const a = i / n * TAU, r = 3 + rng() * 3, x = b.x + Math.cos(a) * (b.rx + 4), y = b.y + Math.sin(a) * (b.ry + 3.5);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 1, y + 2, r, r * .75, 0, 0, TAU); g.fill();
        g.fillStyle = i % 3 ? rim : '#c9c2b0'; g.beginPath(); g.ellipse(x, y, r, r * .75, 0, 0, TAU); g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) { const x = b.x + (rng() - .5) * b.rx * 1.3, y = b.y + (rng() - .4) * b.ry, l = 6 + rng() * 10; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); }
      if (!ice) for (let i = 0; i < 3; i++) { const x = b.x + (i - 1) * b.rx * .55, y = b.y + b.ry * (i === 1 ? .55 : .2); g.fillStyle = '#3f8a3c'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 6, .5, TAU - .1); g.closePath(); g.fill(); g.strokeStyle = '#163a16'; g.lineWidth = 1; g.stroke(); }
    }
  }
  const api = { PONDS, DRY, ponds, bodies, clamp, gap, nearest, covers, paint };
  root.QZ_WATER = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
