/* Quarentena Z — modos de jogo. Só dados: o jogo aplica. Vale para partidas solo. */
(function (root) {
  'use strict';
  const MODES = {
    padrao:   { name: 'Padrão', ico: '🛡', color: '#38bdf8', desc: 'As regras normais.' },
    bolso:    { name: 'Bolso Vazio', ico: '🪙', color: '#fbbf24', desc: 'Cada abate rende só 70% das moedas.', reward: .7 },
    blindada: { name: 'Horda Blindada', ico: '🦾', color: '#94a3b8', desc: 'Infectados com +35% de vida e +8% de velocidade.', hp: 1.35, speed: 1.08 },
    ultima:   { name: 'Última Vida', ico: '💔', color: '#f43f5e', desc: 'A base tem 1 de vida. Nada pode passar.', life: 1 },
    recruta:  { name: 'Só Recrutas', ico: '🎒', color: '#4ade80', desc: 'Apenas torres de até 360 moedas.', maxCost: 360 },
    ferro:    { name: 'Punho de Ferro', ico: '⛓', color: '#c084fc', desc: 'Sem vender torres, sem poderes e sem chamadas táticas.', noSell: true, noPowers: true }
  };
  const api = { MODES, IDS: Object.keys(MODES), get: id => MODES[id] || MODES.padrao, allows: (id, def) => !(MODES[id] || MODES.padrao).maxCost || def.cost <= MODES[id].maxCost };
  root.QZ_MODES = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
