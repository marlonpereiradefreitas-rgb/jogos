/* Quarentena Z — Arsenal: arte grande da torre, árvore de melhorias, XP e prévia animada do ataque.
 * Usa só o que o jogo expõe em window.ZTD.arsenal (não altera a partida).
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DESC = {
    gunner: 'Disparo rápido e barato: a espinha dorsal da defesa.',
    sniper: 'Alcança o mapa inteiro e atravessa blindagem com um tiro de cada vez.',
    mortar: 'Lança granadas por cima das construções e acerta grupos inteiros.',
    flame: 'Cone de fogo de curto alcance que deixa os infectados queimando.',
    tesla: 'Raios que saltam de um infectado para outro.',
    ice: 'Pulso congelante que atrasa tudo ao redor.',
    poison: 'Glóbulos tóxicos que corroem ao longo do tempo.',
    antitank: 'Canhão pesado contra gigantes e chefes.',
    archer: 'Flechas silenciosas e certeiras, boas contra voadores.',
    boomerang: 'Lâminas que vão e voltam cortando a fila.',
    engineer: 'Arma improvisada de arco elétrico que apoia a linha de frente.',
    radar: 'Enxerga camuflados e voadores e dá visão às torres vizinhas.',
    shotgun: 'Rajada de chumbo devastadora à queima-roupa.',
    drone: 'Patrulha pelo ar e atira por cima de qualquer obstáculo.',
    demolition: 'Cargas explosivas enormes, com recarga lenta.',
    railgun: 'Feixe magnético que perfura a horda em linha reta.',
    medstation: 'Socorre a base e fortalece quem está por perto.',
    acid: 'Poças de ácido que derretem a armadura.',
    beacon: 'Comanda as torres vizinhas: mais dano e melhor visão.',
    supplydepot: 'Não ataca: gera moedas para sustentar a defesa.',
    cryogen: 'Campo de estase que segura a horda no lugar.',
    nanomed: 'Nanorrobôs que reparam e também contaminam.',
    dartgun: 'Mira travada num ponto, despejando dardos sem parar.',
    dino: 'A guerreira que domina feras de terra, água e ar. A linha em que você mais investe decide a fera.',
    minefactory: 'Fabrica minas e as lança sobre a pista.',
    portal: 'Abre fendas que devolvem os infectados pela pista.'
  };
  const PATH_NAMES = ['Linha Alfa', 'Linha Bravo', 'Linha Charlie'];
  const PATH_COLORS = ['#38bdf8', '#f59e0b', '#a78bfa'];

  let A = null, S = null, root = null, keys = [], idx = 0, sel = { path: 0, level: 0 }, raf = 0, T = 0, last = 0, shots = [], fx = [], nextShot = 0, nextSig = 0, backTo = null;

  const pathsFor = (p, lv) => [0, 1, 2].map(i => (i === p ? lv : 0));
  const TH = () => window.QZ_THEMES;
  const RANKS = ['Recruta', 'Soldado', 'Cabo', 'Sargento', 'Veterano', 'Tenente', 'Capitão', 'Elite', 'Herói', 'Lenda', 'Mito'];
  const levelOf = xp => Math.floor(Math.sqrt(xp / 250)) + 1;
  const xpFor = lv => 250 * (lv - 1) * (lv - 1);
  const rankOf = lv => RANKS[Math.min(RANKS.length - 1, Math.floor((lv - 1) / 2))];
  /* atributos da torre com a linha escolhida até o nível */
  function statsOf(d, ups, level) {
    const s = Object.assign({}, d.base);
    for (let i = 0; i < level; i++) { const u = ups[i]; const v = u.choices ? u.choices[0] : u; if (v.apply) v.apply(s); }
    return s;
  }
  function statBars(key) {
    const d = A.towers[key], ups = A.paths[key][sel.path];
    const now = statsOf(d, ups, sel.level), max = statsOf(d, ups, 5), asc = A.ascension(key) || {};
    const rows = [['Dano', d.base.dinoDmg && sel.level ? 'dinoDmg' : 'dmg'], ['Cadência', 'rate'], ['Alcance', 'range']];
    return rows.map(([label, k]) => {
      const base = now[k] || 0; if (!base && !max[k]) return '';
      const v = sel.asc ? (max[k] || base) * (asc[k] || 1.4) : base, top = Math.max((max[k] || base) * (asc[k] || 2), 1);
      const txt = v >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
      return '<div class="ars-stat"><span>' + label + '</span><i><em style="width:' + Math.max(5, Math.min(100, v / top * 100)).toFixed(0) + '%"></em></i><b>' + String(txt).replace('.', ',') + '</b></div>';
    }).join('');
  }
  function crest(canvas, el, c1, c2) {
    const g = canvas.getContext('2d'); g.clearRect(0, 0, 64, 64);
    g.beginPath(); g.moveTo(32, 3); g.lineTo(58, 14); g.lineTo(52, 47); g.lineTo(32, 61); g.lineTo(12, 47); g.lineTo(6, 14); g.closePath();
    g.fillStyle = c2; g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffd84a'; g.stroke();
    TH().glyph(g, el, 32, 31, 19, c1);
  }

  function build() {
    root = document.createElement('div');
    root.id = 'arsenalScreen'; root.className = 'hidden';
    root.innerHTML = '<div class="ars-box" role="dialog" aria-modal="true" aria-label="Arsenal de torres">' +
      '<header class="ars-head"><button type="button" class="ars-arrow" data-go="-1" aria-label="Torre anterior">◀</button>' +
      '<canvas class="ars-crest" id="arsCrest" width="64" height="64"></canvas>' +
      '<div class="ars-title"><small id="arsEpithet"></small><h2><span id="arsName"></span> <b id="arsXp"></b></h2><p id="arsDesc"></p><div class="ars-xp"><i><em id="arsXpBar"></em></i><span id="arsXpText"></span></div></div>' +
      '<button type="button" class="ars-arrow" data-go="1" aria-label="Próxima torre">▶</button>' +
      '<button type="button" class="ars-close" aria-label="Fechar arsenal">✕</button></header>' +
      '<div class="ars-body"><aside class="ars-card"><h3 id="arsUp"></h3><canvas id="arsArt" width="320" height="320"></canvas><div class="ars-state" id="arsState"></div><div class="ars-cost" id="arsCost"></div><div class="ars-stats" id="arsStats"></div><button type="button" class="ars-asc" id="arsAsc"></button></aside>' +
      '<div class="ars-main"><div class="ars-tree" id="arsTree"></div>' +
      '<div class="ars-demo"><canvas id="arsDemo" width="720" height="220"></canvas><div class="ars-sig" id="arsSig"></div></div></div></div></div>';
    document.body.appendChild(root);
    root.addEventListener('click', e => {
      const go = e.target.closest('[data-go]');
      if (go) { idx = (idx + +go.dataset.go + keys.length) % keys.length; sel = { path: 0, level: 0 }; render(); return; }
      if (e.target.closest('#arsUnlock')) { if (A.unlock(keys[idx], sel.path)) { sel = { path: sel.path, level: window.QZ_XP.level(keys[idx], sel.path) }; render(); } return; }
      if (e.target.closest('#arsAsc')) { sel = sel.asc ? { path: sel.path, level: sel.level } : { path: sel.path, level: 5, asc: true }; render(); return; }
      if (e.target.closest('.ars-close') || e.target === root) { close(); return; }
      const n = e.target.closest('[data-level]');
      if (n) { sel = { path: +n.dataset.path, level: +n.dataset.level }; render(); }
    });
    document.addEventListener('keydown', e => {
      if (root.classList.contains('hidden')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') root.querySelector('[data-go="-1"]').click();
      else if (e.key === 'ArrowRight') root.querySelector('[data-go="1"]').click();
      e.stopPropagation(); e.preventDefault();
    }, true);
  }

  /* desenha a torre (e a fera/minas) num canvas próprio */
  function icon(canvas, key, path, level, zoom) {
    const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    const beast = key === 'dino' && path > 0 && level > 0 ? path : 0;
    if (key === 'dino' && level > 0) {
      g.save(); g.translate(w * .5 - (beast ? 0 : 8 * w / 100), h * .82); g.scale(w / 118 * zoom, w / 118 * zoom);
      window.QZ_DINO_ART.paint(g, { beast, t: .8, tier: level, bite: .25 }); g.restore();
    } else {
      A.paint(g, key, { x: w * .5, y: h * .76, k: w / 58 * zoom, paths: pathsFor(path, level), tier: level, path: level ? path : -1, tm: .8 });
    }
  }

  function render() {
    const key = keys[idx], d = A.towers[key], paths = A.paths[key];
    $('arsName').textContent = d.name;
    const th = TH().get(key), box = root.querySelector('.ars-box'), asc = A.ascension(key) || {};
    box.style.setProperty('--t1', th.c1); box.style.setProperty('--t2', th.c2); box.dataset.el = th.el;
    crest($('arsCrest'), th.el, th.c1, th.c2);
    $('arsEpithet').textContent = th.title;
    const xp = A.xp(key), lvl = levelOf(xp);
    $('arsXp').textContent = rankOf(lvl) + ' · Nv. ' + lvl;
    $('arsXpBar').style.width = Math.max(2, (xp - xpFor(lvl)) / (xpFor(lvl + 1) - xpFor(lvl)) * 100).toFixed(1) + '%';
    $('arsXpText').textContent = xp.toLocaleString('pt-BR') + ' / ' + xpFor(lvl + 1).toLocaleString('pt-BR') + ' XP ganhos · próxima patente no nível ' + (Math.floor((lvl - 1) / 2) * 2 + 3);
    $('arsAsc').innerHTML = sel.asc ? '◀ Voltar à árvore' : '✦ Ver ascensão';
    $('arsStats').innerHTML = statBars(key);
    $('arsDesc').textContent = DESC[key] || '';
    const up = sel.level ? paths[sel.path][sel.level - 1] : null;
    const upName = up ? (up.choices ? up.choices.map(c => c.name).join(' ou ') : up.name) : d.name;
    $('arsUp').textContent = upName;
    icon($('arsArt'), key, sel.path, sel.level, 1);
    $('arsState').textContent = sel.level ? PATH_NAMES[sel.path] + ' · nível ' + sel.level : 'TORRE BASE';
    const cost = up ? (up.choices ? up.choices[0].cost : up.cost) : d.cost;
    $('arsCost').innerHTML = 'Custo em jogo <b>🪙 ' + (cost || 0).toLocaleString('pt-BR') + '</b>' + (up && up.desc ? '<small>' + esc(up.desc) + '</small>' : '');
    // liberar com XP: sempre o próximo nível da linha escolhida
    const X = window.QZ_XP, have = X.wallet(key), got = X.level(key, sel.path), need = X.nextCost(key, sel.path);
    let lock = '<div class="ars-wallet">XP disponível <b>' + have.toLocaleString('pt-BR') + '</b></div>';
    if (got >= 5) lock += '<small class="ars-done">✔ ' + PATH_NAMES[sel.path] + ' toda liberada</small>';
    else { const u = paths[sel.path][got], u0 = u.choices ? u.choices[0] : u; lock += '<button type="button" id="arsUnlock" class="ars-unlock"' + (have < need ? ' disabled' : '') + '>🔓 Liberar ' + esc(u0.name) + ' · ' + need + ' XP</button>'; }
    $('arsCost').innerHTML += lock;
    if (sel.asc) {
      $('arsUp').textContent = asc.title || d.name; $('arsState').textContent = '✦ ASCENSÃO';
      $('arsCost').innerHTML = '<small>Exige 3 torres iguais, uma delas no nível 5.</small>';
      const g = $('arsArt').getContext('2d'); g.clearRect(0, 0, 320, 320);
      g.save(); g.translate(160, 235); g.scale(2.7, 2.7); TH().aura(g, key, 1.3, true); A.paint(g, key, { x: 0, y: 0, k: 1, asc: true, paths: pathsFor(sel.path, 5), tier: 5, path: sel.path, tm: 1.3 }); TH().aura(g, key, 1.3, false); g.restore();
    }
    let html = '';
    for (let p = 0; p < 3; p++) {
      const sig = (S.SIGS[key] || [])[p], beast = key === 'dino' ? S.BEASTS[p] : null;
      html += '<div class="ars-row" style="--c:' + PATH_COLORS[p] + '"><div class="ars-row-name">' + (beast ? beast.ico + ' ' + beast.name : PATH_NAMES[p]) + (sig ? '<small>' + S.EFFECTS[sig.effect].ico + ' ' + esc(sig.name) + '</small>' : '') + '</div>';
      for (let l = 1; l <= 5; l++) {
        const u = paths[p][l - 1], name = u.choices ? u.choices.map(c => c.name).join(' / ') : u.name;
        html += '<button type="button" class="ars-node' + (window.QZ_XP.unlocked(key, p, l) ? ' got' : ' locked') + (l === 5 ? ' top' : '') + (sel.path === p && sel.level === l && !sel.asc ? ' sel' : '') + (l >= 3 && sig ? ' sig' : '') + '" data-path="' + p + '" data-level="' + l + '" title="' + esc(name) + '"><canvas width="96" height="96"></canvas><span>' + esc(name) + '</span></button>';
      }
      html += '</div>';
    }
    $('arsTree').innerHTML = html;
    $('arsTree').querySelectorAll('.ars-node').forEach(n => icon(n.firstChild, key, +n.dataset.path, +n.dataset.level, 1.12));
    const sig = (S.SIGS[key] || [])[sel.path];
    $('arsSig').innerHTML = sig && sel.level >= 3
      ? '<b style="color:' + sig.color + '">' + S.EFFECTS[sig.effect].ico + ' ' + esc(sig.name) + '</b> — ' + S.EFFECTS[sig.effect].desc + ', a cada ' + String(S.EFFECTS[sig.effect].cd).replace('.', ',') + ' s.'
      : (sig ? 'O golpe <b style="color:' + sig.color + '">' + esc(sig.name) + '</b> desta linha começa no nível 3.' : 'Torre de apoio econômico: não ataca.');
    if (sel.asc) $('arsSig').innerHTML = '<b style="color:' + th.c1 + '">✦ Golpe supremo: ' + esc(th.supreme) + '</b> — a cada 13 s cai sobre o infectado mais avançado e atinge o grupo em volta.';
    shots = []; fx = []; nextShot = 0; nextSig = .5;
  }

  /* ---------- prévia do ataque ---------- */
  const DUMMIES = [[500, 160], [575, 132], [645, 166]];
  function demo(now) {
    raf = requestAnimationFrame(demo);
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000 || .016)); last = now; T += dt;
    const c = $('arsDemo'), g = c.getContext('2d'), key = keys[idx], d = A.towers[key];
    if (window.QZ_TOWER_ART.frame) window.QZ_TOWER_ART.frame(99);
    g.clearRect(0, 0, c.width, c.height);
    const th = TH().get(key), sky = g.createLinearGradient(0, 0, 0, c.height); sky.addColorStop(0, '#0a1022'); sky.addColorStop(1, TH().shade(th.c2, -.35));
    g.fillStyle = sky; g.fillRect(0, 0, c.width, c.height);
    g.globalAlpha = .1; for (let i = 0; i < 9; i++) TH().glyph(g, th.el, 40 + i * 84, 34 + (i % 3) * 26 + Math.sin(T + i) * 4, 16 + (i % 3) * 7, th.c1); g.globalAlpha = 1;
    g.fillStyle = '#3a4150'; g.fillRect(380, 124, 340, 66); g.fillStyle = '#f6c945'; for (let x = 390; x < 720; x += 34) g.fillRect(x, 156, 16, 3);
    const attacks = d.base.dmg > 0;
    DUMMIES.forEach(([x, y], i) => {
      const hurt = fx.some(f => f.t < .18 && Math.abs(f.x - x) < 90);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 10, 15, 6, 0, 0, 6.283); g.fill();
      g.save(); g.translate(x, y + 10); g.scale(-1.15, 1.15); A.zombie(g, i === 2 ? 'brute' : i === 1 ? 'runner' : 'common', T, i);
      g.restore();
      if (hurt) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x, y - 10, 13, 22, 0, 0, 6.283); g.fill(); }
    });
    const beast = key === 'dino' && sel.level > 0;
    const tx = 110, ty = 168, target = DUMMIES[0], ang = Math.atan2(target[1] - 20 - (ty - 20), target[0] - tx);
    if (sel.asc) { g.save(); g.translate(tx, ty); g.scale(1.7, 1.7); TH().aura(g, key, T, true); g.restore(); }
    A.paint(g, key, { x: tx, y: ty, asc: sel.asc, k: 2.1, paths: pathsFor(sel.path, sel.level), tier: sel.level, path: sel.level ? sel.path : -1, tm: T, ang, rec: Math.max(0, 1 - (T % .7) * 6) });
    if (sel.asc) { g.save(); g.translate(tx, ty); g.scale(1.7, 1.7); TH().aura(g, key, T, false); g.restore(); }
    if (sel.asc && T >= nextSig) { nextSig = T + 2.4; fx.push({ supreme: true, key, x: DUMMIES[1][0], y: DUMMIES[1][1] + 6, sx: tx, sy: ty, r: 95, t: 0, life: 1.15 }); }
    if (beast) {
      const u = (Math.sin(T * 1.6) + 1) / 2;
      g.save(); g.translate(310 + u * 130, 170); g.scale(1.15, 1.15);
      window.QZ_DINO_ART.paint(g, { beast: sel.path, paragon: sel.asc, t: T, walk: T * 12, moving: true, tier: sel.level, bite: u > .8 ? (u - .8) * 5 : 0 }); g.restore();
    }
    if (attacks && !beast && T >= nextShot) {
      nextShot = T + .55;
      shots.push({ x: tx + Math.cos(ang) * 40, y: ty - 44 + Math.sin(ang) * 40, sx: tx, sy: ty - 44, tx: target[0], ty: target[1] - 10, t: 0, T: d.kind === 'mortar' ? .8 : .42 });
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; const k = s.t / s.T;
      if (k >= 1) { shots.splice(i, 1); fx.push({ effect: d.kind === 'mortar' ? 'blast' : 'shards', color: PATH_COLORS[sel.path], x: s.tx, y: s.ty + 10, t: 0, life: .3, pts: [[s.tx + 24, s.ty - 6], [s.tx - 18, s.ty + 18]] }); continue; }
      const p = { x: s.sx + (s.tx - s.sx) * k, y: s.sy + (s.ty - s.sy) * k, vx: (s.tx - s.sx) / s.T, vy: (s.ty - s.sy) / s.T, fx: key, tier: sel.level, path: sel.level ? sel.path : -1, r: 4, len: 12, color: PATH_COLORS[sel.path], hgt: d.kind === 'mortar' ? Math.sin(Math.PI * k) * 80 : 0, tx: s.tx, ty: s.ty, splash: 40, kind: d.kind === 'mortar' ? 'shell' : d.kind === 'poison' ? 'glob' : '' };
      if (d.kind === 'tesla' || d.kind === 'flame' || d.kind === 'ice') {
        g.strokeStyle = d.kind === 'flame' ? '#ff8a2a' : d.kind === 'ice' ? '#bdeaff' : '#7dd3fc'; g.lineWidth = d.kind === 'flame' ? 14 * (1 - k) + 4 : 3; g.globalAlpha = .85;
        g.beginPath(); g.moveTo(s.sx + 30, s.sy); for (let j = 1; j <= 6; j++) { const q = j / 6 * Math.min(1, k * 2); g.lineTo(s.sx + 30 + (s.tx - s.sx - 30) * q, s.sy + (s.ty - s.sy) * q + (d.kind === 'ice' ? 0 : Math.sin(j * 5 + T * 40) * 9)); } g.stroke(); g.globalAlpha = 1;
      } else if (window.QZ_ATTACK_ART) window.QZ_ATTACK_ART.proj(g, p, T);
    }
    const sig = (S.SIGS[key] || [])[sel.path];
    if (sig && sel.level >= 3 && !sel.asc && T >= nextSig) {
      nextSig = T + 1.6;
      fx.push({ effect: sig.effect, color: sig.color, x: DUMMIES[1][0], y: DUMMIES[1][1] + 6, t: 0, life: .9, pts: [DUMMIES[0], DUMMIES[2], [535, 170]] });
    }
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.t >= f.life) fx.splice(i, 1); else if (f.supreme) TH().strike(g, f); else S.draw(g, f); }
  }

  function open(key, path, level) {
    A = window.ZTD && window.ZTD.arsenal; S = window.QZ_SIGS;
    if (!A || !S) return;
    if (!root) build();
    keys = Object.keys(A.towers);
    idx = Math.max(0, keys.indexOf(key || keys[0]));
    sel = { path: path > 0 ? path : 0, level: level || 0 };
    backTo = A.pause();
    root.classList.remove('hidden');
    render();
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(demo);
  }
  function close() {
    if (!root) return;
    root.classList.add('hidden'); cancelAnimationFrame(raf);
    if (backTo) backTo();
  }

  window.QZ_ARSENAL = { open, close };
})();
