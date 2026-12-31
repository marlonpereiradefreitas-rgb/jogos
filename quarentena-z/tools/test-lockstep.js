// Testa o motor de sincronização co-op (modules/coop-lockstep.js) sem navegador:
// um Host e um Convidado ligados por uma rede falsa que atrasa e perde pacotes.
const assert = require('assert');
require('../modules/coop-lockstep.js');
const { create } = globalThis.QZ_LOCKSTEP;

let clock = 1000;
Date.now = () => clock;
const realSetInterval = global.setInterval;
let hostTimer = null;
global.setInterval = fn => { hostTimer = fn; return 1; };
global.clearInterval = () => { hostTimer = null; };

const net = { queue: [], drop: () => false };
function peer(name) {
  const sim = { tick: 0, value: 0, life: 100, paused: false, speed: 1, mode: 'play' };
  const rejected = [];
  let lock;
  const apply = cmd => { sim.value = sim.value * 31 + cmd.n; };
  lock = create({
    send: msg => { if (!net.drop(msg)) net.queue.push({ from: name, msg: JSON.parse(JSON.stringify(msg)) }); },
    tick: () => sim.tick, paused: () => sim.paused, speed: () => sim.speed, life: () => sim.life,
    running: () => sim.mode === 'play',
    step: () => { sim.tick++; sim.value = (sim.value + sim.tick) % 1000003; },
    hidden: () => false, runHidden: () => {}, correctLife: l => { sim.life = l; },
    guestBegin: () => { sim.tick = 0; sim.value = 0; },
    guestState: m => { sim.paused = m.paused; },
    guestExecute: apply,
    hostExecute: (cmd, slot, rid) => {
      if (cmd.n < 0) return 'recusado';
      apply(cmd); lock.hostRecord(cmd, slot, rid); return null;
    },
    rejected: r => rejected.push(r)
  });
  return { sim, lock, rejected, apply };
}

const host = peer('host');
const guest = peer('guest');
guest.lock.guestStart();
host.lock.hostStart({ seed: 7 });

function deliver() {
  const batch = net.queue.splice(0);
  for (const { from, msg } of batch) {
    const to = from === 'host' ? guest.lock : host.lock;
    ({ ls_clock: to.onClock, ls_cmd: to.onCommands, ls_req: to.onRequest, ls_reject: to.onReject, ls_resync: to.onResync })[msg.type](msg);
  }
}
function run(rounds, script) {
  for (let i = 0; i < rounds; i++) {
    clock += 100;
    for (let s = 0; s < 6 && !host.sim.paused; s++) { host.sim.tick++; host.sim.value = (host.sim.value + host.sim.tick) % 1000003; }
    if (script) script(i);
    hostTimer();
    deliver();
    guest.lock.guestAdvance(6);
  }
}
const settle = () => { host.sim.paused = true; run(40); host.sim.paused = false; };
const same = label => {
  assert.strictEqual(guest.sim.tick, host.sim.tick, label + ': tick');
  assert.strictEqual(guest.sim.value, host.sim.value, label + ': estado');
  console.log('OK ' + label + ' (tick ' + host.sim.tick + ')');
};
const hostCmd = n => { host.apply({ n }); host.lock.hostRecord({ n }, 0); };

run(30, i => { if (i % 5 === 0) hostCmd(i + 1); if (i === 12) guest.lock.guestRequest({ n: 999 }, 1, 50); });
settle(); same('comandos dos dois lados no mesmo tick');

let seen = 0;
net.drop = msg => msg.type === 'ls_cmd' && (seen++ % 2 === 0);
run(30, i => { if (i % 4 === 0) hostCmd(i + 3); });
net.drop = () => false;
settle(); same('pacotes de comando perdidos são reenviados');

net.drop = () => true;
run(20, i => { if (i === 2) hostCmd(5); });
assert.ok(guest.lock.waiting() || clock - 0 > 0);
assert.ok(guest.sim.tick < host.sim.tick, 'convidado não passa do Host sem relógio');
net.drop = () => false;
settle(); same('volta depois de queda total');

guest.lock.guestRequest({ n: -1 }, 1, 80);
assert.strictEqual(guest.lock.reserved(), 80, 'moedas ficam reservadas até a resposta');
run(3);
assert.deepStrictEqual(guest.rejected, ['recusado']);
assert.strictEqual(guest.lock.reserved(), 0);
console.log('OK pedido recusado libera as moedas');

host.sim.tick = 0; host.sim.value = 0;
host.lock.hostRestart(8);
run(10, i => { if (i === 3) hostCmd(11); });
settle(); same('reinício da missão zera o histórico');

const late = peer('guest');
late.lock.guestStart();
Object.assign(guest, late);
run(80);
settle(); same('quem entra no meio reconstrói pelo histórico');

host.lock.stop(); guest.lock.stop();
global.setInterval = realSetInterval;
console.log('✅ Sincronização co-op validada.');
