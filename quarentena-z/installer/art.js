/* Gera a arte do instalador (installer/art/<escala>/*.jpg) com os próprios desenhos do jogo.
 * Só é preciso rodar quando a arte mudar (o resultado vai para o repositório):
 *   node installer/art.js <pasta-com-as-fontes>
 * Precisa do Playwright e das fontes Black Ops One e Rajdhani (pacotes @fontsource, licença OFL). */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }

const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'art');
const FONTS = process.argv[2];
const L = require('./layout.json');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(d); });
});

/* ---------- roda dentro da página do jogo ---------- */
function stage(L) {
  const TAU = Math.PI * 2, W = L.w, H = L.h;
  const LOOK = { skin: '#8fa37a', cloth: '#3a2c3a', pants: '#232733' };
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const K = window.devicePixelRatio;
  document.body.innerHTML = '';
  document.body.className = '';
  document.documentElement.style.cssText = document.body.style.cssText = 'margin:0;padding:0;overflow:hidden;background:#000';
  const root = document.createElement('div');
  root.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;z-index:2147483647;font-family:Raj,sans-serif;color:#e8eef7`;
  document.body.appendChild(root);
  const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; cv.style.cssText = `width:${W}px;height:${H}px;display:block`;
  const g = cv.getContext('2d');
  const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;inset:0';
  root.append(cv, ui);

  const glow = (x, y, r, c0) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };

  function sky(pal) {
    seed = 91;
    const gr = g.createLinearGradient(0, 0, 0, L.panelY);
    pal.sky.forEach((c, i) => gr.addColorStop(i / (pal.sky.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(255,240,220,${.12 + rnd() * .5})`; g.fillRect(rnd() * W, rnd() * 220, 1.3, 1.3); }
    const [mx, my, mr] = pal.moon;
    glow(mx, my, mr * 3, pal.halo);
    const m = g.createRadialGradient(mx - mr * .4, my - mr * .4, mr * .1, mx, my, mr);
    m.addColorStop(0, pal.disc[0]); m.addColorStop(.55, pal.disc[1]); m.addColorStop(1, pal.disc[2]);
    g.fillStyle = m; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
    for (let i = 0; i < 20; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * mr * .82; g.fillStyle = `rgba(80,12,8,${.1 + rnd() * .18})`; g.beginPath(); g.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, rnd() * mr * .14, 0, TAU); g.fill(); }
    for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(6,10,18,${.16 + rnd() * .22})`; g.beginPath(); g.ellipse(rnd() * W, 60 + rnd() * 180, 50 + rnd() * 160, 3 + rnd() * 9, 0, 0, TAU); g.fill(); }
  }
  function city(base, color, minH, maxH, lit) {
    let x = -20;
    while (x < W + 20) {
      const bw = 28 + rnd() * 56, bh = minH + rnd() * (maxH - minH);
      g.fillStyle = color; g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - bh);
      if (rnd() < .45) { g.lineTo(x + bw * .3, base - bh - rnd() * 14); g.lineTo(x + bw * .45, base - bh + 8); g.lineTo(x + bw * .7, base - bh - rnd() * 10); }
      g.lineTo(x + bw, base - bh + rnd() * 14); g.lineTo(x + bw, base); g.fill();
      if (rnd() < .3) g.fillRect(x + bw * .5, base - bh - 24, 2, 26);
      if (lit) for (let y = base - bh + 14; y < base - 12; y += 15) for (let wx = x + 7; wx < x + bw - 8; wx += 13) {
        if (rnd() > .09) continue;
        g.fillStyle = rnd() < .7 ? 'rgba(255,176,84,.8)' : 'rgba(120,220,255,.55)'; g.fillRect(wx, y, 4, 6);
      }
      x += bw + rnd() * 6;
    }
  }
  function ground(y, glowCol) {
    const gr = g.createLinearGradient(0, y, 0, L.panelY);
    gr.addColorStop(0, '#191420'); gr.addColorStop(1, '#05050a');
    g.fillStyle = gr; g.fillRect(0, y, W, L.panelY - y);
    for (let i = 0; i < 70; i++) { const w = 10 + rnd() * 90; g.fillStyle = glowCol.replace('A', (.04 + rnd() * .12).toFixed(3)); g.fillRect(rnd() * W - w / 2, y + rnd() * (L.panelY - y), w, 1.4); }
  }
  function scene(pal) { sky(pal); city(350, pal.far, 60, 170, false); city(372, pal.near, 36, 130, true); ground(368, pal.wet); }

  function tower(key, x, y, s, o) {
    o = o || {};
    g.save(); g.translate(x, y); g.scale(s, s);
    window.QZ_TOWER_ART.draw(g, { key, ang: o.ang || 0, rec: 0, lvl: 4, spec: -1, tm: o.tm || 1.3, tw: 0, tier: 5, ac: '#ffd23f', paths: o.paths || [5, 3, 0], paragon: !!o.asc });
    g.restore();
  }
  function zombie(type, x, y, s, dir, ph, alpha) {
    g.save(); g.translate(x, y); g.scale(dir * s, s); g.globalAlpha = alpha == null ? 1 : alpha;
    window.QZ_ZOMBIE_ART.paint(g, type, LOOK, Math.sin(ph) * 2.4, Math.sin(ph), 0);
    g.restore();
  }
  function dino(x, y, s, flip, roar) {
    g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
    window.QZ_DINO_ART.paint(g, { t: 1.4, tier: 5, roar: roar || 0, moving: false });
    g.restore();
  }
  function embers(n) { for (let i = 0; i < n; i++) { const x = rnd() * W, y = 120 + rnd() * 310; g.fillStyle = `rgba(255,${120 + rnd() * 90 | 0},40,${.4 + rnd() * .5})`; g.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2); } }
  function fog(y) { for (let i = 0; i < 7; i++) { const x = i * 150, gr = g.createRadialGradient(x, y, 0, x, y, 180); gr.addColorStop(0, 'rgba(150,170,195,.15)'); gr.addColorStop(1, 'rgba(150,170,195,0)'); g.save(); g.translate(x, y); g.scale(1, .18); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 180, 0, TAU); g.fill(); g.restore(); } }
  function vignette() {
    let gr = g.createRadialGradient(W / 2, H * .42, 180, W / 2, H * .42, 620);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createLinearGradient(0, 0, W * .62, 0); gr.addColorStop(0, 'rgba(3,5,10,.72)'); gr.addColorStop(1, 'rgba(3,5,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 250);
  }
  /* painel de baixo: cor chapada onde o instalador escreve por cima */
  function panel() {
    g.fillStyle = '#0a0e17'; g.fillRect(0, L.panelY, W, H - L.panelY);
    const line = g.createLinearGradient(0, 0, W, 0);
    line.addColorStop(0, 'rgba(255,90,40,0)'); line.addColorStop(.25, '#ff6a2b'); line.addColorStop(.6, '#ffd23f'); line.addColorStop(.85, '#33e6c0'); line.addColorStop(1, 'rgba(51,230,192,0)');
    g.fillStyle = line; g.fillRect(0, L.panelY, W, 2);
    // faixa de perigo no canto
    g.save(); g.beginPath(); g.rect(0, H - 6, W, 6); g.clip();
    for (let x = -10; x < W + 10; x += 22) { g.fillStyle = '#caa227'; g.beginPath(); g.moveTo(x, H); g.lineTo(x + 8, H - 6); g.lineTo(x + 19, H - 6); g.lineTo(x + 11, H); g.fill(); }
    g.restore();
    g.strokeStyle = '#2a3348'; g.lineWidth = 1; g.strokeRect(.5, .5, W - 1, H - 1);
  }
  function box(r, fill, stroke) { g.fillStyle = fill; g.fillRect(r[0], r[1], r[2], r[3]); g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(r[0] - 1.5, r[1] - 1.5, r[2] + 3, r[3] + 3); }

  const el = (css, html) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;white-space:nowrap;' + css; d.innerHTML = html; ui.appendChild(d); return d; };
  const brand = () => el('left:18px;top:13px;font:700 12px Raj;letter-spacing:4px;color:#8fa0bd', '☣ QUARENTENA Z · INSTALADOR');
  const title = (x, y, size) => {
    el(`left:${x}px;top:${y}px;font:400 ${size}px Ops;line-height:.94;letter-spacing:1px;color:#fff;text-shadow:0 0 26px rgba(255,110,40,.75),0 5px 0 #4a130c`, 'QUARENTENA');
    el(`left:${x}px;top:${y + size * .9}px;font:400 ${size * 2.05}px Ops;line-height:.94;background:linear-gradient(180deg,#fff2a8,#ffb02e 45%,#e2361c);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 6px 0 #4a130c)`, 'Z');
  };
  const head = (kicker, text, sub) => {
    el('left:42px;top:52px;font:700 13px Raj;letter-spacing:5px;color:#33e6c0', kicker);
    el('left:40px;top:72px;font:400 38px Ops;color:#fff;text-shadow:0 0 22px rgba(255,110,40,.7),0 4px 0 #4a130c', text);
    el('left:42px;top:122px;font:500 17px Raj;color:#d3dcec;text-shadow:0 2px 6px #000', sub);
  };
  const dots = n => { for (let i = 0; i < 5; i++) el(`left:${770 + i * 18}px;top:452px;width:12px;height:5px;border-radius:3px;background:${i < n ? '#ffd23f' : '#263048'}`, ''); };

  const NIGHT = { sky: ['#05080f', '#152132', '#52261f', '#0a0708'], moon: [640, 165, 100], halo: 'rgba(255,90,30,.55)', disc: ['#ffd9a0', '#ff7a2e', '#8a1a0c'], far: '#1c1d2b', near: '#0f111b', wet: 'rgba(255,120,50,A)' };
  const TOXIC = Object.assign({}, NIGHT, { sky: ['#04090b', '#0f2a26', '#2f4a1c', '#06090a'], moon: [690, 150, 78], halo: 'rgba(130,255,90,.4)', disc: ['#eaffb8', '#8fd83a', '#2c5a12'], wet: 'rgba(130,255,90,A)' });
  const VOID = Object.assign({}, NIGHT, { sky: ['#06040f', '#1c1040', '#48206a', '#08060f'], moon: [660, 140, 72], halo: 'rgba(170,90,255,.5)', disc: ['#f1e2ff', '#a868ff', '#3b1278'], wet: 'rgba(170,110,255,A)' });
  const DAWN = Object.assign({}, NIGHT, { sky: ['#0b1730', '#2b5272', '#f08a4b', '#2a1710'], moon: [450, 300, 120], halo: 'rgba(255,205,90,.65)', disc: ['#fffbe0', '#ffd455', '#ff8a2a'], far: '#33304a', near: '#171a28', wet: 'rgba(255,200,90,A)' });

  const scenes = {
    welcome() {
      scene(NIGHT);
      [[560, 372, 1.5, 'common'], [605, 378, 1.7, 'armored'], [500, 380, 1.6, 'screamer'], [660, 370, 1.4, 'runner'], [455, 372, 1.3, 'camo']].forEach((z, i) => zombie(z[3], z[0], z[1], z[2], -1, i * 1.7, .9));
      fog(392); vignette();
      dino(775, 412, 2.55, true, .6);
      tower('railgun', 88, 388, 1.9, { ang: -.18 }); tower('tesla', 196, 404, 1.75, { paths: [5, 0, 3] }); tower('gunner', 300, 400, 1.7, { ang: -.1, paths: [3, 5, 0] });
      embers(70);
      panel(); box(L.path, '#131a29', '#33405c');
      brand(); title(40, 48, 58);
      el('left:132px;top:118px;font:700 19px Raj;letter-spacing:2px;color:#ffe0b0;text-shadow:0 2px 8px #000', 'A CIDADE CAIU.<br>SUA BASE NÃO.');
      el('left:42px;top:226px;font:700 13px Raj;letter-spacing:1px;color:#cfe9ff;display:flex;gap:8px', ['26 TORRES', '18 MAPAS', 'SALAS ONLINE'].map(t => `<span style="border:1px solid rgba(51,230,192,.55);background:rgba(8,18,26,.78);padding:4px 10px;border-radius:20px">${t}</span>`).join(''));
      el(`left:${L.path[0]}px;top:${L.path[1] - 22}px;font:700 12px Raj;letter-spacing:3px;color:#8fa0bd`, 'INSTALAR EM');
    },
    s1() {
      scene(NIGHT); fog(392); vignette();
      ['sniper', 'mortar', 'flame', 'tesla', 'cannon', 'archer'].forEach((k, i) => tower(k, 110 + i * 136, 368 + (i % 2) * 30, 1.85, { ang: -.35 }));
      embers(40); panel(); brand(); head('ETAPA 1 DE 5', 'ERGUENDO AS DEFESAS', 'Vinte e seis torres, cada uma com três linhas de melhoria.'); dots(1);
    },
    s2(maps) {
      scene(TOXIC);
      for (let i = 0; i < 12; i++) zombie(['common', 'runner', 'camo', 'armored', 'screamer', 'brute'][i % 6], 60 + i * 72, 362 + (i % 3) * 8, 1.35, -1, i * 1.3, .75);
      fog(396); vignette();
      [['parasite', 130, 418, 2.2], ['giant', 300, 420, 2.3], ['boss', 620, 424, 2.6], ['healer', 480, 416, 2.2], ['jumper', 780, 418, 2.2]].forEach((z, i) => zombie(z[0], z[1], z[2], z[3], -1, i * 2.1));
      panel(); brand(); head('ETAPA 2 DE 5', 'A HORDA SE APROXIMA', 'Vinte e dois infectados. Descubra o ponto fraco de cada um.'); dots(2);
    },
    s3(maps) {
      scene(VOID); vignette(); panel();
      const spots = [[60, 190, -5], [262, 220, 3], [468, 182, -2], [655, 226, 5], [165, 300, 4], [372, 318, -4], [578, 306, 2]];
      spots.forEach(([x, y, a], i) => {
        const m = maps[i % maps.length];
        g.save(); g.translate(x + 95, y + 55); g.rotate(a * Math.PI / 180);
        g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 16; g.shadowOffsetY = 8;
        g.fillStyle = '#e8c66a'; g.fillRect(-92, -55, 184, 110); g.shadowColor = 'transparent';
        g.drawImage(m, -89, -52, 178, 104); g.restore();
      });
      brand(); head('ETAPA 3 DE 5', '18 SETORES', 'Do metrô alagado à cratera vulcânica: cada mapa pede uma estratégia.'); dots(3);
    },
    s4() {
      scene(VOID); fog(396); vignette();
      [['boomerang', 140, 382, 2.1], ['flame', 345, 402, 2.25], ['portal', 565, 390, 2.2], ['sniper', 770, 404, 2.15]].forEach(([k, x, y, s]) => tower(k, x, y, s, { asc: true, ang: -.4, paths: [5, 5, 5] }));
      embers(60); panel(); brand(); head('ETAPA 4 DE 5', 'ASCENSÕES', 'Leve uma torre ao limite e desperte a forma ascendida.'); dots(4);
    },
    s5() {
      scene(NIGHT); fog(392); vignette();
      dino(190, 408, 2.7, false, .8);
      tower('gunner', 470, 404, 1.9, { ang: Math.PI - .2, paths: [3, 5, 0] }); tower('beacon', 610, 380, 1.8, {}); tower('engineer', 745, 408, 1.9, { ang: Math.PI });
      embers(50); panel(); brand(); head('ETAPA 5 DE 5', 'CHAME OS SOBREVIVENTES', 'Crie uma sala e mande o convite: a defesa é em equipe.'); dots(5);
    },
    done() {
      scene(DAWN); fog(396); vignette();
      dino(735, 412, 2.4, true, 1); tower('sniper', 120, 408, 2, { asc: true, ang: -.4 }); tower('tesla', 265, 402, 1.7, {});
      panel(); brand();
      el('left:0;width:900px;text-align:center;top:58px;font:700 14px Raj;letter-spacing:7px;color:#9dffce', 'INSTALAÇÃO CONCLUÍDA');
      el('left:0;width:900px;text-align:center;top:82px;font:400 62px Ops;color:#fff;text-shadow:0 0 30px rgba(255,200,80,.85),0 6px 0 #6a3208', 'ZONA SEGURA');
      el('left:0;width:900px;text-align:center;top:162px;font:700 19px Raj;color:#ffeccb;text-shadow:0 2px 8px #000', 'O Quarentena Z está pronto. A primeira onda espera a sua ordem.');
    },
    un() {
      scene(Object.assign({}, NIGHT, { halo: 'rgba(120,150,190,.35)', disc: ['#e8eef7', '#8c9bb5', '#364055'], wet: 'rgba(140,170,210,A)', sky: ['#04060a', '#101826', '#232c3c', '#07080c'] }));
      for (let i = 0; i < 9; i++) zombie('common', 90 + i * 95, 380 + (i % 3) * 10, 1.5, -1, i * 1.9, .55);
      fog(396); vignette(); panel(); brand();
      head('DESINSTALAÇÃO', 'EVACUAR O SETOR?', 'O jogo será removido. Seu progresso salvo continua neste computador.');
    }
  };

  const BTN = {
    go: t => `background:linear-gradient(180deg,#ffd54a,#ff8a1f 55%,#e0421a);border:2px solid #ffe7a0;color:#2a0d02;font:400 25px Ops;letter-spacing:2px;box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -5px 0 rgba(90,20,0,.35),0 0 ${t ? 26 : 12}px rgba(255,120,30,${t ? .95 : .55})`,
    ghost: t => `background:${t ? '#223150' : '#151d2e'};border:1px solid ${t ? '#33e6c0' : '#3a4866'};color:#dfe8f7;font:700 14px Raj;letter-spacing:2px`,
    win: (t, red) => `background:${t ? (red ? '#d6402f' : '#2b3a5c') : 'rgba(9,13,22,.72)'};border:1px solid ${t ? '#fff' : '#39466a'};color:#fff;font:700 17px Raj`
  };
  const check = (on, t) => `<span style="display:inline-block;width:17px;height:17px;border-radius:4px;margin-right:9px;vertical-align:-3px;text-align:center;line-height:17px;font:700 14px Raj;color:#04140f;background:${on ? '#33e6c0' : '#151d2e'};border:1px solid ${t || on ? '#33e6c0' : '#4a5878'}">${on ? '✓' : ''}</span><span style="font:700 14px Raj;color:${t ? '#fff' : '#b9c6dc'}">Criar atalho na área de trabalho</span>`;

  function button(name, hover) {
    const [x, y, w, h] = L.buttons[name];
    const base = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:9px;`;
    if (name === 'go') return el(base + BTN.go(hover), 'INSTALAR');
    if (name === 'play') return el(base + BTN.go(hover), '▶ JOGAR AGORA');
    if (name === 'remove') return el(base + BTN.go(hover), 'REMOVER');
    if (name === 'change') return el(base + BTN.ghost(hover), 'ALTERAR');
    if (name === 'cancel') return el(base + BTN.ghost(hover), 'CANCELAR');
    if (name === 'later') return el(base + BTN.ghost(hover), 'FECHAR');
    if (name === 'close') return el(base + BTN.win(hover, true), '✕');
    if (name === 'min') return el(base + BTN.win(hover, false), '—');
    return el(base + 'justify-content:flex-start;border-radius:0;', check(name === 'chkOn', hover));
  }

  window.__art = {
    async screen(name, withButtons, maps) {
      ui.innerHTML = ''; g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; seed = 91;
      const imgs = await Promise.all((maps || []).map(src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = src; })));
      scenes[name](imgs);
      (withButtons || []).forEach(n => button(n, false));
    },
    button(name, hover) { const b = button(name, hover); return () => b.remove(); }
  };
}

/* que botões aparecem em cada tela (entram já desenhados no fundo) */
const ON_SCREEN = { welcome: ['go', 'change', 'chkOn', 'close', 'min'], s1: [], s2: [], s3: [], s4: [], s5: [], done: ['play', 'later', 'close', 'min'], un: ['remove', 'cancel', 'close', 'min'] };
/* tela que serve de fundo para o recorte de cada botão */
const CROP = { go: 'welcome', change: 'welcome', chkOn: 'welcome', chkOff: 'welcome', close: 'welcome', min: 'welcome', play: 'done', later: 'done', remove: 'un', cancel: 'un' };

srv.listen(0, async () => {
  const browser = await chromium.launch();
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const font = (fam, file, w) => `@font-face{font-family:${fam};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, file)).toString('base64')}) format('woff2')}`;
  const css = font('Ops', 'black-ops-one-latin-400-normal.woff2', 400) + font('Raj', 'rajdhani-latin-500-normal.woff2', 500) + font('Raj', 'rajdhani-latin-700-normal.woff2', 700);
  let maps = null;
  for (const scale of L.scales) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: scale / 100, serviceWorkers: 'block', bypassCSP: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:\/\/(?!127)/, r => r.abort());
    await page.goto(url); await page.waitForFunction(() => window.ZTD);
    if (!maps) {
      maps = await page.evaluate(async () => {
        document.getElementById('btnPlay').click();
        const out = [];
        for (const id of ['metro', 'cratera', 'clareira', 'artico', 'porto', 'pantano', 'forest']) {
          window.ZTD.selectMap(id); await new Promise(r => setTimeout(r, 150));
          const src = document.getElementById('bgCanvas'), c = document.createElement('canvas'); c.width = 356; c.height = 208;
          const s = Math.max(c.width / src.width, c.height / src.height);
          c.getContext('2d').drawImage(src, (c.width - src.width * s) / 2, (c.height - src.height * s) / 2, src.width * s, src.height * s);
          out.push(c.toDataURL('image/jpeg', .9));
        }
        return out;
      });
      await page.reload(); await page.waitForFunction(() => window.ZTD);
    }
    await page.addStyleTag({ content: css });
    await page.evaluate(async () => { await Promise.all(['400 20px Ops', '500 20px Raj', '700 20px Raj'].map(f => document.fonts.load(f))); });
    await page.evaluate('(' + stage.toString() + ')(' + JSON.stringify(L) + ')');
    const dir = path.join(OUT, String(scale)); fs.mkdirSync(dir, { recursive: true });
    const clip = (x, y, w, h) => ({ x, y, width: w, height: h });
    const shot = (file, region) => page.screenshot({ path: path.join(dir, file + '.jpg'), type: 'jpeg', quality: 92, clip: region });
    for (const name of Object.keys(ON_SCREEN)) {
      await page.evaluate(([n, b, m]) => window.__art.screen(n, b, m), [name, ON_SCREEN[name], name === 's3' ? maps : []]);
      await shot(name, clip(0, 0, L.w, L.h));
    }
    for (const [btn, screen] of Object.entries(CROP)) {
      await page.evaluate(([n, b]) => window.__art.screen(n, b), [screen, ON_SCREEN[screen].filter(b => b !== btn && !(btn === 'chkOff' && b === 'chkOn'))]);
      const [x, y, w, h] = L.buttons[btn];
      for (const hover of [false, true]) {
        await page.evaluate(([n, hv]) => { window.__undo = window.__art.button(n, hv); }, [btn, hover]);
        await shot(btn + (hover ? '_h' : ''), clip(x, y, w, h));
        await page.evaluate(() => window.__undo());
      }
    }
    console.log('escala', scale, errors.length ? errors.slice(0, 3) : 'ok');
    await ctx.close();
  }
  await browser.close(); srv.close();
});
