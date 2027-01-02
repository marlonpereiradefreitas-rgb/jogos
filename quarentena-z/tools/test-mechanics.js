// Mapas com mecânica própria e a regra de não construir sobre construções.
// Uso: node tools/test-mechanics.js game.js
const assert = require('assert');
const load = require('./harness');
const M = require('../modules/map-mechanics.js');
const O = require('../modules/map-obstacles.js');
const { ZTD: Z } = load(process.argv[2] || 'game.js');

const start = (id, seed) => { Z.selectMap(id); Z.resetGame(seed || 99); Z.G.mode = 'play'; Z.G.money = 1e6; };
const run = s => { for (let i = 0; i < s * 60; i++) Z.update(1 / 60); };
const put = (id, dist, lane) => { const z = Z.acquireZombie('common', 1); z.lane = lane || 0; z.dist = dist; z.off = 0; z.place(); z.hp = z.max = 1e7; Z.zombies.push(z); return z; };

assert(M.IDS.length === 13, 'treze mapas com mecânica');
for (const id of M.IDS) assert(Z.MAPS[id] && Z.MAPS[id].tip, 'mapa registrado: ' + id);

// todos os mapas novos têm onde construir e terminam na base
for (const id of M.IDS) {
  start(id);
  let spots = 0;
  for (let x = 40; x < 900; x += 40) for (let y = 40; y < 600; y += 40) if (!Z.validSpot(x, y)) spots++;
  assert(spots > 40, id + ': espaço para torres (' + spots + ')');
  for (const pts of M.MAPS[id].lanes) { const last = pts[pts.length - 1]; assert.deepStrictEqual(last[last.length - 1], [850, 320], id + ': chega à base'); }
}

// duas entradas: a horda alterna e os dois lados têm o mesmo comprimento
start('bifurcacao');
Z.dispatch({ type: 'wave' }); run(6);
const ys = Z.zombies.filter(z => z.x < 150).map(z => z.y);
assert(ys.some(y => y < 250) && ys.some(y => y > 390), 'entram pelo norte e pelo sul: ' + ys.map(y => y | 0));
const a = {}, b = {};
Z.pathPos(300, a, 0); Z.pathPos(300, b, 1);
assert(Math.abs(a.x - b.x) < 1 && Math.abs(a.y + b.y - 640) < 2, 'entradas espelhadas');

// portais: o zumbi some num ponto e aparece em outro
start('fenda');
const z = put('fenda', 0);
let jump = 0, px = z.x, py = z.y;
for (let d = 0; d < 1700; d += 4) { z.dist = d; z.place(); jump = Math.max(jump, Math.hypot(z.x - px, z.y - py)); px = z.x; py = z.y; }
assert(jump > 150, 'há salto de portal: ' + jump);

// gelo acelera e neve atrasa
assert(M.speedAt('lagogelado', 240, 315) > 1.4 && M.speedAt('lagogelado', 700, 295) < 0.7 && M.speedAt('lagogelado', 100, 130) === 1);
assert(M.speedAt('four', 240, 315) === 1, 'outros mapas não mudam');
start('lagogelado');
const walk = (x0) => { Z.zombies.length = 0; let d = 0; const q = {}; for (; d < 3000; d += 2) { Z.pathPos(d, q); if (Math.hypot(q.x - x0[0], q.y - x0[1]) < 3) break; } const w = put('lagogelado', d); const before = w.dist; run(0.5); return w.dist - before; };
const onIce = walk([240, 300]), normal = walk([100, 130]), onSnow = walk([700, 280]);
assert(onIce > normal * 1.4 && onSnow < normal * 0.7, 'velocidades: ' + [onIce, normal, onSnow].map(v => v.toFixed(1)));

// plataforma de energia fortalece
start('usina');
const pad = M.MAPS.usina.pads[0];
const on = Z.placeTower('gunner', pad[0], pad[1]), off = [[330,450],[420,440],[370,300],[200,270],[460,330]].reduce((a,[x,y])=>a||(!Z.validSpot(x,y)&&Math.hypot(x-pad[0],y-pad[1])>80&&Z.placeTower('gunner',x,y)),null);   // (200,420) agora é lago
assert(on && off, 'dá para construir na plataforma e fora');
assert(on.s.dmg > off.s.dmg * 1.25 && on.s.range > off.s.range * 1.15, 'bônus da plataforma');

// enchente: na onda 3 a torre da baixada para; na onda 1 atira
start('represa');
const t = Z.placeTower('gunner', 240, 300);
assert(t, 'torre na baixada');
const shot = wave => {
  Z.WM.reset(); Z.zombies.length = 0; Z.projs.length = 0;
  Z.WM.state = 'active'; Z.WM.pending.push(wave); Z.WM.num = wave; Z.WM.total = 99; Z.WM.queue.push({ t: 1e9, type: 'common', wave });
  const q = {}; let d = 0; for (; d < 3000; d += 2) { Z.pathPos(d, q); if (Math.hypot(q.x - 180, q.y - 300) < 3) break; }
  const w = put('represa', d); w.speed = 0;
  for (let i = 0; i < 120; i++) { w.dist = d; w.place(); Z.update(1 / 60); }
  return 1e7 - w.hp;
};
assert(shot(1) > 0, 'onda comum: atira');
assert(shot(3) === 0, 'enchente: torre desligada');

// construções: torre não sobe em prédio, nem no alto do obstáculo
start('four');
const ob = Z.obstacles[0];
assert(Z.validSpot(ob.x, ob.y - ob.r - ob.h + 12), 'topo do prédio recusa torre');
for (const id of Object.keys(O.STRUCTURES)) {
  start(id);
  for (const [x0, y0, x1, y1] of O.STRUCTURES[id]) {
    const x = Math.round((x0 + x1) / 2), y = Math.round((y0 + y1) / 2);
    assert(Z.validSpot(x, y), id + ': construção em ' + x + ',' + y + ' recusa torre');
  }
}
start('four');
assert(Z.validSpot(60, 60), 'prédio do cenário recusa torre');
Z.G.rules = 2;
assert(!Z.validSpot(60, 60), 'partida antiga continua com a regra antiga');

// névoa esconde de longe, mas não de perto nem de quem vê camuflados
assert(M.hidden('nevoa', 210, 305, 500, 305) && !M.hidden('nevoa', 210, 305, 260, 305) && !M.hidden('nevoa', 400, 60, 900, 60));
// escuridão reduz o alcance
start('apagao');
const lit = Z.placeTower('gunner', 105, 390), dark = Z.placeTower('gunner', 100, 180);
assert(lit && dark && dark.s.range < lit.s.range * 0.8, 'alcance menor no escuro');
// veio de ouro paga no fim da onda
const wavePay = spot => { start('garimpo'); assert(Z.placeTower('gunner', spot[0], spot[1]), 'torre em ' + spot); Z.WM.reset(); Z.WM.num = 1; Z.WM.state = 'active'; Z.WM.pending.push(1); Z.WM.total = 0; const m = Z.G.money; run(1); return Z.G.money - m; };
assert.strictEqual(wavePay(M.MAPS.garimpo.veins[0]) - wavePay([70, 90]), M.MAPS.garimpo.veinPay, 'veio paga');
// três entradas
start('tridente'); Z.dispatch({ type: 'wave' }); run(8);
assert(new Set(Z.zombies.map(z => z.lane)).size === 3, 'três entradas usadas');
// segredos e modos
assert(!M.unlocked('lunar', { wins: 0 }) && M.unlocked('lunar', { wins: 1 }) && M.unlocked('nevoa', {}));
const play = mode => { Z.G.selMode = mode; start('four'); return Z; };
play('ultima'); assert.strictEqual(Z.G.life, 1, 'última vida');
play('recruta'); assert(!Z.placeTower('antitank', 160, 90) && Z.placeTower('gunner', 160, 90), 'só recrutas');
play('ferro'); const keep = Z.placeTower('gunner', 160, 90); Z.sellTower(keep); assert(Z.towers.includes(keep), 'ferro não vende');
play('blindada'); const hard = Z.acquireZombie('common', 1).max; play('padrao'); assert(hard > Z.acquireZombie('common', 1).max * 1.3, 'horda blindada');

// cada mapa novo se repete igual com a mesma semente (salas online)
for (const id of M.IDS) {
  const play = () => { start(id, 1234); let n = 0; for (let x = 60; x < 800 && n < 6; x += 70) for (let y = 60; y < 580 && n < 6; y += 90) if (!Z.validSpot(x, y)) { Z.dispatch({ type: 'place', key: n % 2 ? 'minefactory' : 'gunner', x, y }); n++; } Z.dispatch({ type: 'wave' }); run(25); return Z.stateHash(); };
  assert.strictEqual(play(), play(), id + ': determinístico');
}
console.log('Mecânicas OK: ' + M.IDS.length + ' mapas novos');

// Morro do Bode: sino em recarga, área do sino livre e mesma partida com os toques do jogador
start('bode');
assert(Z.validSpot(480, 310), 'não constrói em cima do sino');
assert(!Z.dispatch({ type: 'bell' }), 'sem onda o sino não toca');
Z.dispatch({ type: 'wave' }); run(6);
const before = Z.zombies.reduce((a, q) => a + q.dist, 0);
assert(Z.dispatch({ type: 'bell' }), 'sino toca na onda'); assert(!Z.dispatch({ type: 'bell' }), 'recarregando');
run(3);
assert(Z.zombies.length === 0 || Z.zombies.some(q => q.hp < q.max), 'o bode atropela');
assert(before > 0);
const goatPlay = () => { start('bode', 4321); Z.dispatch({ type: 'place', key: 'gunner', x: 260, y: 290 }); for (let i = 0; i < 4; i++) Z.dispatch({ type: 'wave' }); run(8); const m = Z.G.money; assert(Z.dispatch({ type: 'gold' }), 'dourado capturado'); assert(Z.G.money > m, 'paga'); Z.dispatch({ type: 'bell' }); run(10); return Z.stateHash(); };
assert.strictEqual(goatPlay(), goatPlay(), 'bode: determinístico');
console.log('Morro do Bode OK');
