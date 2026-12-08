// Teste E2E: Co-op REMOTO (redes diferentes, sem servidor dedicado, sem BroadcastChannel)
// Simula 2 brokers MQTT-over-WSS em memória e carrega o módulo de rede em 2 contextos isolados.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'modules', 'network-multiplayer.js'), 'utf8');

// ---------- Broker MQTT 3.1.1 mínimo (CONNECT/SUBSCRIBE/PUBLISH/PINGREQ) ----------
function decVar(buf, off) { let m = 1, v = 0, i = off; while (i < buf.length) { const b = buf[i++]; v += (b & 127) * m; if (!(b & 128)) return { v, n: i }; m *= 128; } return null; }
function encVar(n) { const o = []; do { let b = n & 127; n >>>= 7; if (n) b |= 128; o.push(b); } while (n); return o; }
function makeBroker(url, opts) {
  const subs = new Map(); // topic -> Set(sock)
  return {
    url, opts: opts || {}, published: 0,
    handle(sock, bytes) {
      let off = 0;
      while (off < bytes.length) {
        const h = bytes[off]; const d = decVar(bytes, off + 1); const end = d.n + d.v; const body = bytes.subarray(d.n, end);
        const type = h & 0xf0;
        if (type === 0x10) sock._deliver(new Uint8Array([0x20, 0x02, 0x00, 0x00]));
        else if (type === 0x80) {
          const pid = (body[0] << 8) | body[1]; const tl = (body[2] << 8) | body[3];
          const topic = Buffer.from(body.subarray(4, 4 + tl)).toString('utf8');
          if (!subs.has(topic)) subs.set(topic, new Set()); subs.get(topic).add(sock); sock._topics.add(topic);
          sock._deliver(new Uint8Array([0x90, 0x03, pid >> 8, pid & 255, 0x00]));
        } else if (type === 0x30) {
          const tl = (body[0] << 8) | body[1]; const topic = Buffer.from(body.subarray(2, 2 + tl)).toString('utf8');
          this.published++;
          if (this.opts.drop) { off = end; continue; }
          const full = bytes.subarray(off, end);
          for (const s of (subs.get(topic) || [])) {
            // Fragmenta propositalmente o frame em 2 partes para testar o reassembly do cliente
            const copy = new Uint8Array(full);
            if (copy.length > 6) { s._deliver(copy.subarray(0, 3)); s._deliver(copy.subarray(3)); } else s._deliver(copy);
          }
        } else if (type === 0xc0) sock._deliver(new Uint8Array([0xd0, 0x00]));
        off = end;
      }
    },
    drop(sock) { for (const set of subs.values()) set.delete(sock); }
  };
}

function makeEnv(brokers, label) {
  const allSockets = [];
  class FakeWS {
    constructor(url) {
      this.url = url; this.readyState = 0; this.binaryType = 'blob'; this._topics = new Set();
      this._broker = brokers[url];
      allSockets.push(this);
      setTimeout(() => {
        if (!this._broker) { this.readyState = 3; this.onerror && this.onerror({}); this.onclose && this.onclose({}); return; }
        this.readyState = 1; this.onopen && this.onopen({});
      }, 5);
    }
    send(data) { if (this.readyState !== 1) return; const u8 = data instanceof Uint8Array ? data : new Uint8Array(data); const b = this._broker; setTimeout(() => b.handle(this, u8), 2); }
    _deliver(u8) { const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: ab }); }, 3); }
    close() { this.readyState = 3; if (this._broker) this._broker.drop(this); this.onclose && this.onclose({}); }
  }
  FakeWS.OPEN = 1; FakeWS.CONNECTING = 0;
  const g = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Promise, Object, Array, Number, String, Set, Map, Error,
    Uint8Array, ArrayBuffer, TextEncoder, TextDecoder, URLSearchParams, AbortController,
    WebSocket: FakeWS,
    crypto: require('crypto').webcrypto,
    location: { protocol: 'https:', hostname: 'marlonpereiradefreitas-rgb.github.io', port: '', origin: 'https://marlonpereiradefreitas-rgb.github.io', search: '' },
    localStorage: { _s: {}, getItem(k) { return this._s[k] || null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } },
    // Servidor Render inexistente: fetch falha como CORS/404
    fetch: () => Promise.reject(new TypeError('Failed to fetch (' + label + ')'))
  };
  g.globalThis = g;
  vm.createContext(g);
  vm.runInContext(SRC, g, { filename: 'network-multiplayer.js[' + label + ']' });
  g.QZ_NET_MP.__sockets = allSockets;
  return g.QZ_NET_MP;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
let failures = 0;
function check(cond, msg) { if (cond) console.log('  ✔ ' + msg); else { failures++; console.log('  ✘ ' + msg); } }

(async () => {
  const brokers = {
    'wss://broker.emqx.io:8084/mqtt': makeBroker('emqx'),
    'wss://broker.hivemq.com:8884/mqtt': makeBroker('hivemq'),
    'wss://test.mosquitto.org:8081': makeBroker('mosquitto')
  };

  console.log('--- 1. Normalização do código da sala e validação de comandos ---');
  const H = makeEnv(brokers, 'host');
  check(H.validateActionCommand({ type: 'pause', paused: true }).valid === true, 'Comando pause sincronizado aceito');
  check(H.validateActionCommand({ type: 'restart', seed: 777 }).valid === true, 'Comando restart sincronizado aceito');
  check(H.validateActionCommand({ type: 'callin', callin: 'napalm' }).valid === true, 'Comando callin sincronizado aceito');
  check(H.normalizeRoomCode('QZ8K4M') === 'QZ-QZ8K4M', 'QZ8K4M (código começando com QZ, sem hífen) -> QZ-QZ8K4M');
  check(H.normalizeRoomCode('qz-qz8k4m') === 'QZ-QZ8K4M', 'qz-qz8k4m -> QZ-QZ8K4M');
  check(H.normalizeRoomCode('QZQZ8K4M') === 'QZ-QZ8K4M', 'QZQZ8K4M -> QZ-QZ8K4M');
  check(H.normalizeRoomCode('Entra aí: QZ-A4B2C9 !') === 'QZ-A4B2C9', 'Mensagem colada do WhatsApp -> QZ-A4B2C9');

  console.log('--- 2. Host cria sala (sem servidor) ---');
  const t0 = Date.now();
  const created = await H.createRoom({ roomCode: 'QZ-QZ8K4M', playerName: 'HostPC', maxPlayers: 3, map: 'metro', diff: 'hard', division: 'sectors' });
  check(created && created.ok && created.room.roomCode === 'QZ-QZ8K4M', 'Sala criada com o código exato QZ-QZ8K4M');
  check(Date.now() - t0 < 3000, 'Criação não trava esperando servidor inexistente (' + (Date.now() - t0) + 'ms)');
  await sleep(150);

  console.log('--- 3. Convidado em outra rede entra digitando "qz8k4m" ---');
  const Gs = makeEnv(brokers, 'guest');
  const hostEvents = [];
  H.on('player_joined', d => hostEvents.push(d));
  const t1 = Date.now();
  const joined = await Gs.joinRoom({ roomCode: 'qz8k4m', playerName: 'Celular4G' });
  check(joined && joined.ok, 'Convidado conectou via ' + (joined && joined.transport) + ' em ' + (Date.now() - t1) + 'ms');
  check(joined && joined.slot === 1, 'Convidado recebeu o slot P2');
  check(joined && joined.room.map === 'metro' && joined.room.diff === 'hard' && joined.room.maxPlayers === 3, 'Configuração da sala do Host sincronizada');
  await sleep(200);
  check(hostEvents.some(e => e.player && e.player.name === 'Celular4G'), 'Host recebeu player_joined do convidado');
  await Gs.setPlayerReady(false);
  await sleep(120);
  await Gs.setPlayerReady(true);
  await sleep(120);
  const hostRoom = H.getActiveRoom();
  check(hostRoom.players.filter(p => p && p.connected && p.slot > 0).length === 1, 'Sem slot duplicado mesmo após toggle Ready + 3 relays');

  console.log('--- 4. Início da partida com jogadores/IA sincronizados ---');
  let startMsg = null;
  Gs.on('game_start', m => { startMsg = m; });
  await H.startRoomMatch({ seed: 123456, map: 'metro', diff: 'hard', division: 'sectors', maxPlayers: 3,
    players: [{ slot: 0, name: 'HostPC', connected: true, ready: true, isAi: false }, { slot: 1, name: 'Celular4G', connected: true, ready: true, isAi: false }, { slot: 2, name: 'Sargento Charlie [IA]', connected: true, ready: true, isAi: true }],
    sharedTechPerks: { tower_range: 2 } });
  await sleep(250);
  check(startMsg && startMsg.seed === 123456, 'Convidado recebeu game_start com a mesma seed');
  check(startMsg && Array.isArray(startMsg.players) && startMsg.players[2].isAi === true, 'Slot de IA (P3) replicado para o convidado');
  check(startMsg && startMsg.sharedTechPerks && startMsg.sharedTechPerks.tower_range === 2, 'Doutrina do Host compartilhada (determinismo)');

  console.log('--- 5. Comandos sem duplicação (2 brokers entregam o mesmo pacote) ---');
  const guestCmds = []; const hostCmds = []; const donates = [];
  Gs.on('cmd_broadcast', m => guestCmds.push(m));
  H.on('cmd_broadcast', m => hostCmds.push(m));
  H.on('coop_donate', m => donates.push(m));
  H.broadcastCommand({ type: 'place', key: 'gunner', x: 300, y: 200, playerSlot: 0, tid: 100001 });
  H.broadcastCommand({ type: 'up', id: 100001, path: 0, playerSlot: 0 });
  Gs.broadcastCommand({ type: 'place', key: 'sniper', x: 600, y: 300, playerSlot: 1, tid: 200001 });
  Gs.broadcastDonate(0, 0.5, 400, 1, 800);
  await sleep(300);
  check(guestCmds.length === 2, 'Convidado recebeu exatamente 2 comandos do Host (recebidos: ' + guestCmds.length + ')');
  check(hostCmds.length === 1 && hostCmds[0].command.tid === 200001, 'Host recebeu 1 torre do convidado com o mesmo ID');
  check(donates.length === 1 && donates[0].amount === 400, 'Doação de 50% entregue uma única vez');
  check(brokers['wss://broker.emqx.io:8084/mqtt'].published > 0 && brokers['wss://broker.hivemq.com:8884/mqtt'].published > 0, 'Tráfego redundante nos 2 relays');

  console.log('--- 6. Ping real entre jogadores ---');
  await sleep(4300);
  check(Gs.getCurrentPing() > 0 && H.getCurrentPing() > 0, 'Latência medida (Host ' + H.getCurrentPing() + 'ms / Convidado ' + Gs.getCurrentPing() + 'ms)');

  console.log('--- 7. Redundância: um relay fora do ar ---');
  const brokers2 = { 'wss://broker.hivemq.com:8884/mqtt': makeBroker('hivemq-only') };
  const H2 = makeEnv(brokers2, 'host2'); const G2 = makeEnv(brokers2, 'guest2');
  await H2.createRoom({ roomCode: 'QZ-ABC234', playerName: 'H2', maxPlayers: 2 });
  await sleep(100);
  const j2 = await G2.joinRoom({ roomCode: 'QZ-ABC234', playerName: 'G2' });
  check(j2 && j2.ok, 'Conecta mesmo com o broker EMQX indisponível');

  console.log('--- 8. Sala lotada retorna erro claro ---');
  const G3 = makeEnv(brokers2, 'guest3');
  const j3 = await G3.joinRoom({ roomCode: 'QZ-ABC234', playerName: 'G3' });
  check(j3 && !j3.ok && /lotada/i.test(j3.error || ''), 'Terceiro jogador numa sala 2P recebe "lotada": ' + (j3 && j3.error));

  console.log('--- 9. Código inexistente NÃO trava (antigo deadlock do Promise.race) ---');
  const G4 = makeEnv(brokers, 'guest4');
  const t4 = Date.now();
  const j4 = await Promise.race([G4.joinRoom({ roomCode: 'QZ-ZZZZZZ', playerName: 'X' }), sleep(15000).then(() => 'HANG')]);
  check(j4 !== 'HANG' && j4 && j4.ok === false, 'Retornou erro em ' + (Date.now() - t4) + 'ms: ' + (j4 && j4.error));

  console.log('--- 10. Host volta do WhatsApp (conexões derrubadas e reconexão automática) ---');
  check(H.getStatus().relayConnected === true, 'Relay do Host ativo antes da suspensão');
  // Celular suspende a aba: o sistema derruba todos os WebSockets do Host
  for (const s of H.__sockets.slice()) { if (s.readyState === 1) { s.readyState = 3; s._broker && s._broker.drop(s); s.onclose && s.onclose({}); } }
  check(H.getStatus().relayConnected === false, 'Conexões do Host caíram (aba em segundo plano)');
  await sleep(2600);
  check(H.getStatus().relayConnected === true, 'Relay do Host reconectou sozinho ao voltar');
  // Convidado novo entra DEPOIS da volta do Host (sala 3P ainda tem vaga)
  const lateGuest = makeEnv(brokers, 'guest5');
  const j5 = await lateGuest.joinRoom({ roomCode: 'QZ-QZ8K4M', playerName: 'AmigoAtrasado' });
  check(j5 && j5.ok && j5.slot === 2, 'Novo aliado entra na mesma sala após a reconexão (slot P3)');

  H.leaveRoom(); Gs.leaveRoom(); H2.leaveRoom(); G2.leaveRoom(); G3.leaveRoom(); G4.leaveRoom(); lateGuest.leaveRoom();
  console.log(failures === 0 ? '\nTESTE CO-OP REMOTO: 100% APROVADO' : '\nTESTE CO-OP REMOTO: ' + failures + ' FALHA(S)');
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('ERRO NO TESTE:', e); process.exit(1); });
