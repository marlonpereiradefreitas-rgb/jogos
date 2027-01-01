// Obstáculos: ficam fora da pista, ocupam o terreno, tapam o tiro e saem com moedas.
// Uso: node tools/test-obstacles.js game.js
const assert = require('assert');
const load = require('./harness');
const O = require('../modules/map-obstacles.js');
const { ZTD: Z } = load(process.argv[2] || 'game.js');

const pathPoints = () => { const P = []; let same = 0; for (let d = 0; d < 12000 && same < 8; d += 4) { const q = {}; Z.pathPos(d, q); const l = P[P.length - 1]; if (l && Math.abs(l[0] - q.x) + Math.abs(l[1] - q.y) < .5) same++; else { same = 0; P.push([q.x, q.y]); } } return P; };

// 1. posições: nenhum obstáculo em cima da pista (metade da largura = 31)
let total = 0;
for (const id of Object.keys(O.LAYOUT)) {
  assert(Z.MAPS[id], 'mapa existe: ' + id);
  Z.selectMap(id);
  const path = pathPoints();
  for (const ob of O.build(id)) {
    total++;
    const near = Math.min(...path.map(p => O.distance(ob, p[0], p[1])));
    assert(near >= 31, id + ': ' + ob.name + ' invade a pista (' + near.toFixed(1) + ')');
    assert(ob.cost > 0 && ob.name && ob.h > 0, id + ': dados completos');
  }
}
assert(total >= 40, 'há obstáculos em vários mapas: ' + total);

// 2. geometria: atravessar bloqueia, passar longe não
const circle = { x: 100, y: 100, r: 30, cleared: false };
assert(O.blocks([circle], 0, 100, 200, 100), 'tiro através do obstáculo é bloqueado');
assert(!O.blocks([circle], 0, 160, 200, 160), 'tiro ao lado passa');
const wall = { x: 100, y: 100, r: 15, l: 60, a: 0, cleared: false };
assert(O.blocks([wall], 145, 40, 145, 160), 'muralha bloqueia na ponta');
assert(!O.blocks([wall], 190, 40, 190, 160), 'fora da muralha passa');
assert(Math.abs(O.reach([circle], 0, 100, 0, 500) - 73) < 2, 'alcance do tiro para na borda');

// 3. no jogo: torre não atira através; morteiro e ascendida sim; demolir libera
Z.selectMap('four');
Z.resetGame(4242);
Z.G.money = 1e6; Z.G.mode = 'play';
assert(Z.G.rules === 3, 'partida nova usa as regras novas');
assert(Z.obstacles.length === O.LAYOUT.four.length, 'mapa nasce com os obstáculos');
const ob = Z.obstacles[0];
assert((Z.validSpot(ob.x, ob.y) || '').includes('construção'), 'não dá para construir em cima');

// acha torre + alvo na pista com o obstáculo no meio
const path = pathPoints();
let setup = null;
for (const p of path) {
  const dx = ob.x - p[0], dy = ob.y - p[1], d = Math.hypot(dx, dy);
  if (d > 140) continue;
  for (let extra = ob.r + ob.l + 18; extra < ob.r + ob.l + 110 && !setup; extra += 6) {
    const x = ob.x + dx / d * extra, y = ob.y + dy / d * extra;
    if (!Z.validSpot(x, y) && O.blocks([ob], x, y, p[0], p[1]) && Math.hypot(x - p[0], y - p[1]) < 190) setup = { x, y, p };
  }
  if (setup) break;
}
assert(setup, 'existe posição em que o obstáculo tapa a pista');

function shotsAt(key, paragon) {
  Z.resetGame(4242); Z.G.money = 1e6; Z.G.mode = 'play';
  const t = Z.placeTower(key, setup.x, setup.y);
  assert(t, 'colocou ' + key);
  if (paragon) t.paragon = true;
  t.s.range = 400;
  const z = Z.acquireZombie('common', 1);
  let d = 0; const q = {};
  for (let i = 0; i < 3000; i++) { Z.pathPos(i * 4, q); if (Math.hypot(q.x - setup.p[0], q.y - setup.p[1]) < 5) { d = i * 4; break; } }
  z.dist = d; z.speed = 0; z.cur = 0; z.off = 0; z.place(); z.hp = z.max = 1e7;
  Z.zombies.push(z);
  for (let i = 0; i < 150; i++) { z.dist = d; z.place(); Z.update(1 / 60); }
  return 1e7 - z.hp;
}
for (const key of ['gunner', 'sniper', 'tesla', 'flame', 'ice', 'poison', 'archer', 'boomerang', 'acid', 'cryogen', 'radar']) {
  const dmg = shotsAt(key);
  assert(dmg === 0, key + ' não pode acertar através do obstáculo (causou ' + dmg + ')');
}
for (const key of ['mortar', 'demolition', 'drone']) assert(shotsAt(key) > 0, key + ' atira por cima');
assert(shotsAt('gunner', true) > 0, 'ascendida atira por cima');

// demolir cobra o preço e libera o tiro
Z.resetGame(4242); Z.G.money = 1e6; Z.G.mode = 'play';
const before = Z.G.money, o0 = Z.obstacles[0];
assert(Z.dispatch({ type: 'clearObs', id: o0.id }) === true, 'demole');
assert(Z.G.money === before - o0.cost, 'cobrou ' + o0.cost);
const t = Z.placeTower('gunner', setup.x, setup.y), q = {};
const z = Z.acquireZombie('common', 1);
let d = 0;
for (let i = 0; i < 3000; i++) { Z.pathPos(i * 4, q); if (Math.hypot(q.x - setup.p[0], q.y - setup.p[1]) < 5) { d = i * 4; break; } }
z.speed = 0; z.cur = 0; z.off = 0; z.hp = z.max = 1e7; z.dist = d; z.place(); Z.zombies.push(z); t.s.range = 400;
for (let i = 0; i < 150; i++) { z.dist = d; z.place(); Z.update(1 / 60); }
assert(z.hp < 1e7, 'depois de demolir, a torre acerta');

// 4. sem dinheiro não demole
Z.resetGame(4242); Z.G.money = 10; Z.G.mode = 'play';
assert(!Z.dispatch({ type: 'clearObs', id: Z.obstacles[0].id }), 'sem moedas, fica');
assert(!Z.obstacles[0].cleared);
console.log('Obstáculos OK: ' + total + ' em ' + Object.keys(O.LAYOUT).length + ' mapas');
process.exit(0);
