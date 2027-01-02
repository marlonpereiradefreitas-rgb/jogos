/* Quarentena Z — ajuste de equilíbrio do dano (regras 6).
 * Multiplica o dano (direto, fogo, veneno e fera) sem mexer em preços.
 * base: torre sem melhoria; top: linha Alfa, Bravo e Charlie no nível 5 (entre os dois, proporcional);
 * asc: torre ascendida. Partidas salvas em regras antigas não usam esta tabela. */
(function (root) {
  'use strict';
  const T = {
    beacon:      { asc: 1.08 },
    gunner:      { base: 1.05, asc: 1.1 },
    sniper:      { top: [1, 1.05, .82] },
    mortar:      { base: .92 },
    flame:       { base: .9, top: [.55, .34, .78] },
    tesla:       { top: [1.08, 1.3, 1.25] },
    ice:         { base: 1.15, top: [.95, .72, 1.1], asc: 0.84 },
    poison:      { base: 1.3, top: [1.6, .95, 1.8], asc: 1.2 },
    antitank:    { base: .55, top: [.6, .58, .42], asc: 0.92 },
    archer:      { base: 1.05, top: [1.25, 1.2, .74] },
    boomerang:   { top: [1.25, 1.05, .95] },
    engineer:    { top: [1.15, .9, 1.35] },
    radar:       { top: [1.35, 1.25, .75] },
    shotgun:     { top: [1, 1.08, .74], asc: 1.12 },
    drone:       { top: [1.4, 1.05, .9] },
    demolition:  { base: .5, top: [.45, .55, .45], asc: 0.9 },
    railgun:     { base: .55, top: [.52, .55, .95], asc: 0.88 },
    medstation:  { base: 1.25, top: [1.35, 1.4, 1.35], asc: 1.18 },
    acid:        { top: [1.35, 1, 1.25], asc: 1.22 },
    nanomed:     { base: 1.2, top: [1.35, .95, 1.45], asc: 1.18 },
    dartgun:     { base: .9, top: [.52, .3, .95], asc: 0.9 },
    dino:        { flat: true, top: [.52, .48, .95], asc: 1.35 },
    minefactory: { base: .6, top: [.42, .35, .95] }
  };
  function factor(key, levels, paragon) {
    const e = T[key]; if (!e) return 1;
    if (paragon) return e.asc || 1;
    const base = e.base || 1;
    let best = 0, path = -1;
    for (let i = 0; i < 3; i++) if ((levels[i] || 0) > best) { best = levels[i]; path = i; }
    if (path < 0 || !e.top) return base;
    return e.flat ? e.top[path] : base + (e.top[path] - base) * Math.min(5, best) / 5;
  }
  function apply(s, f) { if (f === 1) return; for (const k of ['dmg', 'burnDps', 'poisonDps', 'dinoDmg']) if (s[k]) s[k] *= f; }
  const api = { TABLE: T, factor, apply };
  root.QZ_BALANCE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
