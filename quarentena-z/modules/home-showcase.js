/* Quarentena Z — vitrine animada da tela inicial: uma ilha defendida pelas torres do jogo. */
(function () {
  'use strict';
  const W = 440, H = 250, TAU = Math.PI * 2;
  const TOWERS = [
    { key: 'sniper', x: 92, y: 80, tier: 3 }, { key: 'tesla', x: 222, y: 92, tier: 4 }, { key: 'mortar', x: 346, y: 78, tier: 2 },
    { key: 'ice', x: 76, y: 190, tier: 2 }, { key: 'gunner', x: 188, y: 196, tier: 3 }, { key: 'flame', x: 300, y: 192, tier: 3 }
  ];
  const ACCENT = { sniper: '#38bdf8', tesla: '#38bdf8', mortar: '#f59e0b', ice: '#7dd3fc', gunner: '#84cc16', flame: '#f97316' };
  const zombies = [];
  const shots = [];
  let canvas = null, g = null, last = 0, t = 0;

  const roadY = x => 136 + Math.sin(x / 62) * 13;
  function spawn(i) { return { x: W + 6 + i * 52, hp: 1, hit: 0, ph: i * 1.7, spd: 17 + (i % 3) * 3, big: i % 4 === 3 }; }
  for (let i = 0; i < 6; i++) zombies.push(Object.assign(spawn(i), { x: 140 + i * 62 }));

  function ground() {
    const island = (dy, c) => {
      g.fillStyle = c; g.beginPath();
      g.moveTo(34, 44 + dy);
      g.bezierCurveTo(130, 20 + dy, 300, 24 + dy, 404, 42 + dy);
      g.bezierCurveTo(446, 74 + dy, 444, 178 + dy, 400, 214 + dy);
      g.bezierCurveTo(300, 240 + dy, 130, 238 + dy, 40, 214 + dy);
      g.bezierCurveTo(-4, 176 + dy, -2, 78 + dy, 34, 44 + dy);
      g.fill();
    };
    island(20, 'rgba(0,0,0,.38)');
    island(12, '#4a3220');
    island(6, '#6b4a2c');
    island(0, '#4f9a3a');
    g.save(); island(0, '#4f9a3a'); g.clip();
    const gr = g.createLinearGradient(0, 30, W, H);
    gr.addColorStop(0, 'rgba(255,240,170,.35)'); gr.addColorStop(1, 'rgba(0,40,30,.4)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#2f6a26'; g.lineWidth = 1.2;
    for (let i = 0; i < 90; i++) {
      const x = (i * 97) % W, y = 34 + (i * 53) % 196;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y - 4); g.moveTo(x, y); g.lineTo(x + 2, y - 5); g.stroke();
    }
    const road = (w, c, dy) => {
      g.strokeStyle = c; g.lineWidth = w; g.beginPath();
      for (let x = -20; x <= W + 20; x += 10) g[x < -10 ? 'moveTo' : 'lineTo'](x, roadY(x) + (dy || 0));
      g.stroke();
    };
    g.lineCap = 'round'; g.lineJoin = 'round';
    road(44, 'rgba(0,0,0,.25)', 3); road(40, '#6e4f30'); road(32, '#b58a56'); road(18, '#c39a64');
    g.restore();
  }

  function zombie(z) {
    const s = z.big ? 1.25 : .95, y = roadY(z.x) + 6, step = Math.sin(t * 7 + z.ph);
    const look = z.big ? { skin: '#7a4a6a', cloth: '#4a2a3a', pants: '#241a24' } : { skin: '#7fa05a', cloth: '#5b4a3b', pants: '#3b3f4a' };
    g.save(); g.translate(z.x, y); g.scale(-s, s); // andam para a esquerda
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 1, 9, 4, 0, 0, TAU); g.fill();
    g.translate(0, -Math.abs(step) * 1.4);
    if (z.hit > 0) g.filter = 'brightness(2.2)';
    if (window.QZ_ZOMBIE_ART) window.QZ_ZOMBIE_ART.paint(g, z.big ? 'brute' : 'common', look, step * 2.4, step, 0);
    g.restore();
  }

  function frame(dt) {
    t += dt;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ground();
    for (let i = 0; i < zombies.length; i++) {
      const z = zombies[i];
      z.x -= z.spd * dt; z.hit -= dt;
      if (z.x < -14 || z.hp <= 0) Object.assign(z, spawn(0), { x: Math.max(W + 10, ...zombies.map(o => o.x + 46)), ph: z.ph, big: z.big, spd: z.spd });
    }
    for (const tw of TOWERS) {
      let best = null, bd = 190;
      for (const z of zombies) { const d = Math.hypot(z.x - tw.x, roadY(z.x) - tw.y); if (d < bd && z.x < W - 8) { bd = d; best = z; } }
      const target = best ? Math.atan2((roadY(best.x) - 8 - tw.y) / .74, best.x - tw.x) : .6;
      const cur = tw.ang === undefined ? target : tw.ang;
      tw.ang = cur + Math.atan2(Math.sin(target - cur), Math.cos(target - cur)) * Math.min(1, dt * 9);
      tw.cd = (tw.cd === undefined ? Math.random() : tw.cd) - dt;
      tw.rec = Math.max(0, (tw.rec || 0) - dt * 4);
      if (best && tw.cd <= 0) {
        tw.cd = tw.key === 'sniper' || tw.key === 'mortar' ? 1.5 : tw.key === 'gunner' || tw.key === 'flame' ? .28 : .9;
        tw.rec = 1; best.hit = .08; best.hp -= tw.key === 'sniper' || tw.key === 'mortar' ? .5 : .12;
        shots.push({ x0: tw.x, y0: tw.y - 16, x1: best.x, y1: roadY(best.x) - 8, life: .12, c: tw.key === 'tesla' ? '#8fe6ff' : tw.key === 'ice' ? '#dff5ff' : tw.key === 'flame' ? '#ff8a2a' : '#ffe27a', zig: tw.key === 'tesla', w: tw.key === 'flame' ? 5 : 2 });
      }
    }
    // pinta tudo de trás para a frente
    const list = [];
    for (const tw of TOWERS) list.push({ y: tw.y, fn: () => {
      g.save(); g.translate(tw.x, tw.y); g.scale(1.3, 1.3);
      window.QZ_TOWER_ART.draw(g, { key: tw.key, ang: tw.ang, rec: tw.rec, lvl: Math.min(4, tw.tier + 1), spec: -1, tm: t, tw: 0, tier: tw.tier, ac: ACCENT[tw.key], band: '#e0b84a' });
      g.restore();
    } });
    for (const z of zombies) if (z.x < W - 4 && z.x > 2) list.push({ y: roadY(z.x), fn: () => zombie(z) });
    list.sort((a, b) => a.y - b.y);
    for (const o of list) o.fn();
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.life -= dt;
      if (s.life <= 0) { shots.splice(i, 1); continue; }
      g.strokeStyle = s.c; g.lineWidth = s.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x0, s.y0);
      if (s.zig) g.lineTo((s.x0 + s.x1) / 2 + 9, (s.y0 + s.y1) / 2 - 7);
      g.lineTo(s.x1, s.y1); g.stroke();
      g.fillStyle = s.c; g.beginPath(); g.arc(s.x1, s.y1, 3.5, 0, TAU); g.fill();
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 32) return; // ~30 quadros por segundo
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!canvas.offsetParent || !document.body.classList.contains('menu-mode') || document.hidden) return;
    frame(dt);
  }

  function start() {
    canvas = document.getElementById('homeShowcase');
    if (!canvas || !window.QZ_TOWER_ART) return;
    g = canvas.getContext('2d');
    requestAnimationFrame(loop);
  }
  start();
})();
