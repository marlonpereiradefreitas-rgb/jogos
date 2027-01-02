/* Quarentena Z — Morro do Bode: mapa especial de homenagem.
 * Regra (sem sorteio, igual em todos os aparelhos): o Sino do Bode e o Bode Dourado.
 * Arte: cenário do morro, o curral (base), os bodes e os chefes em forma de Bode Negro.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const BELL = { x: 480, y: 310, r: 30 };
  const RULES = { bellCd: 45, chargeSpeed: 620, push: 110, bossPush: 35, goldSpeed: 74, goldEvery: 4, goldDelay: 3 };

  /* ---------------- regra ---------------- */
  const create = () => ({ cd: 0, charge: null, gold: null, goldWave: 0, goldClock: -1, rings: 0, caught: 0 });
  function reset(S) { Object.assign(S, create()); }
  /* toca o sino: o bode parte do curral e desce a trilha de volta até a entrada */
  function ring(S, env) {
    if (S.cd > 0 || S.charge || !env.active) return false;
    S.cd = RULES.bellCd; S.rings++; S.charge = { d: env.pathLen, hit: [] };
    return true;
  }
  function catchGold(S, env) {
    if (!S.gold) return false;
    const pay = 150 + 10 * env.wave; S.caught++;
    env.reward(pay, S.gold.d); S.gold = null;
    return pay;
  }
  /* env = { wave, active, zombies, pathLen, hurt(z,dmg), stun(z,s), move(z,dist), reward(coins,d) } */
  function step(S, h, env) {
    if (S.cd > 0) S.cd = Math.max(0, S.cd - h);
    if (S.charge) {
      const c = S.charge; c.d -= RULES.chargeSpeed * h;
      for (const z of env.zombies) {
        if (z.dead || z.reached || z.D.flying || c.hit.includes(z) || z.dist < c.d || z.dist > c.d + 60) continue;
        c.hit.push(z);
        const boss = z.D.boss;
        env.move(z, Math.max(0, z.dist - (boss ? RULES.bossPush : RULES.push)));
        env.stun(z, 1.2);
        env.hurt(z, 30 + 4 * env.wave + z.max * (boss ? .02 : .08));
      }
      if (c.d <= 0) S.charge = null;
    }
    // o dourado aparece nas ondas 4, 8, 12…
    if (env.active && env.wave > S.goldWave && env.wave % RULES.goldEvery === 0) { S.goldWave = env.wave; S.goldClock = RULES.goldDelay; }
    if (S.goldClock > 0) { S.goldClock -= h; if (S.goldClock <= 0) S.gold = { d: 0 }; }
    if (S.gold) { S.gold.d += RULES.goldSpeed * h; if (S.gold.d >= env.pathLen) S.gold = null; }
  }

  /* ---------------- bodes ---------------- */
  const COATS = {
    branco: ['#f2ece0', '#cfc4ae', '#8d8270', '#b9a46a', '#c98a14'],
    pardo: ['#b08a5e', '#7d5a36', '#45301c', '#c9b48a', '#d09a1c'],
    malhado: ['#e8ded0', '#9a7450', '#4a3420', '#a89468', '#b8861a'],
    guardiao: ['#f6efe0', '#d3c3a0', '#8a744c', '#e8c66a', '#e0a020'],
    dourado: ['#fff1a8', '#f0bc28', '#96660a', '#fff6cf', '#7a2a08'],
    negro: ['#3a343c', '#1a161e', '#08060a', '#b9a88a', '#ff2a14']
  };
  /* bode de perfil olhando para +x, patas em (0,0). o = {coat, t, run, horns, glow} */
  function goat(g, o) {
    const [hi, mid, lo, horn, iris] = COATS[o.coat] || COATS.pardo, t = o.t || 0, run = o.run ? 1 : 0;
    const gr = (y0, y1, c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
    const blob = (fn, f) => { g.beginPath(); fn(); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = .5; g.strokeStyle = 'rgba(10,6,4,.45)'; g.stroke(); };
    const path = (pts, w, c) => { g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); };
    g.save(); g.lineJoin = 'round';
    if (o.glow) { const q = g.createRadialGradient(0, -14, 2, 0, -14, 34); q.addColorStop(0, o.glow + 'aa'); q.addColorStop(1, o.glow + '00'); g.fillStyle = q; g.beginPath(); g.arc(0, -14, 34, 0, TAU); g.fill(); }
    const sh = g.createRadialGradient(0, 0, 1, 0, 0, 18); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, .3); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); g.restore();
    const bob = run ? Math.abs(Math.sin(t * 11)) * 2.4 : Math.sin(t * 2.2) * .35;
    g.translate(0, -bob);
    const leg = (x, ph, col) => {
      const s = run ? Math.sin(t * 11 + ph) : 0, fx = x + s * 5, fy = bob - (run ? Math.max(0, Math.cos(t * 11 + ph)) * 3 : 0);
      path([x, -12, x + s * 2 - 1.6, -6, fx, fy - 2], 3, col);
      blob(() => { g.moveTo(fx - 1.8, fy - 2.6); g.lineTo(fx + 1.8, fy - 2.6); g.lineTo(fx + 2.4, fy); g.lineTo(fx - 1.8, fy); }, '#241a10');
    };
    leg(-7, 2.4, lo); leg(8, .4, lo);
    // corpo peludo e rabo
    blob(() => { g.moveTo(-11, -20); g.quadraticCurveTo(-16, -25 - Math.sin(t * 5) * .8, -14.5, -27); g.quadraticCurveTo(-11, -24, -9, -22); }, mid);
    const body = () => { g.moveTo(-12, -20); g.bezierCurveTo(-8, -25, 4, -23, 11, -24); g.bezierCurveTo(16, -20, 14, -11, 8, -9); g.bezierCurveTo(1, -8, -6, -9, -10, -10); g.bezierCurveTo(-14, -13, -14, -18, -12, -20); };
    blob(body, gr(-25, -8, [hi, mid, lo]));
    for (let i = 0; i < 24; i++) { const x = -11 + (i * 7.3) % 23, y = -21 + (i * 4.7) % 11; path([x, y, x - 1, y + 1.6, x - 2.2, y + 2.6], .6, i % 3 ? 'rgba(0,0,0,.24)' : 'rgba(255,255,255,.3)'); }
    if (o.coat === 'malhado') blob(() => { g.ellipse(-2, -17, 5.5, 4, .3, 0, TAU); }, mid);
    leg(-9.5, 0, mid); leg(5.5, 3.6, mid);
    // pescoço e cabeça
    const dip = o.charge ? 5 : 0;
    blob(() => { g.moveTo(6, -23); g.quadraticCurveTo(11, -31 + dip, 15, -32 + dip); g.lineTo(19, -27 + dip); g.quadraticCurveTo(15, -20, 13, -15); }, gr(-32, -15, [hi, mid]));
    g.save(); g.translate(17, -30 + dip); g.rotate((o.charge ? .55 : 0) + (run ? 0 : Math.sin(t * 1.3) * .06));
    blob(() => { g.moveTo(-1.6, -2); g.quadraticCurveTo(-7, -4, -8, -.5); g.quadraticCurveTo(-5, .8, -1, .6); }, mid);   // orelha de trás
    blob(() => { g.moveTo(-4, -3); g.bezierCurveTo(-1, -7, 4, -5, 6, -3); g.quadraticCurveTo(10, -.4, 11, 2.4); g.quadraticCurveTo(10, 5, 7.6, 4.8); g.quadraticCurveTo(3, 4.4, -1, 3.6); g.quadraticCurveTo(-5, 2, -4, -3); }, gr(-6, 5, [hi, mid]));
    blob(() => { g.moveTo(2.4, 4); g.quadraticCurveTo(4.6, 9, 2.4, 13 + Math.sin(t * 3)); g.quadraticCurveTo(1.6, 8.4, -.4, 4); }, lo);   // barba
    g.fillStyle = '#1a0e08'; g.beginPath(); g.ellipse(9.4, 2, .8, .6, 0, 0, TAU); g.fill();
    path([7, 3.6, 8.6, 4, 10, 3.4], .6, 'rgba(20,8,6,.7)');
    // olho de bode: pupila deitada
    g.fillStyle = iris; g.beginPath(); g.ellipse(2, -1.6, 1.7, 1.3, 0, 0, TAU); g.fill();
    g.fillStyle = '#0c0604'; g.fillRect(.8, -2.05, 2.4, .85);
    const big = o.horns || 1;
    for (const [dx, col] of [[2.2, lo], [0, horn]]) {
      g.beginPath(); g.moveTo(-1 + dx, -4.4); g.bezierCurveTo(-3 + dx, -4 - 9 * big, -11 * big + dx, -6 - 8 * big, -10 * big + dx, 1 - 3 * big);
      g.bezierCurveTo(-8.4 * big + dx, -3 - 5 * big, -4 + dx, -3.4 - 5 * big, 2 + dx, -4.6); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = .5; g.strokeStyle = 'rgba(10,6,4,.55)'; g.stroke();
    }
    for (let i = 1; i < 5; i++) path([-1.6 * i * big, -9.4 * big + i * .9, -1.6 * i * big - .4, -8 * big + i, -1.6 * i * big - .8, -6.6 * big + i * 1.1], .5, 'rgba(0,0,0,.4)');
    blob(() => { g.moveTo(-1.4, -2.6); g.quadraticCurveTo(-7.6, -2.4, -8.2, 2.4); g.quadraticCurveTo(-4, 2, -.4, .4); }, mid);   // orelha da frente
    g.restore();
    if (o.bell) { g.fillStyle = '#d9a82a'; g.beginPath(); g.moveTo(11.4, -17); g.quadraticCurveTo(15, -21, 17.6, -16); g.lineTo(18.6, -13.4); g.lineTo(10.8, -14.4); g.closePath(); g.fill(); g.lineWidth = .6; g.strokeStyle = '#5a3c06'; g.stroke(); }
    g.restore();
  }

  /* ---------------- cenário (pintado uma vez) ---------------- */
  function scenery(g, env) {
    const rng = env.rng, r = (a, b) => a + rng() * (b - a);
    const shadow = (x, y, rx, ry, a) => { g.fillStyle = 'rgba(0,0,0,' + (a || .3) + ')'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    const poly = (pts, f, s) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); if (s !== false) { g.lineWidth = 1; g.strokeStyle = 'rgba(24,16,8,.6)'; g.stroke(); } };
    const rock = (x, y, s) => { shadow(x + s * .3, y + s * .45, s * 1.1, s * .45); poly([[x - s, y + s * .35], [x - s * .6, y - s * .55], [x + s * .1, y - s * .8], [x + s * .8, y - s * .3], [x + s, y + s * .4]], '#8c8478'); poly([[x - s * .6, y - s * .55], [x + s * .1, y - s * .8], [x + s * .8, y - s * .3], [x, y - s * .1]], '#b3ac9e', false); poly([[x, y - s * .1], [x + s * .8, y - s * .3], [x + s, y + s * .4], [x + s * .2, y + s * .42]], '#6a6358', false); };
    const grass = (x, y) => { g.strokeStyle = rng() < .5 ? '#a9bc54' : '#4f6424'; g.lineWidth = 1; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 1.4, y); g.quadraticCurveTo(x + i * 2, y - 4, x + i * 2.8, y - r(5, 8)); g.stroke(); } };
    const flower = (x, y, c) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 1.5, 1.3, 0, TAU); g.fill(); } g.fillStyle = '#6a4a08'; g.fillRect(x - .7, y - .7, 1.4, 1.4); };
    const free = (x, y, m) => env.clear(x, y, m);
    // relva, flores e pedras soltas
    for (let i = 0; i < 420; i++) { const x = r(-env.PADX, env.W + env.PADX), y = r(-env.PADY, env.H + env.PADY); if (free(x, y, 30)) grass(x, y); }
    for (let i = 0; i < 150; i++) { const x = r(0, env.W), y = r(0, env.H); if (free(x, y, 34)) flower(x, y, ['#f4e04a', '#f6f1e6', '#d97ae0'][i % 3]); }
    for (let i = 0; i < 34; i++) { const x = r(0, env.W), y = r(0, env.H); if (free(x, y, 40)) rock(x, y, r(4, 9)); }
    // paredões de montanha nas bordas de cima e de baixo
    const ridge = (y0, dir) => {
      for (let x = -env.PADX - 40; x < env.W + env.PADX; x += 58) {
        const h = r(40, 74), w = r(46, 66), y = y0 + dir * r(0, 10);
        shadow(x + w * .7, y + 6, w * .8, 10, .28);
        poly([[x, y], [x + w * .46, y - h], [x + w * 1.1, y]], '#6f665a'); poly([[x + w * .46, y - h], [x + w * 1.1, y], [x + w * .62, y]], '#524a40', false);
        poly([[x + w * .3, y - h * .66], [x + w * .46, y - h], [x + w * .68, y - h * .62], [x + w * .55, y - h * .68], [x + w * .45, y - h * .56], [x + w * .38, y - h * .7]], '#f3f1ea', false);
      }
    };
    ridge(12, 1); ridge(env.H + 74, -1);
    // cercas de madeira
    const fence = (x0, y0, x1, y1) => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 22));
      for (const dy of [-11, -5]) { g.strokeStyle = '#3a2410'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x0, y0 + dy); g.lineTo(x1, y1 + dy); g.stroke(); g.strokeStyle = '#a4743e'; g.lineWidth = 2; g.stroke(); }
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; shadow(x + 3, y + 1, 5, 2); poly([[x - 2.4, y], [x - 2.4, y - 15], [x, y - 18], [x + 2.4, y - 15], [x + 2.4, y]], '#8a5c2c'); }
    };
    for (const f of [[30, 210, 122, 210], [30, 210, 30, 410], [30, 410, 122, 410], [215, 70, 405, 70], [560, 70, 740, 70], [575, 590, 735, 590], [225, 615, 300, 615], [690, 255, 730, 255]]) if (free((f[0] + f[2]) / 2, (f[1] + f[3]) / 2, 26)) fence(f[0], f[1], f[2], f[3]);
    // fardos de feno e latões de leite
    const hay = (x, y) => { shadow(x + 4, y + 8, 15, 5); g.fillStyle = '#d9b14a'; g.strokeStyle = '#6a4a10'; g.lineWidth = 1; g.beginPath(); g.rect(x - 12, y - 7, 21, 14); g.fill(); g.stroke(); g.fillStyle = '#efd077'; g.beginPath(); g.ellipse(x + 9, y, 5, 7, 0, 0, TAU); g.fill(); g.stroke(); for (let i = 0; i < 16; i++) { g.strokeStyle = i % 2 ? '#f6e29a' : '#a8812a'; g.beginPath(); const px = x - 11 + rng() * 18, py = y - 6 + rng() * 12; g.moveTo(px, py); g.lineTo(px + 4, py - 1); g.stroke(); } g.strokeStyle = '#8a3a1a'; for (const d of [-5, 3]) { g.beginPath(); g.moveTo(x + d, y - 7); g.lineTo(x + d, y + 7); g.stroke(); } };
    const can = (x, y) => { shadow(x + 3, y + 8, 8, 3); poly([[x - 5, y + 8], [x - 5, y - 3], [x - 3, y - 6], [x - 3, y - 9], [x + 3, y - 9], [x + 3, y - 6], [x + 5, y - 3], [x + 5, y + 8]], '#aab4bc'); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 3.4, y - 2, 1.6, 8); };
    for (const [x, y] of [[62, 250], [92, 262], [74, 274], [250, 55], [720, 560], [100, 560]]) if (free(x, y, 24)) hay(x, y);
    for (const [x, y] of [[62, 360], [76, 368], [600, 52], [640, 598]]) if (free(x, y, 24)) can(x, y);
    // penhascos onde a torre enxerga longe
    for (const [x, y] of env.map.pads) {
      shadow(x + 7, y + 17, 38, 14, .38);
      poly([[x - 33, y + 2], [x - 28, y + 16], [x - 10, y + 23], [x + 16, y + 21], [x + 32, y + 10], [x + 33, y - 2], [x + 20, y + 8], [x - 20, y + 10]], '#5f574a');
      for (let i = -24; i <= 24; i += 12) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + i, y + 8); g.lineTo(x + i + r(-3, 3), y + 20); g.stroke(); }
      poly([[x - 33, y + 2], [x - 26, y - 14], [x - 6, y - 21], [x + 18, y - 18], [x + 33, y - 2], [x + 20, y + 10], [x - 4, y + 13], [x - 22, y + 10]], '#a49c8c');
      poly([[x - 24, y - 2], [x - 18, y - 12], [x - 3, y - 16], [x + 15, y - 13], [x + 24, y - 2], [x + 12, y + 6], [x - 10, y + 7]], '#b9b2a2', false);
      for (const d of [-27, 25]) grass(x + d, y + 2);
    }
    // placa de boas-vindas
    const sx = 300, sy = 600;
    shadow(sx + 6, sy + 16, 78, 8);
    for (const d of [-56, 56]) poly([[sx + d - 4, sy + 16], [sx + d - 4, sy - 6], [sx + d + 4, sy - 6], [sx + d + 4, sy + 16]], '#6a4420');
    poly([[sx - 72, sy - 18], [sx + 72, sy - 18], [sx + 78, sy - 5], [sx + 72, sy + 8], [sx - 72, sy + 8], [sx - 78, sy - 5]], '#9a6a34');
    g.fillStyle = '#fff0cc'; g.font = 'bold 15px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MORRO DO BODE', sx, sy - 5);
    // o sino: base de pedra e armação (o sino em si balança por cima)
    const { x, y } = BELL;
    shadow(x + 8, y + 16, 40, 14, .4);
    g.fillStyle = '#7d766a'; g.beginPath(); g.ellipse(x, y + 10, 33, 16, 0, 0, TAU); g.fill(); g.strokeStyle = '#2c261c'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#a8a192'; g.beginPath(); g.ellipse(x, y + 7, 27, 12.5, 0, 0, TAU); g.fill();
    for (const d of [-19, 19]) poly([[x + d - 3.5, y + 9], [x + d - 3, y - 34], [x + d + 3, y - 34], [x + d + 3.5, y + 9]], '#7a4c22');
    poly([[x - 28, y - 34], [x, y - 50], [x + 28, y - 34], [x + 23, y - 31], [x, y - 43], [x - 23, y - 31]], '#8a2f24');
    poly([[x - 22, y - 34], [x + 22, y - 34], [x + 22, y - 29], [x - 22, y - 29]], '#6a4420');
  }

  /* o curral que a horda quer invadir: celeiro com chifres e a estátua do Bode */
  function base(g) {
    const poly = (pts, f) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = f; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#2a1408'; g.stroke(); };
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(902, 344, 78, 22, 0, 0, TAU); g.fill();
    poly([[846, 338], [846, 278], [902, 250], [958, 278], [958, 338]], '#9a3a2a');
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; for (let x = 854; x < 956; x += 9) { g.beginPath(); g.moveTo(x, 278); g.lineTo(x, 338); g.stroke(); }
    poly([[836, 282], [902, 240], [968, 282], [960, 288], [902, 252], [844, 288]], '#4a3a34');
    poly([[882, 338], [882, 300], [902, 290], [922, 300], [922, 338]], '#3a1c10');
    g.strokeStyle = '#d9b27a'; g.lineWidth = 2.4; for (const [a, b] of [[882, 922], [922, 882]]) { g.beginPath(); g.moveTo(a, 303); g.lineTo(b, 336); g.stroke(); }
    // grandes chifres sobre o telhado
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(902 + s * 5, 248); g.bezierCurveTo(902 + s * 14, 208, 902 + s * 52, 208, 902 + s * 50, 240); g.bezierCurveTo(902 + s * 40, 222, 902 + s * 22, 226, 902 + s * 14, 250); g.closePath(); const q = g.createLinearGradient(902, 248, 902 + s * 50, 212); q.addColorStop(0, '#8a744c'); q.addColorStop(1, '#f4e8c8'); g.fillStyle = q; g.fill(); g.strokeStyle = '#3a2a10'; g.lineWidth = 1.4; g.stroke(); }
    // pedestal e estátua
    poly([[872, 250], [880, 232], [924, 232], [932, 250]], '#8c8478');
    g.save(); g.translate(902, 233); g.scale(1.15, 1.15); goat(g, { coat: 'dourado', t: 0, horns: 1.3 }); g.restore();
  }

  /* ---------------- o que se mexe ---------------- */
  // o rebanho é pintado uma vez por pose e depois só copiado
  const GRAZE = {};
  function grazing(coat, f) {
    const k = coat + f;
    if (!GRAZE[k]) {
      const c = GRAZE[k] = document.createElement('canvas'); c.width = 96; c.height = 104;
      const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 48, 92); goat(g, { coat, t: f / 4, run: false });
    }
    return GRAZE[k];
  }
  const HERD = [[70, 330, 'branco', 1], [96, 385, 'pardo', -1], [330, 60, 'malhado', 1], [660, 600, 'branco', -1], [905, 520, 'pardo', -1]];
  function live(g, S, t, active) {
    // rebanho pastando
    for (let i = 0; i < HERD.length; i++) {
      const [x, y, coat, face] = HERD[i], walk = Math.sin(t * .23 + i * 2.1), dx = walk * 16, moving = Math.abs(Math.cos(t * .23 + i * 2.1)) > .55;
      g.save(); g.translate(x + dx, y); g.scale((moving ? (Math.cos(t * .23 + i * 2.1) > 0 ? 1 : -1) : face) * .8, .8);
      g.drawImage(grazing(coat, Math.floor((t * .55 + i) * 4) % 12), -24, -46, 48, 52); g.restore();
    }
    // o sino
    const { x, y } = BELL, ready = S.cd <= 0 && !S.charge, swing = S.charge ? Math.sin(t * 16) * .5 : ready && active ? Math.sin(t * 3) * .16 : 0;
    if (ready && active) { const k = .5 + .5 * Math.sin(t * 4); g.strokeStyle = 'rgba(255,214,90,' + (.35 + .45 * k) + ')'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(x, y + 9, 36 + k * 4, 18 + k * 2, 0, 0, TAU); g.stroke(); }
    g.save(); g.translate(x, y - 29); g.rotate(swing);
    const q = g.createLinearGradient(-13, 0, 13, 0); q.addColorStop(0, '#7a5208'); q.addColorStop(.4, '#ffdf7a'); q.addColorStop(1, '#6a4404');
    g.fillStyle = q; g.strokeStyle = '#3a2404'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-5, 2); g.bezierCurveTo(-10, 5, -9, 18, -14, 23); g.lineTo(14, 23); g.bezierCurveTo(9, 18, 10, 5, 5, 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#4a3008'; g.beginPath(); g.arc(0, 25, 3.4, 0, TAU); g.fill();
    g.restore();
    g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const label = ready ? (active ? 'TOQUE O SINO!' : 'SINO PRONTO') : S.charge ? 'LÁ VAI O BODE!' : Math.ceil(S.cd) + ' s';
    const w = g.measureText(label).width + 12;
    g.fillStyle = 'rgba(12,8,4,.78)'; g.fillRect(x - w / 2, y + 22, w, 15); g.fillStyle = ready ? '#ffd65a' : '#d8cdb8'; g.fillText(label, x, y + 30);
  }
  function gold(g, S, t, pos) {
    if (S.gold) {
      const p = pos(S.gold.d);
      g.save(); g.translate(p.x, p.y + 6); g.scale(Math.cos(p.a) >= 0 ? 1.1 : -1.1, 1.1); goat(g, { coat: 'dourado', t, run: true, glow: '#ffd23f' }); g.restore();
      for (let i = 0; i < 5; i++) { const k = (t * 1.4 + i / 5) % 1; g.fillStyle = 'rgba(255,230,120,' + (1 - k) + ')'; g.beginPath(); g.arc(p.x + Math.sin(i * 4.1) * 18, p.y - 10 - k * 26, 1.8 * (1 - k) + .6, 0, TAU); g.fill(); }
      g.fillStyle = '#ffd65a'; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 3; g.font = 'bold 12px system-ui'; g.strokeText('TOQUE!', p.x, p.y - 44); g.fillText('TOQUE!', p.x, p.y - 44);
    }
  }
  /* o atropelo é desenhado por cima da horda */
  function charge(g, S, t, pos) {
    if (!S.charge) return;
    const p = pos(Math.max(0, S.charge.d)), face = Math.cos(p.a) >= 0 ? -1 : 1;   // anda contra o sentido da trilha
    for (let i = 0; i < 12; i++) { const back = pos(Math.max(0, S.charge.d + 12 + i * 9)); g.fillStyle = 'rgba(196,170,130,' + (.5 - i * .038) + ')'; g.beginPath(); g.arc(back.x + Math.sin(i * 3 + t * 9) * 9, back.y + Math.cos(i * 2) * 6, 5 + i * 1.2, 0, TAU); g.fill(); }
    g.save(); g.translate(p.x, p.y + 12); g.scale(face * 2.3, 2.3); goat(g, { coat: 'guardiao', t: t * 1.4, run: true, charge: true, horns: 1.35, bell: true, glow: '#ffe9a0' }); g.restore();
  }
  /* chefes deste mapa: o Bode Negro (o chamador já posiciona, vira e escala) */
  function boss(g, z, t) { g.save(); g.scale(1.15, 1.15); goat(g, { coat: 'negro', t: t + z.phase, run: !(z.stunT > 0) && z.cur > .1, horns: 1.5, glow: '#c0101a' }); g.restore(); }

  const api = { BELL, RULES, create, reset, ring, catchGold, step, goat, scenery, base, live, gold, charge, boss };
  root.QZ_GOAT = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
