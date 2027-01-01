// ============================================================================
// QUARENTENA Z — SERVIÇO DE REDE ASSÍNCRONA & MULTIPLAYER (HÍBRIDO GLOBAL)
// - Enlace Multi-Transporte Simultâneo (Zero Configuração para o Jogador):
//   1. Cloud WSS Relay (MQTT 3.1.1 sobre TLS/WSS — atravessa 100% de CGNAT/4G/5G)
//   2. WebRTC P2P Direto (PeerJS + STUN + TURN TCP/UDP 80/443)
//   3. BroadcastChannel (Abas locais instantâneas)
//   4. Servidor Dedicado Opcional (Node.js REST + WebSocket RFC 6455)
// - Deduplicação de pacotes (_mid), Reconexão Automática (Mobile/WhatsApp) e Ping Real
// ============================================================================
(function (root) {
  'use strict';

  const VALID_COMMANDS = new Set([
    'place', 'up', 'paragon', 'ability', 'sell',
    'prio', 'aim', 'portal_exit', 'clearObs', 'callin', 'wave', 'power', 'auto',
    'pause', 'restart'
  ]);

  // Versão do protocolo de sala: aparelhos com versões diferentes não se misturam.
  const PROTOCOL = 2;
  const PEER_STALE_MS = 14000;
  const RELAY_SILENCE_MS = 10000;
  let joiningRoom = false;

  const SAFE_ROOM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function randomSafeCode(len) {
    const n = len || 6;
    let out = '';
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(n);
      crypto.getRandomValues(buf);
      for (let i = 0; i < n; i++) out += SAFE_ROOM_ALPHABET[buf[i] % SAFE_ROOM_ALPHABET.length];
      return out;
    }
    for (let i = 0; i < n; i++) {
      out += SAFE_ROOM_ALPHABET[Math.floor(Math.random() * SAFE_ROOM_ALPHABET.length)];
    }
    return out;
  }

  function normalizeRoomCode(raw) {
    const clean = String(raw || '').trim().toUpperCase().replace(/[^2-9A-Z]/g, '');
    if (!clean) return '';
    if (String(raw || '').toUpperCase().includes('QZ-')) {
      const after = String(raw || '').toUpperCase().split('QZ-').pop().replace(/[^2-9A-Z]/g, '');
      return after ? ('QZ-' + after.slice(0, 6)) : '';
    }
    const core = (clean.startsWith('QZ') && clean.length >= 8) ? clean.slice(2, 8) : clean.slice(0, 6);
    return 'QZ-' + core;
  }

  function getCleanCodeKey(raw) {
    const norm = normalizeRoomCode(raw);
    return norm ? norm.slice(3) : String(raw || '').toUpperCase().replace(/[^2-9A-Z]/g, '');
  }

  // Identificador único desta instância (evita eco próprio e duplicação de slots no join paralelo)
  const myInstanceUid = 'qzu_' + randomSafeCode(10).toLowerCase() + '_' + (Date.now().toString(36));
  let msgSeq = 0;

  // Buffer circular para deduplicação de pacotes recebidos por múltiplos canais simultâneos
  const seenMsgIds = new Set();
  const seenMsgRing = [];
  const MAX_SEEN_IDS = 400;

  function markOrCheckDuplicate(mid) {
    if (!mid) return false;
    if (seenMsgIds.has(mid)) return true;
    seenMsgIds.add(mid);
    seenMsgRing.push(mid);
    if (seenMsgRing.length > MAX_SEEN_IDS) {
      const oldest = seenMsgRing.shift();
      seenMsgIds.delete(oldest);
    }
    return false;
  }

  function nextMsgId() {
    msgSeq = (msgSeq + 1) & 0x7fffffff;
    return myInstanceUid + ':' + msgSeq;
  }

  const listeners = new Map();
  let ws = null;
  let wsConnected = false;
  let reconnectTimer = null;
  let heartbeatTimer = null;
  let p2pPingTimer = null;
  let activeRoom = null;
  let clientToken = null;
  let currentPing = 0;
  let customServerUrl = '';
  let deadDefaultServer = false; // Evita timeouts repetidos se o Render padrão estiver desligado (404)
  let deadAutoLocalUntil = 0;    // Evita tentar localhost:3000 repetidamente no .exe / file: sem servidor local

  const DEFAULT_PROD_SERVER_URL = 'https://quarentena-z-online.onrender.com';

  // 1. Prioridade: Query string ?server=... ou ?backend=...
  try {
    if (typeof location !== 'undefined' && location.search) {
      const q = new URLSearchParams(location.search);
      const qs = q.get('server') || q.get('backend') || q.get('api');
      if (qs) {
        customServerUrl = String(qs).trim().replace(/\/+$/, '');
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('qz_server_url', customServerUrl); } catch (_) {}
      }
    }
  } catch (_) {}

  // 2. Se não veio por query string, tenta recuperar do localStorage
  if (!customServerUrl) {
    try {
      if (typeof localStorage !== 'undefined') {
        customServerUrl = localStorage.getItem('qz_server_url') || '';
      }
    } catch (_) {}
  }

  // 3. Proteção automática: descarta localhost salvo se estiver em domínio remoto (GitHub Pages / celular)
  try {
    if (customServerUrl && (customServerUrl.includes('localhost') || customServerUrl.includes('127.0.0.1'))) {
      if (typeof location !== 'undefined' && location.hostname && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        customServerUrl = '';
        if (typeof localStorage !== 'undefined') localStorage.removeItem('qz_server_url');
      }
    }
  } catch (_) {}

  let lastServerOk = 0;
  let lastServerData = null;
  let activeWakePromise = null;

  function setServerUrl(url) {
    customServerUrl = String(url || '').trim().replace(/\/+$/, '');
    deadDefaultServer = false;
    deadAutoLocalUntil = 0;
    lastServerOk = 0;
    lastServerData = null;
    activeWakePromise = null;
    try {
      if (typeof localStorage !== 'undefined') {
        if (customServerUrl) localStorage.setItem('qz_server_url', customServerUrl);
        else localStorage.removeItem('qz_server_url');
      }
    } catch (_) {}
  }

  function getServerUrl() {
    return customServerUrl;
  }

  function getEffectiveServerUrl() {
    if (customServerUrl) return customServerUrl;
    if (typeof location !== 'undefined') {
      if (location.protocol === 'file:') return 'http://localhost:3000';
      if ((location.hostname === 'localhost' || location.hostname === '127.0.0.1') && location.port && location.port !== '3000') {
        return 'http://localhost:3000';
      }
      if (location.hostname && (location.hostname.endsWith('github.io') || location.hostname.includes('github.io'))) {
        return DEFAULT_PROD_SERVER_URL;
      }
      return location.origin;
    }
    return 'http://localhost:3000';
  }

  function getCurrentPing() {
    return currentPing;
  }

  function emit(event, data) {
    const subs = listeners.get(event);
    if (!subs) return;
    for (let i = 0; i < subs.length; i++) {
      try { subs[i](data); } catch (_) {}
    }
  }

  function on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!listeners.has(event)) listeners.set(event, []);
    listeners.get(event).push(handler);
    return () => {
      const arr = listeners.get(event);
      if (!arr) return;
      const idx = arr.indexOf(handler);
      if (idx >= 0) arr.splice(idx, 1);
    };
  }

  function canUseNetwork() {
    return typeof root.fetch === 'function';
  }

  async function apiReq(path, method, body, timeoutMs) {
    if (!canUseNetwork()) return null;
    const base = getEffectiveServerUrl();
    if (!customServerUrl && deadDefaultServer && base === DEFAULT_PROD_SERVER_URL) {
      return { ok: false, networkError: true, skippedDeadDefault: true, error: 'Modo P2P / Cloud Relay ativo.' };
    }
    if (!customServerUrl && deadAutoLocalUntil > Date.now() && base === 'http://localhost:3000') {
      return { ok: false, networkError: true, skippedDeadDefault: true, error: 'Modo P2P / Cloud Relay ativo.' };
    }
    const fullUrl = path.startsWith('http') ? path : (base + path);
    const headers = { 'Content-Type': 'application/json' };
    if (clientToken) headers['X-Client-Token'] = clientToken;
    const tMs = typeof timeoutMs === 'number' ? timeoutMs : 2200;
    try {
      const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      let timer = null;
      if (controller) {
        timer = setTimeout(() => controller.abort(), tMs);
      }
      const res = await root.fetch(fullUrl, {
        method: method || 'GET',
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (res && res.status === 404 && base === DEFAULT_PROD_SERVER_URL) {
        const routing = res.headers && typeof res.headers.get === 'function' ? res.headers.get('x-render-routing') : '';
        if (routing === 'no-server') deadDefaultServer = true;
      }
      return await res.json();
    } catch (err) {
      // Servidor padrão inexistente (404 sem CORS => TypeError imediato): não tenta mais nesta sessão
      if (!customServerUrl && !(err && err.name === 'AbortError')) {
        if (base === DEFAULT_PROD_SERVER_URL) deadDefaultServer = true;
        else if (base === 'http://localhost:3000') deadAutoLocalUntil = Date.now() + 60000;
      }
      return { ok: false, networkError: true, error: 'Sem conexão com o servidor (' + base + ').' };
    }
  }

  // --- Validação de Ações (Pré-validação no cliente espelhada no servidor) ---
  function validateActionCommand(cmd) {
    if (!cmd || typeof cmd !== 'object') return { valid: false, reason: 'Comando ausente' };
    if (!VALID_COMMANDS.has(cmd.type)) return { valid: false, reason: 'Tipo de comando inválido: ' + cmd.type };
    if (cmd.type === 'place') {
      if (typeof cmd.key !== 'string' || !Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) {
        return { valid: false, reason: 'Coordenadas ou torre inválidas para posicionamento' };
      }
      if (cmd.x < 8 || cmd.x > 952 || cmd.y < 8 || cmd.y > 632) {
        return { valid: false, reason: 'Posição fora dos limites do mapa' };
      }
    }
    if (cmd.type === 'up' || cmd.type === 'sell' || cmd.type === 'paragon' || cmd.type === 'ability') {
      if (!Number.isInteger(cmd.id) || cmd.id <= 0) {
        return { valid: false, reason: 'ID de torre inválido' };
      }
    }
    return { valid: true };
  }

  // --- Utilitário seguro para aguardar o PRIMEIRO resultado válido (NUNCA trava em deadlock!) ---
  function firstValidResult(promises, timeoutMs) {
    return new Promise((resolve) => {
      let settled = false;
      let pending = promises.length;
      if (pending === 0) {
        resolve(null);
        return;
      }
      const timer = timeoutMs > 0
        ? setTimeout(() => {
            if (!settled) {
              settled = true;
              resolve(null);
            }
          }, timeoutMs)
        : null;

      for (let i = 0; i < promises.length; i++) {
        Promise.resolve(promises[i]).then((val) => {
          if (settled) return;
          if (val && val.ok) {
            settled = true;
            if (timer) clearTimeout(timer);
            resolve(val);
            return;
          }
          pending--;
          if (pending <= 0 && !settled) {
            settled = true;
            if (timer) clearTimeout(timer);
            resolve(null);
          }
        }).catch(() => {
          if (settled) return;
          pending--;
          if (pending <= 0 && !settled) {
            settled = true;
            if (timer) clearTimeout(timer);
            resolve(null);
          }
        });
      }
    });
  }

  // --- Lógica unificada de admissão de aliado pelo Host (idempotente por peerUid) ---
  function handleHostJoinRequest(msg, replyFn) {
    if (!activeRoom) return;
    if (activeRoom.mySlot !== undefined && activeRoom.mySlot !== 0) return; // Apenas o Host aceita entradas
    const peerUid = msg.peerUid || msg._fromUid || '';
    if (msg.v !== PROTOCOL) {
      if (typeof replyFn === 'function') {
        replyFn({ type: 'p2p_join_denied', _targetUid: peerUid || undefined,
          error: 'Versões diferentes do jogo. Atualize a página nos dois aparelhos e tente de novo.' });
      }
      return;
    }
    const currentPlayers = Array.isArray(activeRoom.players) ? activeRoom.players : [];
    const maxP = Math.max(2, Math.min(4, Number(activeRoom.maxPlayers) || 2));

    // Se este mesmo dispositivo/jogador já recebeu um slot segundos atrás por outro canal, reutiliza!
    let guestSlot = -1;
    if (peerUid) {
      guestSlot = currentPlayers.findIndex((p, idx) => idx > 0 && p && p.peerUid === peerUid);
    }
    if (guestSlot === -1) {
      guestSlot = currentPlayers.findIndex((p, idx) => idx > 0 && (!p || !p.connected || p.isAi));
    }
    if (guestSlot === -1 && currentPlayers.length < maxP) {
      guestSlot = currentPlayers.length;
    }

    if (guestSlot <= 0 || guestSlot >= maxP) {
      if (typeof replyFn === 'function') {
        replyFn({
          type: 'p2p_join_denied',
          _targetUid: peerUid || undefined,
          error: 'A sala ' + (activeRoom.roomCode || '') + ' já está lotada (' + maxP + '/' + maxP + ').'
        });
      }
      return;
    }

    const prev = currentPlayers[guestSlot] || {};
    const guestPlayer = {
      slot: guestSlot,
      name: msg.playerName || prev.name || ('Comandante P' + (guestSlot + 1)),
      ready: prev.peerUid === peerUid ? !!prev.ready : true,
      connected: true,
      isAi: false,
      peerUid: peerUid || prev.peerUid || ('slot_' + guestSlot)
    };
    currentPlayers[guestSlot] = guestPlayer;
    activeRoom.players = currentPlayers;

    guestPlayer.lastSeen = Date.now();

    const stateReply = {
      type: 'p2p_room_state',
      _mid: nextMsgId(),
      _fromUid: myInstanceUid,
      _targetUid: peerUid || undefined,
      room: Object.assign({}, activeRoom, {
        players: currentPlayers.map(p => p ? ({
          slot: p.slot,
          name: p.name,
          ready: !!p.ready,
          connected: !!p.connected,
          isAi: !!p.isAi
        }) : null).filter(Boolean)
      }),
      assignedSlot: guestSlot
    };

    if (typeof replyFn === 'function') {
      replyFn(stateReply);
    }

    emit('player_joined', { slot: guestSlot, player: guestPlayer, room: activeRoom });
    emit('room_state', { room: activeRoom });

    // Propaga estado atualizado para todos os aliados conectados em todos os canais
    sendWsMessage({
      type: 'room_state',
      room: stateReply.room
    });
  }

  // --- Processador unificado de mensagens P2P / Cloud Relay / BroadcastChannel ---
  function handleIncomingPeerMessage(msg, replyFn) {
    if (!msg || typeof msg !== 'object') return;
    if (msg._fromUid && msg._fromUid === myInstanceUid) return; // Ignora próprio eco

    // Pings diretos P2P / Relay para medir latência real entre os jogadores
    if (msg.type === 'p2p_ping') {
      const seen = activeRoom && activeRoom.mySlot === 0 && Array.isArray(activeRoom.players)
        ? activeRoom.players.find(p => p && p.peerUid === msg._fromUid) : null;
      if (seen) {
        seen.lastSeen = Date.now();
        if (!seen.connected) {
          seen.connected = true;
          emit('player_joined', { slot: seen.slot, player: seen, room: activeRoom });
          sendWsMessage({ type: 'room_state', room: activeRoom });
        }
      }
      if (typeof replyFn === 'function') {
        replyFn({
          type: 'p2p_pong',
          _fromUid: myInstanceUid,
          _targetUid: msg._fromUid,
          clientTs: msg.clientTs || Date.now()
        });
      }
      return;
    }
    if (msg.type === 'p2p_pong') {
      if (msg._targetUid && msg._targetUid !== myInstanceUid) return;
      if (msg.clientTs) {
        const lat = Math.max(1, Date.now() - Number(msg.clientTs));
        currentPing = lat;
        emit('ping_pong', { ping: lat });
      }
      return;
    }

    if (msg._targetUid && msg._targetUid !== myInstanceUid) return;

    if (msg.type === 'p2p_join_req') {
      handleHostJoinRequest(msg, replyFn);
      return;
    }

    // Deduplicação de eventos de jogo e de sala
    if (msg._mid && markOrCheckDuplicate(msg._mid)) return;

    if (msg.type === 'player_left' && activeRoom && activeRoom.mySlot === 0 && Array.isArray(activeRoom.players)) {
      const gone = activeRoom.players.find(p => p && p.slot === msg.slot);
      if (gone) gone.connected = false;
    }

    if (msg.type === 'player_ready' && activeRoom && Array.isArray(activeRoom.players) && typeof msg.slot === 'number') {
      const tp = activeRoom.players.find(pl => pl && pl.slot === msg.slot);
      if (tp) tp.ready = !!msg.ready;
    } else if ((msg.type === 'room_state' || msg.type === 'room_update' || msg.type === 'player_joined' ||
                msg.type === 'game_start') && msg.room && activeRoom) {
      // Apenas os clientes convidados adotam o snapshot completo de sala enviado pelo Host
      if (activeRoom.mySlot !== 0) {
        const keepSlot = activeRoom.mySlot;
        activeRoom = Object.assign(activeRoom, msg.room);
        activeRoom.mySlot = keepSlot;
      }
    }

    if (msg.type) emit(msg.type, msg);
    emit('message', msg);
  }

  // ==========================================================================
  // CAMADA 1: CLOUD WSS RELAY (MQTT 3.1.1 BINÁRIO SOBRE WEBSOCKET TLS)
  // Atravessa 100% de CGNAT residencial, 4G/5G móvel e redes diferentes sem servidor próprio!
  // ==========================================================================
  const PUBLIC_WSS_RELAYS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081',
    'wss://mqtt.eclipseprojects.io:443/mqtt' // porta 443: passa por redes que bloqueiam portas incomuns
  ];

  let relayClients = [];
  let relayRoomCode = '';
  let relayKeepAliveTimer = null;

  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    const s = unescape(encodeURIComponent(str));
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
    return arr;
  }

  function utf8Decode(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(bytes);
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(s)); } catch (_) { return s; }
  }

  function mqttEncodeVarLen(len) {
    const out = [];
    let x = len >>> 0;
    do {
      let b = x & 0x7f;
      x = x >>> 7;
      if (x > 0) b |= 0x80;
      out.push(b);
    } while (x > 0);
    return out;
  }

  function mqttDecodeVarLen(buf, offset) {
    let mult = 1;
    let val = 0;
    let idx = offset;
    while (idx < buf.length) {
      const b = buf[idx++];
      val += (b & 0x7f) * mult;
      if ((b & 0x80) === 0) return { value: val, nextOffset: idx };
      mult *= 128;
      if (mult > 2097152) return null;
    }
    return null;
  }

  function mqttBuildConnectPacket(clientId) {
    const cid = utf8Encode(clientId);
    // Variable Header MQTT 3.1.1: "MQTT" (00 04 4D 51 54 54), Level 4, CleanSession 0x02, KeepAlive 30s (00 1E)
    const vh = [0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x1e];
    const remLen = vh.length + 2 + cid.length;
    const varBytes = mqttEncodeVarLen(remLen);
    const pkt = new Uint8Array(1 + varBytes.length + remLen);
    let p = 0;
    pkt[p++] = 0x10;
    for (let i = 0; i < varBytes.length; i++) pkt[p++] = varBytes[i];
    for (let i = 0; i < vh.length; i++) pkt[p++] = vh[i];
    pkt[p++] = (cid.length >> 8) & 0xff;
    pkt[p++] = cid.length & 0xff;
    pkt.set(cid, p);
    return pkt;
  }

  function mqttBuildSubscribePacket(topic, packetId) {
    const tBytes = utf8Encode(topic);
    const pid = packetId || 1;
    const remLen = 2 + 2 + tBytes.length + 1;
    const varBytes = mqttEncodeVarLen(remLen);
    const pkt = new Uint8Array(1 + varBytes.length + remLen);
    let p = 0;
    pkt[p++] = 0x82;
    for (let i = 0; i < varBytes.length; i++) pkt[p++] = varBytes[i];
    pkt[p++] = (pid >> 8) & 0xff;
    pkt[p++] = pid & 0xff;
    pkt[p++] = (tBytes.length >> 8) & 0xff;
    pkt[p++] = tBytes.length & 0xff;
    pkt.set(tBytes, p);
    pkt[p + tBytes.length] = 0x00; // QoS 0
    return pkt;
  }

  function mqttBuildPublishPacket(topic, jsonStr) {
    const tBytes = utf8Encode(topic);
    const pBytes = utf8Encode(jsonStr);
    const remLen = 2 + tBytes.length + pBytes.length;
    const varBytes = mqttEncodeVarLen(remLen);
    const pkt = new Uint8Array(1 + varBytes.length + remLen);
    let p = 0;
    pkt[p++] = 0x30; // PUBLISH QoS 0
    for (let i = 0; i < varBytes.length; i++) pkt[p++] = varBytes[i];
    pkt[p++] = (tBytes.length >> 8) & 0xff;
    pkt[p++] = tBytes.length & 0xff;
    pkt.set(tBytes, p);
    pkt.set(pBytes, p + tBytes.length);
    return pkt;
  }

  function closeCloudRelay() {
    relayRoomCode = '';
    if (relayKeepAliveTimer) {
      clearInterval(relayKeepAliveTimer);
      relayKeepAliveTimer = null;
    }
    for (let i = 0; i < relayClients.length; i++) {
      const c = relayClients[i];
      c.closed = true;
      if (c.reconnTimer) clearTimeout(c.reconnTimer);
      if (c.sock) {
        try { c.sock.close(); } catch (_) {}
      }
    }
    relayClients = [];
  }

  function publishCloudRelay(payloadObj) {
    if (!relayClients.length || !relayRoomCode) return false;
    const enriched = Object.assign({}, payloadObj);
    if (!enriched._fromUid) enriched._fromUid = myInstanceUid;
    if (!enriched._mid && enriched.type !== 'p2p_ping' && enriched.type !== 'p2p_pong' && enriched.type !== 'p2p_join_req') {
      enriched._mid = nextMsgId();
    }
    const jsonStr = JSON.stringify(enriched);
    const topic = 'quarentenaz/v19/room/' + relayRoomCode;
    const pkt = mqttBuildPublishPacket(topic, jsonStr);
    let sentAny = false;
    for (let i = 0; i < relayClients.length; i++) {
      const rc = relayClients[i];
      if (rc.ready && rc.sock && rc.sock.readyState === WebSocket.OPEN) {
        try {
          rc.sock.send(pkt);
          sentAny = true;
        } catch (_) {}
      } else if (!rc.closed) {
        if (rc.outbox.length < 30) rc.outbox.push(pkt);
      }
    }
    return sentAny;
  }

  function setupCloudRelay(roomCode, onAnyBrokerReady, onRawMessage) {
    if (typeof WebSocket === 'undefined') return;
    const cleanKey = getCleanCodeKey(roomCode);
    if (!cleanKey) return;

    // Se já estiver inscrito exatamente nesta sala com pelo menos 1 broker ativo, reaproveita
    if (relayRoomCode === cleanKey && relayClients.some(c => !c.closed && c.ready && c.sock && c.sock.readyState === WebSocket.OPEN)) {
      if (typeof onAnyBrokerReady === 'function') onAnyBrokerReady();
      return;
    }

    closeCloudRelay();
    relayRoomCode = cleanKey;
    const topic = 'quarentenaz/v19/room/' + cleanKey;
    let notifiedReady = false;

    const connectSingleBroker = (brokerUrl, idx) => {
      const state = {
        url: brokerUrl,
        sock: null,
        ready: false,
        closed: false,
        rxBuf: new Uint8Array(0),
        outbox: [],
        reconnTimer: null,
        lastRx: Date.now()
      };
      relayClients.push(state);

      const openSock = () => {
        if (state.closed || relayRoomCode !== cleanKey) return;
        state.ready = false;
        state.rxBuf = new Uint8Array(0);
        state.lastRx = Date.now();
        let sock;
        try {
          sock = new WebSocket(brokerUrl, 'mqtt');
          sock.binaryType = 'arraybuffer';
        } catch (_) {
          return;
        }
        state.sock = sock;

        sock.onopen = () => {
          if (state.closed || state.sock !== sock) return;
          const cid = 'qz' + idx + '_' + randomSafeCode(10).toLowerCase();
          try { sock.send(mqttBuildConnectPacket(cid)); } catch (_) {}
        };

        sock.onmessage = async (ev) => {
          if (state.closed || state.sock !== sock) return;
          state.lastRx = Date.now();
          try {
            let chunk;
            if (ev.data instanceof ArrayBuffer) {
              chunk = new Uint8Array(ev.data);
            } else if (ArrayBuffer.isView(ev.data)) {
              chunk = new Uint8Array(ev.data.buffer, ev.data.byteOffset, ev.data.byteLength);
            } else if (typeof Blob !== 'undefined' && ev.data instanceof Blob) {
              chunk = new Uint8Array(await ev.data.arrayBuffer());
            } else {
              return;
            }

            if (state.rxBuf.length > 0) {
              const merged = new Uint8Array(state.rxBuf.length + chunk.length);
              merged.set(state.rxBuf, 0);
              merged.set(chunk, state.rxBuf.length);
              state.rxBuf = merged;
            } else {
              state.rxBuf = chunk;
            }

            let offset = 0;
            while (offset < state.rxBuf.length) {
              const headerByte = state.rxBuf[offset];
              const dec = mqttDecodeVarLen(state.rxBuf, offset + 1);
              if (!dec) break; // Aguarda próximo frame TCP
              const pktEnd = dec.nextOffset + dec.value;
              if (pktEnd > state.rxBuf.length) break; // Pacote incompleto

              const pktType = headerByte & 0xf0;
              const bodyStart = dec.nextOffset;

              if (pktType === 0x20) {
                // CONNACK: código 0 = autenticado -> envia SUBSCRIBE
                const retCode = state.rxBuf[bodyStart + 1];
                if (retCode === 0) {
                  try { sock.send(mqttBuildSubscribePacket(topic, 1)); } catch (_) {}
                }
              } else if (pktType === 0x90) {
                // SUBACK: verifica se a inscrição não foi recusada (0x80 = falha)
                const subRc = (bodyStart + 2 < pktEnd) ? state.rxBuf[bodyStart + 2] : 0;
                if (subRc !== 0x80) {
                  state.ready = true;
                  while (state.outbox.length > 0) {
                    const queued = state.outbox.shift();
                    try { sock.send(queued); } catch (_) {}
                  }
                  if (!notifiedReady) {
                    notifiedReady = true;
                    if (typeof onAnyBrokerReady === 'function') onAnyBrokerReady();
                  }
                }
              } else if (pktType === 0x30) {
                // PUBLISH recebido na sala
                const qos = (headerByte >> 1) & 0x03;
                const tLen = (state.rxBuf[bodyStart] << 8) | state.rxBuf[bodyStart + 1];
                let payloadOffset = bodyStart + 2 + tLen + (qos > 0 ? 2 : 0);
                if (payloadOffset <= pktEnd) {
                  const jsonBytes = state.rxBuf.subarray(payloadOffset, pktEnd);
                  const text = utf8Decode(jsonBytes);
                  const msg = JSON.parse(text);
                  if (typeof onRawMessage === 'function') onRawMessage(msg);
                  handleIncomingPeerMessage(msg, (replyObj) => publishCloudRelay(replyObj));
                }
              }

              offset = pktEnd;
            }

            if (offset > 0) {
              state.rxBuf = offset >= state.rxBuf.length ? new Uint8Array(0) : state.rxBuf.slice(offset);
            }
          } catch (_) {}
        };

        sock.onclose = () => {
          if (state.sock !== sock) return;
          state.ready = false;
          if (!state.closed && relayRoomCode === cleanKey) {
            state.reconnTimer = setTimeout(openSock, 1800);
          }
        };

        sock.onerror = () => {
          state.ready = false;
        };
      };

      // Conexão "meio aberta" (troca de Wi-Fi/4G, celular que dormiu) nunca fecha sozinha.
      state.revive = () => {
        const old = state.sock;
        if (old) {
          old.onopen = old.onmessage = old.onclose = old.onerror = null;
          try { old.close(); } catch (_) {}
        }
        if (state.reconnTimer) clearTimeout(state.reconnTimer);
        openSock();
      };

      openSock();
    };

    for (let i = 0; i < PUBLIC_WSS_RELAYS.length; i++) {
      connectSingleBroker(PUBLIC_WSS_RELAYS[i], i);
    }

    // Keep-alive MQTT (PINGREQ 0xC0 0x00) a cada 15s + medição de ping entre pares
    relayKeepAliveTimer = setInterval(() => {
      const pingReq = new Uint8Array([0xc0, 0x00]);
      for (let i = 0; i < relayClients.length; i++) {
        const rc = relayClients[i];
        if (Date.now() - rc.lastRx > RELAY_SILENCE_MS && rc.revive) {
          rc.revive();
        } else if (rc.ready && rc.sock && rc.sock.readyState === WebSocket.OPEN) {
          try { rc.sock.send(pingReq); } catch (_) {}
        }
      }
    }, 4000);

    startPeerLatencyLoop();
  }

  function startPeerLatencyLoop() {
    if (p2pPingTimer) clearInterval(p2pPingTimer);
    p2pPingTimer = setInterval(() => {
      if (!activeRoom) return;
      keepHostReachable();
      const pingMsg = { type: 'p2p_ping', _fromUid: myInstanceUid, clientTs: Date.now() };
      publishCloudRelay(pingMsg);
      if (activeRoom.mySlot === 0 && Array.isArray(activeRoom.players)) {
        for (const p of activeRoom.players) {
          if (p && p.slot > 0 && p.connected && !p.isAi && p.lastSeen && Date.now() - p.lastSeen > PEER_STALE_MS) {
            p.connected = false;
            emit('player_left', { slot: p.slot });
            sendWsMessage({ type: 'room_state', room: activeRoom });
          }
        }
      }
      if (webrtcConns && webrtcConns.length > 0) {
        for (const c of webrtcConns) {
          if (c && c.open) {
            try { c.send(pingMsg); } catch (_) {}
          }
        }
      }
    }, 4000);
  }

  // ==========================================================================
  // CAMADA 2: CLIENTE WEBSOCKET NATIVO DO SERVIDOR DEDICADO (OPCIONAL)
  // ==========================================================================
  let wsWanted = false;
  let reconnectAttempts = 0;
  let lastPongAt = 0;
  let wasConnectedOnce = false;
  let myPlayerName = 'Comandante';
  let pendingQueue = [];

  function buildWsUrl() {
    const srv = getEffectiveServerUrl();
    const wsProto = srv.startsWith('https:') ? 'wss:' : 'ws:';
    const hostPart = srv.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `${wsProto}//${hostPart}/ws`;
  }

  function announceRoomOnSocket() {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    if (activeRoom && (activeRoom.roomId || activeRoom.roomCode)) {
      try {
        ws.send(JSON.stringify({
          type: 'join_room',
          roomId: activeRoom.roomId,
          roomCode: activeRoom.roomCode,
          slot: activeRoom.mySlot || 0,
          playerName: myPlayerName,
          token: clientToken
        }));
      } catch (_) {}
    }
  }

  function scheduleReconnect() {
    if (!wsWanted || reconnectTimer) return;
    const srv = getEffectiveServerUrl();
    if (!customServerUrl && deadDefaultServer && srv === DEFAULT_PROD_SERVER_URL) return;
    reconnectAttempts++;
    const delay = Math.min(8000, 400 * Math.pow(2, Math.min(reconnectAttempts, 5)));
    emit('reconnecting', { attempt: reconnectAttempts, delay });
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      if (wsWanted) connectWebSocket();
    }, delay);
  }

  function connectWebSocket(customWsUrl) {
    if (typeof WebSocket === 'undefined') return false;
    const srv = getEffectiveServerUrl();
    if (!customWsUrl && !customServerUrl && deadDefaultServer && srv === DEFAULT_PROD_SERVER_URL) {
      return false;
    }
    wsWanted = true;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      return true;
    }

    const url = customWsUrl || buildWsUrl();

    try {
      const sock = new WebSocket(url);
      ws = sock;
      sock.onopen = () => {
        if (ws !== sock) return;
        wsConnected = true;
        reconnectAttempts = 0;
        lastPongAt = Date.now();
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        announceRoomOnSocket();
        const queued = pendingQueue; pendingQueue = [];
        for (const m of queued) { try { sock.send(JSON.stringify(m)); } catch (_) {} }
        sendWsMessage({ type: 'ping', clientTs: Date.now() });
        heartbeatTimer = setInterval(() => {
          if (Date.now() - lastPongAt > 16000) { try { sock.close(); } catch (_) {} return; }
          if (ws && wsConnected && ws.readyState === WebSocket.OPEN) {
            try { ws.send(JSON.stringify({ type: 'ping', clientTs: Date.now() })); } catch (_) {}
          }
        }, 4000);
        emit(wasConnectedOnce ? 'reconnected' : 'connected', { url });
        wasConnectedOnce = true;
      };

      sock.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'pong') {
            lastPongAt = Date.now();
            if (msg.clientTs || msg.ts) {
              const lat = Math.max(1, Date.now() - (msg.clientTs || msg.ts));
              currentPing = lat;
              emit('ping_pong', { ping: lat });
            }
            return;
          }
          if (msg._mid && markOrCheckDuplicate(msg._mid)) return;
          if ((msg.type === 'room_state' || msg.type === 'room_update' || msg.type === 'player_joined' ||
               msg.type === 'player_ready' || msg.type === 'game_start') && msg.room && activeRoom) {
            const keepSlot = activeRoom.mySlot;
            activeRoom = Object.assign(activeRoom, msg.room);
            activeRoom.mySlot = keepSlot;
          }
          if (msg.type) emit(msg.type, msg);
          emit('message', msg);
        } catch (_) {}
      };

      sock.onclose = () => {
        if (ws !== sock) return;
        wsConnected = false;
        if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
        if (!isLocalVirtualMode) emit('disconnected', {});
        scheduleReconnect();
      };

      sock.onerror = () => {
        wsConnected = false;
      };
      return true;
    } catch (_) {
      wsConnected = false;
      scheduleReconnect();
      return false;
    }
  }

  // ==========================================================================
  // CAMADA 3: WEBRTC P2P DIRETO (PEERJS + STUN + TURN TCP/UDP 80/443)
  // ==========================================================================
  let bc = null;
  let isLocalVirtualMode = false;
  let webrtcPeer = null;
  let webrtcConns = [];

  function closeWebRTC() {
    if (webrtcConns && webrtcConns.length) {
      for (const c of webrtcConns) {
        try { c.close(); } catch (_) {}
      }
      webrtcConns = [];
    }
    if (webrtcPeer) {
      try { webrtcPeer.destroy(); } catch (_) {}
      webrtcPeer = null;
    }
  }

  function getCleanRoomPeerId(code) {
    const clean = getCleanCodeKey(code).toLowerCase();
    return 'qz-coop-v19-' + clean;
  }

  // Inclui servidores STUN globais + servidores TURN públicos (UDP + TCP + TLS porta 443) para furar NAT Simétrico / 4G
  const DEFAULT_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
        'turns:openrelay.metered.ca:443?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ];

  function setupHostWebRTC(roomCode) {
    if (typeof Peer === 'undefined') return;
    closeWebRTC();
    const peerId = getCleanRoomPeerId(roomCode);
    try {
      webrtcPeer = new Peer(peerId, {
        debug: 0,
        config: {
          iceServers: DEFAULT_ICE_SERVERS,
          iceCandidatePoolSize: 10
        }
      });

      webrtcPeer.on('connection', (conn) => {
        if (!webrtcConns.includes(conn)) webrtcConns.push(conn);

        conn.on('data', (data) => {
          try {
            const msg = (typeof data === 'string') ? JSON.parse(data) : data;
            if (!msg || typeof msg !== 'object') return;

            handleIncomingPeerMessage(msg, (replyObj) => {
              try { conn.send(replyObj); } catch (_) {}
            });

            // Retransmite mensagens de aliados em topologia estrela para 3P/4P
            if (msg.type && msg.type !== 'p2p_join_req' && msg.type !== 'p2p_ping' && msg.type !== 'p2p_pong') {
              for (const other of webrtcConns) {
                if (other !== conn && other.open) {
                  try { other.send(msg); } catch (_) {}
                }
              }
            }
          } catch (_) {}
        });

        conn.on('close', () => {
          webrtcConns = webrtcConns.filter(c => c !== conn);
        });
      });

      webrtcPeer.on('disconnected', () => {
        // Essencial no celular quando o Host alterna para o WhatsApp para enviar o código!
        try {
          if (webrtcPeer && !webrtcPeer.destroyed) webrtcPeer.reconnect();
        } catch (_) {}
      });

      webrtcPeer.on('error', () => {
        // Se o ID estiver ocupado momentaneamente ou o broker oscilar, o Cloud WSS Relay garante 100% da sala!
      });
    } catch (_) {}
  }

  function connectGuestWebRTC(roomCode, playerName, onDenied) {
    if (typeof Peer === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      closeWebRTC();
      const targetPeerId = getCleanRoomPeerId(roomCode);
      let resolved = false;
      let retryTimer = null;

      const finish = (val) => {
        if (resolved) return;
        resolved = true;
        if (retryTimer) clearInterval(retryTimer);
        clearTimeout(timeout);
        resolve(val);
      };

      const timeout = setTimeout(() => finish(null), 15000);

      try {
        webrtcPeer = new Peer(null, {
          debug: 0,
          config: {
            iceServers: DEFAULT_ICE_SERVERS,
            iceCandidatePoolSize: 10
          }
        });

        const dial = () => {
          if (resolved || !webrtcPeer || webrtcPeer.destroyed) return;
          const conn = webrtcPeer.connect(targetPeerId, { reliable: true });
          webrtcConns.push(conn);

          const sendJoinReq = () => {
            if (conn && conn.open && !resolved) {
              try {
                conn.send({
                  type: 'p2p_join_req',
          v: PROTOCOL,
                  _fromUid: myInstanceUid,
                  peerUid: myInstanceUid,
                  playerName: playerName || 'Comandante Aliado'
                });
              } catch (_) {}
            }
          };

          conn.on('open', () => {
            sendJoinReq();
            if (retryTimer) clearInterval(retryTimer);
            retryTimer = setInterval(sendJoinReq, 1400);
          });

          conn.on('data', (data) => {
            try {
              const msg = (typeof data === 'string') ? JSON.parse(data) : data;
              if (!msg || typeof msg !== 'object') return;
              if (msg._targetUid && msg._targetUid !== myInstanceUid) return;

              if (msg.type === 'p2p_join_denied') {
                if (typeof onDenied === 'function') onDenied(msg.error);
                finish(null);
                return;
              }

              if (msg.type === 'p2p_room_state' && msg.room) {
                if (!resolved) {
                  isLocalVirtualMode = true;
                  activeRoom = msg.room;
                  activeRoom.mySlot = msg.assignedSlot !== undefined ? msg.assignedSlot : 1;
                  myPlayerName = playerName || myPlayerName;
                  startPeerLatencyLoop();
                  emit('room_joined', activeRoom);
                  finish({ ok: true, room: activeRoom, slot: activeRoom.mySlot, localMode: true, transport: 'webrtc' });
                  return;
                }
              }

              handleIncomingPeerMessage(msg, (replyObj) => {
                try { conn.send(replyObj); } catch (_) {}
              });
            } catch (_) {}
          });

          conn.on('close', () => {
            webrtcConns = webrtcConns.filter(c => c !== conn);
          });
        };
        webrtcPeer.on('open', () => { joinDiag.signal = true; dial(); });

        webrtcPeer.on('disconnected', () => {
          try { if (webrtcPeer && !webrtcPeer.destroyed) webrtcPeer.reconnect(); } catch (_) {}
        });

        webrtcPeer.on('error', (err) => {
          if (err && err.type === 'peer-unavailable') { joinDiag.unavailable = true; setTimeout(dial, 2000); return; }
          finish(null);
        });
      } catch (_) {
        finish(null);
      }
    });
  }

  // ==========================================================================
  // CAMADA 4: BROADCASTCHANNEL (ABAS NO MESMO NAVEGADOR)
  // ==========================================================================
  function closeBroadcastChannel() {
    if (bc) {
      try { bc.close(); } catch (_) {}
      bc = null;
    }
  }

  function setupBroadcastChannel(roomCode) {
    if (typeof BroadcastChannel === 'undefined') return;
    closeBroadcastChannel();
    const cleanCode = getCleanCodeKey(roomCode);
    if (!cleanCode) return;
    try {
      bc = new BroadcastChannel('qz_coop_' + cleanCode);
      bc.onmessage = (ev) => {
        try {
          const msg = ev.data;
          if (!msg || typeof msg !== 'object') return;
          handleIncomingPeerMessage(msg, (replyObj) => {
            try { if (bc) bc.postMessage(replyObj); } catch (_) {}
          });
        } catch (_) {}
      };
    } catch (_) {}
  }

  // ==========================================================================
  // RECUPERAÇÃO AUTOMÁTICA AO VOLTAR DO WHATSAPP / SEGUNDO PLANO NO CELULAR
  // ==========================================================================
  // Um Peer destruído nunca volta sozinho: sem isso o anfitrião ficava "invisível" para quem entrasse.
  function keepHostReachable() {
    if (joiningRoom || !activeRoom || activeRoom.mySlot !== 0 || typeof Peer === 'undefined') return;
    try {
      if (!webrtcPeer || webrtcPeer.destroyed) setupHostWebRTC(activeRoom.roomCode);
      else if (webrtcPeer.disconnected) webrtcPeer.reconnect();
    } catch (_) {}
  }

  function reviveActiveTransports() {
    if (joiningRoom || !activeRoom || !activeRoom.roomCode) return;
    try {
      if (webrtcPeer && webrtcPeer.disconnected && !webrtcPeer.destroyed) {
        webrtcPeer.reconnect();
      } else if (activeRoom.mySlot === 0 && (!webrtcPeer || webrtcPeer.destroyed) && typeof Peer !== 'undefined') {
        setupHostWebRTC(activeRoom.roomCode);
      }
    } catch (_) {}

    const cleanKey = getCleanCodeKey(activeRoom.roomCode);
    const hasOpenRelay = relayClients.some(c => !c.closed && c.ready && c.sock && c.sock.readyState === WebSocket.OPEN);
    if (cleanKey && !hasOpenRelay) {
      setupCloudRelay(activeRoom.roomCode, () => {
        if (activeRoom && activeRoom.mySlot === 0) {
          publishCloudRelay({ type: 'room_state', room: activeRoom });
        }
      });
    } else if (activeRoom && activeRoom.mySlot === 0) {
      publishCloudRelay({ type: 'room_state', room: activeRoom });
    }
  }

  try {
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reviveActiveTransports();
      });
    }
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('online', reviveActiveTransports);
      root.addEventListener('focus', reviveActiveTransports);
    }
  } catch (_) {}

  function disconnectWebSocket() {
    wsWanted = false;
    pendingQueue = [];
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (p2pPingTimer) { clearInterval(p2pPingTimer); p2pPingTimer = null; }
    const sock = ws;
    ws = null;
    wsConnected = false;
    if (sock) { try { sock.close(); } catch (_) {} }
    closeBroadcastChannel();
    closeCloudRelay();
    closeWebRTC();
  }

  function leaveRoom() {
    if (activeRoom && activeRoom.mySlot !== undefined) {
      if (activeRoom.mySlot === 0) sendWsMessage({ type: 'room_closed' });
      else sendWsMessage({ type: 'player_left', slot: activeRoom.mySlot });
    }
    disconnectWebSocket();
    activeRoom = null;
  }

  function sendWsMessage(payload) {
    if (!payload || typeof payload !== 'object') return false;
    const enriched = Object.assign({}, payload);
    if (!enriched._fromUid) enriched._fromUid = myInstanceUid;
    if (!enriched._mid && enriched.type !== 'ping' && enriched.type !== 'pong' && enriched.type !== 'p2p_ping' && enriched.type !== 'p2p_pong') {
      enriched._mid = nextMsgId();
      markOrCheckDuplicate(enriched._mid);
    }

    let sent = false;

    // 1. Servidor WebSocket Dedicado (se ativo)
    if (typeof WebSocket !== 'undefined' && ws && wsConnected && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(enriched));
        sent = true;
      } catch (_) {}
    }

    // 2. Cloud WSS Relay (MQTT sobre TLS — funciona entre quaisquer redes / 4G / Wi-Fi)
    if (enriched.type !== 'ping' && enriched.type !== 'pong') {
      if (publishCloudRelay(enriched)) sent = true;
    }

    // 3. WebRTC DataChannel Direto (baixa latência P2P)
    if (webrtcConns && webrtcConns.length > 0 && enriched.type !== 'ping' && enriched.type !== 'pong') {
      for (const c of webrtcConns) {
        if (c && c.open) {
          try {
            c.send(enriched);
            sent = true;
          } catch (_) {}
        }
      }
    }

    // 4. BroadcastChannel (abas no mesmo navegador)
    if (bc && enriched.type !== 'ping' && enriched.type !== 'pong') {
      try {
        bc.postMessage(enriched);
        sent = true;
      } catch (_) {}
    }

    if (!sent && wsWanted && enriched.type !== 'ping') {
      if (pendingQueue.length >= 60) pendingQueue.shift();
      pendingQueue.push(enriched);
      return true;
    }
    return sent;
  }

  // --- API Multiplayer: Salas, Pareamento (Matchmaking), Sincronização e Placares ---
  async function listRooms(mode) {
    const q = mode ? '?mode=' + encodeURIComponent(mode) : '';
    return await apiReq('/api/mp/rooms' + q, 'GET');
  }

  async function getRoomInfo(codeOrId) {
    if (!codeOrId) return null;
    return await apiReq('/api/mp/rooms/info?code=' + encodeURIComponent(codeOrId), 'GET');
  }

  async function createRoom(opts) {
    const o = opts || {};
    const rCode = normalizeRoomCode(o.roomCode) || ('QZ-' + randomSafeCode(6));
    const n = Math.max(2, Math.min(4, Number(o.maxPlayers) || 2));
    const hostName = o.playerName || 'Comandante';

    // Inicializa IMEDIATAMENTE a sala e os 3 canais diretos (sem esperar timeout de servidor!)
    const initialRoom = {
      roomId: 'local_' + rCode,
      roomCode: rCode,
      name: o.name || ('Esquadrão ' + rCode),
      mode: o.mode || 'coop',
      division: o.division || 'sectors',
      map: o.map || 'four',
      diff: o.diff || 'normal',
      seed: o.seed || ((Date.now() ^ 0x7fffffff) & 0x7fffffff),
      maxPlayers: n,
      status: 'waiting',
      players: [{ slot: 0, name: hostName, ready: true, connected: true, peerUid: myInstanceUid }],
      isLocalMode: true,
      createdAt: Date.now()
    };

    isLocalVirtualMode = true;
    activeRoom = initialRoom;
    activeRoom.mySlot = 0;
    myPlayerName = hostName;

    setupBroadcastChannel(rCode);
    setupCloudRelay(rCode);
    setupHostWebRTC(rCode);

    // Em paralelo, registra também no servidor dedicado se houver um online
    const register = async (timeoutMs) => {
      let res = null;
      try {
        res = await apiReq('/api/mp/rooms', 'POST', {
          name: o.name || ('Esquadrão ' + rCode),
          roomCode: rCode,
          mode: o.mode || 'coop',
          division: o.division || 'sectors',
          map: o.map || 'four',
          diff: o.diff || 'normal',
          seed: o.seed,
          maxPlayers: n,
          playerName: hostName,
          isPublic: o.isPublic !== false
        }, timeoutMs);
      } catch (_) {}
      return res;
    };
    const adopt = (res) => {
      // Preserva aliados que já tenham entrado via Cloud Relay / WebRTC durante o request HTTP!
      const alreadyJoined = (activeRoom && Array.isArray(activeRoom.players))
        ? activeRoom.players.filter(p => p && p.slot > 0 && p.connected)
        : [];
      isLocalVirtualMode = false;
      activeRoom = res.room;
      activeRoom.mySlot = 0;
      if (alreadyJoined.length > 0 && Array.isArray(activeRoom.players)) {
        for (const gp of alreadyJoined) {
          activeRoom.players[gp.slot] = gp;
        }
      }
      if (res.room.roomCode && res.room.roomCode !== rCode) {
        setupBroadcastChannel(res.room.roomCode);
        setupCloudRelay(res.room.roomCode);
        setupHostWebRTC(res.room.roomCode);
      }
      attachToRoomSocket();
      emit('room_joined', activeRoom);
      return res;
    };

    const res = await register(1800);
    if (res && res.ok && res.room) return adopt(res);

    // Servidor dedicado ainda acordando: assim que responder, a sala é registrada nele também
    if (res && res.networkError && !res.skippedDeadDefault) {
      wakeServer().then(async (up) => {
        const mine = () => activeRoom && activeRoom.mySlot === 0 && activeRoom.roomCode === rCode && isLocalVirtualMode && activeRoom.status === 'waiting';
        if (!up || !up.ok || !mine()) return;
        const later = await register(8000);
        if (later && later.ok && later.room && mine()) adopt(later);
      }).catch(() => {});
    }

    emit('room_joined', activeRoom);
    return { ok: true, room: activeRoom, localMode: true };
  }

  function attachToRoomSocket() {
    if (ws && ws.readyState === WebSocket.OPEN) {
      announceRoomOnSocket();
    } else {
      connectWebSocket();
    }
  }

  function connectGuestCloudRelay(roomCode, playerName, onDenied) {
    if (typeof WebSocket === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      let resolved = false;
      let retryTimer = null;

      const finish = (val) => {
        if (resolved) return;
        resolved = true;
        if (retryTimer) clearInterval(retryTimer);
        clearTimeout(timeout);
        resolve(val);
      };

      const timeout = setTimeout(() => finish(null), 15000);

      const sendJoin = () => {
        if (resolved) return;
        publishCloudRelay({
          type: 'p2p_join_req',
          v: PROTOCOL,
          _fromUid: myInstanceUid,
          peerUid: myInstanceUid,
          playerName: playerName || 'Comandante Aliado'
        });
      };

      setupCloudRelay(
        roomCode,
        () => {
          sendJoin();
          retryTimer = setInterval(sendJoin, 1100);
        },
        (msg) => {
          if (!msg || typeof msg !== 'object') return;
          if (msg._targetUid && msg._targetUid !== myInstanceUid) return;
          if (msg.type === 'p2p_join_denied') {
            if (typeof onDenied === 'function') onDenied(msg.error);
            finish(null);
            return;
          }
          if (msg.type === 'p2p_room_state' && msg.room && !resolved) {
            isLocalVirtualMode = true;
            activeRoom = msg.room;
            activeRoom.mySlot = msg.assignedSlot !== undefined ? msg.assignedSlot : 1;
            myPlayerName = playerName || myPlayerName;
            emit('room_joined', activeRoom);
            finish({ ok: true, room: activeRoom, slot: activeRoom.mySlot, localMode: true, transport: 'cloud-relay' });
          }
        }
      );
    });
  }

  async function joinRoom(opts) {
    const o = opts || {};
    const code = normalizeRoomCode(o.roomCode || o.roomId || '');
    if (!code || code.length < 7) {
      return { ok: false, error: 'Código de sala inválido. Digite o código de 6 caracteres exibido pelo Host (ex: QZ-8K4M9X).' };
    }

    if (activeRoom) leaveRoom();
    joiningRoom = true;
    try {
      return await connectToRoom(o, code);
    } finally {
      joiningRoom = false;
    }
  }

  let joinDiag = { signal: false, unavailable: false };

  async function connectToRoom(o, code) {
    joinDiag = { signal: false, unavailable: false };
    let deniedReason = '';
    const onDenied = (reason) => {
      if (reason) deniedReason = reason;
    };

    setupBroadcastChannel(code);

    // 1. Enlace Cloud WSS Relay (MQTT sobre TLS — funciona em 100% de 4G/5G, CGNAT, Wi-Fi e casas diferentes!)
    const relayPromise = connectGuestCloudRelay(code, o.playerName, onDenied);

    // 2. Enlace WebRTC P2P Direto (PeerJS + STUN + TURN)
    const p2pPromise = connectGuestWebRTC(code, o.playerName, onDenied);

    // 3. Enlace BroadcastChannel (Abas no mesmo navegador)
    let bcPromise = Promise.resolve(null);
    if (typeof BroadcastChannel !== 'undefined' && bc) {
      bcPromise = new Promise((resolve) => {
        let resolved = false;
        const tmpHandler = (ev) => {
          const msg = ev.data;
          if (!msg || typeof msg !== 'object') return;
          if (msg._targetUid && msg._targetUid !== myInstanceUid) return;
          if (msg.type === 'p2p_join_denied') {
            onDenied(msg.error);
            if (!resolved) {
              resolved = true;
              try { bc.removeEventListener('message', tmpHandler); } catch (_) {}
              resolve(null);
            }
            return;
          }
          if (msg.type === 'p2p_room_state' && msg.room && !resolved) {
            resolved = true;
            try { bc.removeEventListener('message', tmpHandler); } catch (_) {}
            isLocalVirtualMode = true;
            activeRoom = msg.room;
            activeRoom.mySlot = msg.assignedSlot !== undefined ? msg.assignedSlot : 1;
            myPlayerName = o.playerName || myPlayerName;
            emit('room_joined', activeRoom);
            resolve({ ok: true, room: activeRoom, slot: activeRoom.mySlot, localMode: true, transport: 'broadcast' });
          }
        };
        bc.addEventListener('message', tmpHandler);
        bc.postMessage({
          type: 'p2p_join_req',
          v: PROTOCOL,
          _fromUid: myInstanceUid,
          peerUid: myInstanceUid,
          playerName: o.playerName || 'Comandante'
        });
        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            try { bc.removeEventListener('message', tmpHandler); } catch (_) {}
            resolve(null);
          }
        }, 1200);
      });
    }

    // 4. Enlace Servidor Dedicado Backend (REST + WebSocket)
    const serverPromise = apiReq('/api/mp/rooms/join', 'POST', {
      roomId: o.roomId,
      roomCode: code,
      playerName: o.playerName || 'Comandante'
    }, 8000).then(res => {
      if (res && res.ok && res.room) {
        isLocalVirtualMode = false;
        activeRoom = res.room;
        activeRoom.mySlot = res.slot !== undefined ? res.slot : (activeRoom.players ? activeRoom.players.length - 1 : 1);
        myPlayerName = o.playerName || myPlayerName;
        attachToRoomSocket();
        emit('room_joined', activeRoom);
        return res;
      }
      if (res && res.error && !res.networkError && res.error.includes('lotada')) {
        onDenied(res.error);
      }
      return null;
    }).catch(() => null);

    // Retorna no instante em que QUALQUER transporte conectar, e NUNCA entra em deadlock se todos falharem!
    const winner = await firstValidResult([relayPromise, p2pPromise, bcPromise, serverPromise], 16000);
    if (winner && winner.ok) {
      return winner;
    }

    // Limpa conexões órfãs caso a sala realmente não exista
    closeCloudRelay();
    closeWebRTC();
    closeBroadcastChannel();

    if (deniedReason) {
      return { ok: false, error: deniedReason };
    }
    // o serviço de salas achou o anfitrião, mas a ligação entre as duas redes não fechou
    if (joinDiag.signal && !joinDiag.unavailable) {
      return { ok: false, error: 'A sala ' + code + ' existe, mas as duas redes não deixaram conectar. Um de vocês troque de rede (Wi-Fi ou 4G) e tente de novo.' };
    }
    return {
      ok: false,
      error: 'Sala ' + code + ' não encontrada. Confira o código e peça para quem criou a sala deixar o jogo aberto na tela (fora do WhatsApp) enquanto você entra.'
    };
  }

  async function updateRoom(opts) {
    const o = opts || {};
    const payload = Object.assign({
      roomId: activeRoom ? activeRoom.roomId : undefined,
      roomCode: activeRoom ? activeRoom.roomCode : undefined
    }, o);
    if (activeRoom) {
      if (o.map) activeRoom.map = o.map;
      if (o.diff) activeRoom.diff = o.diff;
      if (o.division) activeRoom.division = o.division;
      if (o.maxPlayers) activeRoom.maxPlayers = o.maxPlayers;
    }
    sendWsMessage({ type: 'room_update', room: activeRoom });
    return await apiReq('/api/mp/rooms/update', 'POST', payload);
  }

  async function startRoomMatch(opts) {
    const o = opts || {};
    const startedAt = Date.now();
    if (activeRoom) {
      activeRoom.status = 'playing';
      activeRoom.startedAt = startedAt;
      if (o.seed !== undefined) activeRoom.seed = o.seed;
      if (o.map) activeRoom.map = o.map;
      if (o.diff) activeRoom.diff = o.diff;
      if (o.division) activeRoom.division = o.division;
      if (o.maxPlayers) activeRoom.maxPlayers = o.maxPlayers;
      if (Array.isArray(o.players)) {
        // Mantém a identidade de cada aparelho: sem ela o Host não detecta quedas nem retornos.
        const before = Array.isArray(activeRoom.players) ? activeRoom.players : [];
        activeRoom.players = o.players.map((p) => {
          const old = before.find(q => q && q.slot === p.slot);
          return old && old.peerUid ? Object.assign({ peerUid: old.peerUid, lastSeen: Date.now() }, p) : Object.assign({}, p);
        });
      }
      if (o.sharedTechPerks) activeRoom.sharedTechPerks = o.sharedTechPerks;
      if (o.sharedCommander) activeRoom.sharedCommander = o.sharedCommander;
    }
    const payload = Object.assign({
      roomId: activeRoom ? activeRoom.roomId : undefined,
      roomCode: activeRoom ? activeRoom.roomCode : undefined,
      startedAt,
      room: activeRoom
    }, o);

    // Envia imediatamente por Cloud WSS Relay + WebRTC + BroadcastChannel + WebSocket
    sendWsMessage(Object.assign({ type: 'game_start' }, payload));
    const res = await apiReq('/api/mp/rooms/start', 'POST', payload);
    return res && res.ok ? res : { ok: true, room: activeRoom };
  }

  function broadcastCommand(cmd) {
    if (!cmd || typeof cmd !== 'object') return false;
    const packet = {
      type: 'cmd_broadcast',
      fromSlot: cmd.playerSlot !== undefined ? cmd.playerSlot : (activeRoom ? (activeRoom.mySlot || 0) : 0),
      command: cmd,
      ts: Date.now()
    };
    return sendWsMessage(packet);
  }

  function broadcastDonate(toSlotOrObj, pct, amount, fromSlot, balance) {
    let packet;
    if (toSlotOrObj && typeof toSlotOrObj === 'object') {
      packet = Object.assign({ type: 'coop_donate' }, toSlotOrObj);
    } else {
      const p = Number(pct) || 0.25;
      const amt = Number(amount) || 0;
      const bal = balance !== undefined ? Number(balance) : (p > 0 ? Math.round(amt / p) : amt);
      packet = {
        type: 'coop_donate',
        toSlot: Number(toSlotOrObj) || 0,
        pct: p,
        amount: amt,
        balance: bal,
        fromSlot: fromSlot !== undefined ? fromSlot : (activeRoom ? activeRoom.mySlot : 0),
        ts: Date.now()
      };
    }
    return sendWsMessage(packet);
  }

  function broadcastPing(kindOrObj, x, y, sender) {
    let packet;
    if (kindOrObj && typeof kindOrObj === 'object') {
      packet = Object.assign({ type: 'coop_ping' }, kindOrObj);
    } else {
      packet = {
        type: 'coop_ping',
        kind: kindOrObj || 'danger',
        x: Number(x) || 480,
        y: Number(y) || 320,
        sender: sender || 'Comandante',
        fromSlot: activeRoom ? activeRoom.mySlot : 0,
        ts: Date.now()
      };
    }
    return sendWsMessage(packet);
  }

  function broadcastVote(voteTypeOrObj, speed, voter) {
    let packet;
    if (voteTypeOrObj && typeof voteTypeOrObj === 'object') {
      packet = Object.assign({ type: 'coop_vote' }, voteTypeOrObj);
    } else {
      packet = {
        type: 'coop_vote',
        voteType: voteTypeOrObj || 'wave',
        speed: speed || 1,
        voter: voter || 'Comandante',
        fromSlot: activeRoom ? activeRoom.mySlot : 0,
        ts: Date.now()
      };
    }
    return sendWsMessage(packet);
  }

  function broadcastBaseSync(life) {
    return sendWsMessage({ type: 'base_sync', life: Math.max(0, Math.floor(life || 0)) });
  }

  async function setPlayerReady(ready) {
    const isReady = ready !== undefined ? !!ready : true;
    const mySlot = activeRoom ? (activeRoom.mySlot || 0) : 0;
    if (activeRoom && Array.isArray(activeRoom.players)) {
      const p = activeRoom.players.find(pl => pl && pl.slot === mySlot);
      if (p) p.ready = isReady;
    }
    sendWsMessage({
      type: 'player_ready',
      ready: isReady,
      slot: mySlot,
      room: mySlot === 0 ? activeRoom : undefined
    });
    return await apiReq('/api/mp/rooms/ready', 'POST', {
      roomId: activeRoom ? activeRoom.roomId : undefined,
      roomCode: activeRoom ? activeRoom.roomCode : undefined,
      slot: mySlot,
      ready: isReady
    });
  }

  async function wakeServer(onProgress) {
    const srv = getEffectiveServerUrl();

    // Se o servidor padrão de produção já foi detectado como inativo (404 no-server), ativa o modo Cloud Relay/P2P na hora!
    if (!customServerUrl && deadDefaultServer && srv === DEFAULT_PROD_SERVER_URL) {
      if (typeof onProgress === 'function') {
        onProgress({
          status: 'timeout',
          attempt: 1,
          serverUrl: srv,
          message: 'Rede Global P2P + Cloud Relay ativa! Conecte de qualquer internet usando apenas o código da sala.'
        });
      }
      return { ok: false, p2pActive: true, error: 'Modo Cloud Relay / P2P ativo' };
    }

    if (Date.now() - lastServerOk < 25000 && lastServerData) {
      if (typeof onProgress === 'function') {
        onProgress({
          status: 'ready',
          attempt: 1,
          elapsed: 0,
          serverUrl: srv,
          data: lastServerData,
          message: 'Servidor operacional e conectado!'
        });
      }
      return { ok: true, data: lastServerData };
    }

    if (activeWakePromise) {
      return await activeWakePromise;
    }

    activeWakePromise = (async () => {
      try {
        const isLocal = srv.includes('localhost') || srv.includes('127.0.0.1') || srv.includes('192.168.') || srv.includes('10.') || srv.includes('172.');
        const maxAttempts = isLocal ? 2 : (customServerUrl ? 6 : 20);   // um servidor gratuito leva ~1 min para acordar
        const intervalMs = isLocal ? 700 : 1800;
        let attempt = 0;
        const startT = Date.now();

        while (attempt < maxAttempts) {
          attempt++;
          const elapsed = Math.round((Date.now() - startT) / 1000);
          if (typeof onProgress === 'function' && (customServerUrl || attempt > 1)) {
            onProgress({
              status: 'waking',
              attempt,
              maxAttempts,
              elapsed,
              serverUrl: srv,
              message: attempt === 1
                ? 'Verificando enlace tático...'
                : `Acordando servidor dedicado (${attempt}/${maxAttempts}) — ~${elapsed}s...`
            });
          }

          try {
            const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
            const to = controller ? setTimeout(() => controller.abort(), isLocal ? 1200 : 2800) : null;
            const res = await root.fetch(srv + '/health', {
              method: 'GET',
              signal: controller ? controller.signal : undefined
            });
            if (to) clearTimeout(to);
            if (res && res.ok) {
              const data = await res.json().catch(() => ({}));
              lastServerOk = Date.now();
              lastServerData = data;
              if (typeof onProgress === 'function') {
                onProgress({
                  status: 'ready',
                  attempt,
                  elapsed,
                  serverUrl: srv,
                  data,
                  message: 'Servidor operacional e conectado!'
                });
              }
              return { ok: true, data };
            }
            // Se o serviço Render não existir (404 / no-server), encerra na hora sem esperar 45 segundos!
            if (res && (res.status === 404 || res.status === 410 || res.status === 405)) {
              if (!customServerUrl && srv === DEFAULT_PROD_SERVER_URL) {
                deadDefaultServer = true;
              }
              break;
            }
          } catch (err) {
            if (!customServerUrl && !isLocal && !(err && err.name === 'AbortError')) {
              if (srv === DEFAULT_PROD_SERVER_URL) deadDefaultServer = true;
              break;
            }
          }

          if (attempt < maxAttempts) {
            await new Promise(r => setTimeout(r, intervalMs));
          }
        }

        if (typeof onProgress === 'function') {
          onProgress({
            status: 'timeout',
            attempt,
            serverUrl: srv,
            message: 'Rede Global P2P + Cloud Relay ativa! Conecte amigos de qualquer Wi-Fi ou 4G/5G pelo código da sala.'
          });
        }
        return { ok: false, p2pActive: true, error: 'Modo Cloud Relay / P2P ativo' };
      } finally {
        activeWakePromise = null;
      }
    })();

    return await activeWakePromise;
  }

  async function matchmake(opts) {
    const o = opts || {};
    const res = await apiReq('/api/mp/matchmaking', 'POST', {
      mode: o.mode || 'coop',
      map: o.map || 'four',
      diff: o.diff || 'normal',
      playerName: o.playerName || 'Comandante'
    });
    if (res && res.ok && res.room) {
      activeRoom = res.room;
      attachToRoomSocket();
      emit('room_joined', activeRoom);
    }
    return res;
  }

  async function syncWaveAndCommands(syncPayload) {
    const p = syncPayload || {};
    const roomId = p.roomId || (activeRoom && activeRoom.roomId);
    if (!roomId) return { ok: false, error: 'Nenhuma sala multiplayer ativa' };

    const cmds = Array.isArray(p.commands) ? p.commands : [];
    for (let i = 0; i < cmds.length; i++) {
      const check = validateActionCommand(cmds[i]);
      if (!check.valid) return { ok: false, error: check.reason };
    }

    const packet = {
      roomId,
      wave: Number(p.wave) || 0,
      tick: Number(p.tick) || 0,
      stateHash: Number(p.stateHash) >>> 0,
      commands: cmds
    };

    sendWsMessage(Object.assign({ type: 'wave_sync' }, packet));
    return await apiReq('/api/mp/sync', 'POST', packet);
  }

  async function submitMultiplayerScore(scorePayload) {
    const s = scorePayload || {};
    const sig = root.QZ_SECURITY
      ? root.QZ_SECURITY.computeDigitalSignature('mp_score', {
          mode: s.mode || 'coop',
          wave: Number(s.wave) || 0,
          kills: Number(s.kills) || 0,
          map: s.map || 'four'
        })
      : '';
    return await apiReq('/api/mp/scores', 'POST', Object.assign({}, s, { matchSeal: sig }));
  }

  async function getMultiplayerLeaderboard(mode) {
    const q = mode ? '?mode=' + encodeURIComponent(mode) : '';
    return await apiReq('/api/mp/scores' + q, 'GET');
  }

  /** Situação real dos canais, para a tela de sala não prometer o que não tem. */
  function getTransportHealth() {
    const open = relayClients.filter(c => !c.closed && c.ready && c.sock && c.sock.readyState === WebSocket.OPEN).length;
    return {
      relaysOpen: open,
      relays: relayClients.map(c => ({ age: Date.now() - c.lastRx, buf: c.rxBuf.length, ready: c.ready })),
      relaysTotal: relayClients.length,
      p2pReady: !!(webrtcPeer && webrtcPeer.open),
      server: !!(ws && wsConnected)
    };
  }

  const QZ_NET_MP = {
    getTransportHealth,
    setClientToken(tk) { clientToken = tk; },
    setServerUrl,
    getServerUrl,
    getEffectiveServerUrl,
    getCurrentPing,
    normalizeRoomCode,
    setPlayerReady,
    wakeServer,
    leaveRoom,
    disconnect: disconnectWebSocket,
    getActiveRoom() { return activeRoom; },
    isConnected() {
      const relayOk = relayClients.some(c => !c.closed && c.ready && c.sock && c.sock.readyState === WebSocket.OPEN);
      const rtcOk = webrtcConns.some(c => c && c.open);
      return !!((ws && wsConnected) || relayOk || rtcOk);
    },
    getStatus() {
      const relayOk = relayClients.some(c => !c.closed && c.ready && c.sock && c.sock.readyState === WebSocket.OPEN);
      const rtcOk = webrtcConns.some(c => c && c.open);
      return {
        wsConnected,
        relayConnected: relayOk,
        webrtcConnected: rtcOk,
        activeRoom: activeRoom ? activeRoom.roomId : null,
        roomCode: activeRoom ? activeRoom.roomCode : null,
        mySlot: activeRoom ? (activeRoom.mySlot || 0) : 0
      };
    },
    on,
    validateActionCommand,
    connectWebSocket,
    sendWsMessage,
    listRooms,
    getRoomInfo,
    createRoom,
    joinRoom,
    updateRoom,
    startRoomMatch,
    broadcastCommand,
    broadcastDonate,
    broadcastPing,
    broadcastVote,
    broadcastBaseSync,
    matchmake,
    syncWaveAndCommands,
    submitMultiplayerScore,
    getMultiplayerLeaderboard
  };

  root.QZ_NET_MP = QZ_NET_MP;
})(typeof globalThis !== 'undefined' ? globalThis : window);
