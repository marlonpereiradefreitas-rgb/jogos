/* Quarentena Z — XP de torre (como no Bloons TD6): cada torre começa com 0.
 * XP libera o upgrade (uma vez, para sempre); moedas compram dentro da partida.
 * Só mexe no que o jogador pode pedir: a simulação (replay e salas online) não muda. */
(function (root) {
  'use strict';
  const KEY = 'qz_txp_v2';
  const COST = [40, 120, 300, 700, 1500];          // XP por nível de uma linha
  const WAVE = w => 10 + Math.min(60, 2 * w);      // XP por onda concluída, para cada tipo de torre em campo
  let data = null, dirty = false;
  function load() {
    if (data) return data;
    try { data = JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
    if (!data.x) data.x = {}; if (!data.u) data.u = {};
    return data;
  }
  const levels = k => load().u[k] || [0, 0, 0];
  const total = k => Math.floor(+load().x[k] || 0);
  const spent = k => levels(k).reduce((s, n) => s + COST.slice(0, n).reduce((a, b) => a + b, 0), 0);
  const api = {
    KEY, COST, WAVE,
    total,
    wallet: k => Math.max(0, total(k) - spent(k)),
    level: (k, path) => levels(k)[path] || 0,
    unlocked: (k, path, level) => (levels(k)[path] || 0) >= level,
    nextCost: (k, path) => COST[levels(k)[path] || 0] || 0,
    add(k, n) { if (!k || !(n > 0)) return; const d = load(); d.x[k] = (+d.x[k] || 0) + n; dirty = true; },
    unlock(k, path) {
      const l = levels(k), n = l[path] || 0;
      if (n >= COST.length || api.wallet(k) < COST[n]) return false;
      const next = l.slice(); next[path] = n + 1; load().u[k] = next; dirty = true; api.save();
      return true;
    },
    all: () => load().x,
    save() { if (!dirty) return; dirty = false; try { root.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
    reload() { data = null; dirty = false; }
  };
  root.QZ_XP = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
