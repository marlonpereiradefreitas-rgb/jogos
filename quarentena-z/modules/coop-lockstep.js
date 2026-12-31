// ============================================================================
// QUARENTENA Z — SINCRONIZAÇÃO CO-OP POR RELÓGIO DO HOST (lockstep)
//
// A simulação é determinística (o save já funciona por replay). Então, em vez de
// cada aparelho rodar no próprio relógio, o HOST é a referência:
//   - o convidado PEDE um comando (ls_req); o Host valida e o carimba com o tick;
//   - todos aplicam o mesmo comando no mesmo tick (ls_cmd);
//   - o Host anuncia até onde a simulação pode avançar (ls_clock);
//   - se um pacote se perder, o convidado pede reenvio (ls_resync). Quem entra
//     no meio da partida (ou volta de uma queda) reconstrói tudo pelo histórico.
// ============================================================================
(function (root) {
  'use strict';

  const CLOCK_MS = 100;      // intervalo do relógio do Host
  const RESYNC_MS = 600;     // intervalo mínimo entre pedidos de reenvio
  const STALE_MS = 2500;     // sem relógio por este tempo = aguardando o Host
  const BATCH = 40;          // comandos por pacote de reenvio

  function create(api) {
    const S = {
      role: null,            // 'host' | 'guest' | null
      epoch: 0,              // muda a cada nova partida/reinício
      log: [],               // comandos carimbados, em ordem (índice = seq)
      start: null,           // dados para montar a partida
      maxTick: 0,            // convidado: até onde pode simular
      nextSeq: 0,            // convidado: próximo comando a aplicar
      lastClockAt: 0,
      lastResyncAt: 0,
      hostPaused: false,
      pending: new Map(),    // convidado: pedidos aguardando confirmação
      reqSeq: 0,
      seenReq: new Set(),
      timer: null,
      lastTimerAt: 0
    };

    const now = () => Date.now();
    const send = (msg) => api.send(msg);

    function reset(role) {
      stop();
      S.role = role;
      S.log = [];
      S.maxTick = 0;
      S.nextSeq = 0;
      S.lastClockAt = now();
      S.lastResyncAt = 0;
      S.hostPaused = false;
      S.pending.clear();
      S.seenReq.clear();
    }

    function stop() {
      if (S.timer) { clearInterval(S.timer); S.timer = null; }
      S.role = null;
    }

    // ---------------------------------------------------------------- HOST
    function sendClock() {
      if (S.role !== 'host') return;
      send({
        type: 'ls_clock',
        epoch: S.epoch,
        tick: api.tick(),
        count: S.log.length,
        paused: api.paused(),
        speed: api.speed(),
        life: api.life(),
        start: S.start
      });
    }

    function onTimer() {
      if (S.role !== 'host') return;
      // Aba em segundo plano: o requestAnimationFrame para, então o relógio
      // mantém a simulação andando para os aliados não congelarem.
      const t = now();
      const dt = Math.min(1.5, (t - S.lastTimerAt) / 1000);
      S.lastTimerAt = t;
      if (api.hidden()) api.runHidden(dt);
      sendClock();
    }

    function hostStart(start) {
      reset('host');
      S.epoch = now() % 1e9;
      S.start = start;
      S.lastTimerAt = now();
      S.timer = setInterval(onTimer, CLOCK_MS);
      sendClock();
    }

    /** Reinício da missão: nova época, histórico vazio. */
    function hostRestart(seed) {
      if (S.role !== 'host') return;
      S.epoch += 1;
      S.log = [];
      S.start = Object.assign({}, S.start, { seed });
      sendClock();
    }

    /** Registra um comando já aplicado no Host e o anuncia. */
    function hostRecord(cmd, slot, rid) {
      if (S.role !== 'host') return;
      const entry = { seq: S.log.length, tick: api.tick(), slot, rid: rid || null, cmd };
      S.log.push(entry);
      send({ type: 'ls_cmd', epoch: S.epoch, entries: [entry] });
    }

    function onRequest(msg) {
      if (S.role !== 'host' || msg.epoch !== S.epoch || !msg.cmd) return;
      const slot = msg.slot | 0;
      if (slot <= 0 || slot > 3) return;
      const rid = String(msg.rid || '');
      if (!rid || S.seenReq.has(rid)) return;
      S.seenReq.add(rid);
      const reason = api.hostExecute(msg.cmd, slot, rid);
      if (reason) send({ type: 'ls_reject', epoch: S.epoch, slot, rid, reason });
    }

    function onResync(msg) {
      if (S.role !== 'host' || msg.epoch !== S.epoch) return;
      const from = Math.max(0, msg.from | 0);
      for (let i = from; i < S.log.length; i += BATCH) {
        send({ type: 'ls_cmd', epoch: S.epoch, entries: S.log.slice(i, i + BATCH) });
      }
      sendClock();
    }

    // ------------------------------------------------------------ CONVIDADO
    const buffer = new Map(); // seq -> entry

    function guestStart() {
      reset('guest');
      S.epoch = 0;
      buffer.clear();
    }

    function guestRequest(cmd, slot, cost) {
      if (S.role !== 'guest') return false;
      const rid = slot + ':' + now().toString(36) + ':' + (++S.reqSeq);
      S.pending.set(rid, { cost: cost || 0, at: now() });
      send({ type: 'ls_req', epoch: S.epoch, slot, rid, cmd });
      return true;
    }

    /** Moedas já comprometidas em pedidos ainda não confirmados. */
    function reserved() {
      let total = 0;
      const limit = now() - 6000;
      S.pending.forEach((p, rid) => {
        if (p.at < limit) S.pending.delete(rid);
        else total += p.cost;
      });
      return total;
    }

    function askResync() {
      const t = now();
      if (t - S.lastResyncAt < RESYNC_MS) return;
      S.lastResyncAt = t;
      send({ type: 'ls_resync', epoch: S.epoch, from: S.nextSeq });
    }

    function onClock(msg) {
      if (S.role !== 'guest' || !msg.start) return;
      S.lastClockAt = now();
      if (msg.epoch !== S.epoch) {
        S.epoch = msg.epoch;
        S.start = msg.start;
        S.nextSeq = 0;
        S.maxTick = 0;
        S.pending.clear();
        buffer.clear();
        api.guestBegin(msg.start);
      }
      S.hostPaused = !!msg.paused;
      api.guestState(msg);
      // Só libera o avanço quando já temos todos os comandos até este relógio.
      let have = S.nextSeq;
      while (buffer.has(have)) have++;
      if (have >= msg.count) {
        S.maxTick = Math.max(S.maxTick, msg.tick | 0);
        S.hostLife = { tick: msg.tick | 0, life: msg.life };
      } else {
        askResync();
      }
    }

    function onCommands(msg) {
      if (S.role !== 'guest' || msg.epoch !== S.epoch || !Array.isArray(msg.entries)) return;
      for (const e of msg.entries) {
        if (e && e.seq >= S.nextSeq) buffer.set(e.seq, e);
      }
    }

    function onReject(msg) {
      if (S.role !== 'guest' || msg.epoch !== S.epoch) return;
      if (!S.pending.delete(msg.rid)) return;
      api.rejected(String(msg.reason || 'Ação recusada pelo Host'));
    }

    function applyDue() {
      let e;
      while ((e = buffer.get(S.nextSeq)) && e.tick <= api.tick()) {
        buffer.delete(S.nextSeq);
        S.nextSeq++;
        if (e.rid) S.pending.delete(e.rid);
        api.guestExecute(e.cmd, e.slot);
      }
    }

    /** Avança a simulação do convidado. `steps` = passos que o relógio local pediria. */
    function guestAdvance(steps) {
      if (S.role !== 'guest' || !S.epoch) return;
      const behind = S.maxTick - api.tick();
      // Atrasado (rede lenta, aba minimizada, entrou no meio): recupera mais rápido.
      let budget = behind > 30 ? behind - 12 : steps;
      // Host pausado: termina de alcançar o tick dele antes de parar.
      if (S.hostPaused) budget = behind;
      const t0 = performance.now();
      applyDue();
      while (budget >= 1 && api.tick() < S.maxTick && api.running()) {
        api.step();
        budget -= 1;
        applyDue();
        if (performance.now() - t0 > 20) break;
      }
      if (S.hostLife && S.hostLife.tick === api.tick()) api.correctLife(S.hostLife.life);
    }

    return {
      hostStart, hostRestart, hostRecord, sendClock,
      guestStart, guestRequest, guestAdvance, reserved,
      onRequest, onResync, onClock, onCommands, onReject,
      stop,
      role: () => S.role,
      debug: () => ({ role: S.role, epoch: S.epoch, maxTick: S.maxTick, nextSeq: S.nextSeq, buffered: buffer.size,
        hostPaused: S.hostPaused, clockAge: now() - S.lastClockAt, log: S.log.length }),
      behind: () => Math.max(0, S.maxTick - api.tick()),
      waiting: () => S.role === 'guest' && !S.hostPaused && now() - S.lastClockAt > STALE_MS
    };
  }

  root.QZ_LOCKSTEP = { create };
})(typeof globalThis !== 'undefined' ? globalThis : window);
