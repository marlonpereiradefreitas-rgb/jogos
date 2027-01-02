/* Quarentena Z — medalhas desenhadas em SVG: uma forma por dificuldade e por modo de jogo. */
(function (root) {
  'use strict';
  const O = '#0a0d16';
  // cores: claro, médio, escuro, fita
  const C = {
    easy: ['#ffd9ac', '#cd7a32', '#6e350c', '#3f9d4a'], normal: ['#ffffff', '#aeb9cc', '#4d586e', '#2f7de0'],
    hard: ['#fff6b8', '#f2b01e', '#8a5600', '#d93636'], apocalypse: ['#f6caff', '#a126d9', '#350660', '#14121c'],
    bolso: ['#b8ffd6', '#1fbf6a', '#06573a', '#ffd24a'], blindada: ['#d8ecff', '#5f8bc4', '#1d3358', '#8ea4c4'],
    ultima: ['#ffc2cd', '#ee3458', '#6e0a22', '#fff1f3'], recruta: ['#e6f7a8', '#86a82c', '#35460a', '#c9a45a'], ferro: ['#e3e6ee', '#7d8698', '#232833', '#ff8a2a']
  };
  const P = (d, f, w, extra) => '<path d="' + d + '" fill="' + f + '" stroke="' + O + '" stroke-width="' + (w === undefined ? 2 : w) + '" stroke-linejoin="round"' + (extra || '') + '/>';
  const star = (cx, cy, R, r, n, rot) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (rot || -Math.PI / 2) + i * Math.PI / n, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return d + 'Z'; };
  const circle = (cx, cy, r, f, w, s) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '" stroke="' + (s || O) + '" stroke-width="' + (w === undefined ? 2 : w) + '"/>';
  const ribbon = c => P('M14 2L28 24L20 28L6 8Z', c) + P('M50 2L36 24L44 28L58 8Z', c) + '<path d="M17 5L29 23M47 5L35 23" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none"/>';
  const SHAPES = {
    // bronze: disco com folha de louro
    easy: g => circle(32, 40, 20, g) + circle(32, 40, 14, 'none', 1.6, '#6e350c') + P(star(32, 40, 10, 4.4, 5), '#fff3dc', 1.4) + P('M17 44Q18 55 30 56Q23 51 22 43ZM47 44Q46 55 34 56Q41 51 42 43Z', '#6fbf4a', 1.2),
    // prata: estrela de oito pontas
    normal: g => P(star(32, 40, 23, 15, 8), g) + circle(32, 40, 12, g, 1.8) + P(star(32, 40, 9, 3.8, 5), '#2f7de0', 1.4),
    // ouro: disco dentado com coroa
    hard: g => P(star(32, 41, 22, 18.5, 16), g) + circle(32, 41, 14, g, 1.6) + P('M22 47L22 33L27 38L32 30L37 38L42 33L42 47Z', '#fff4a8', 1.8) + circle(32, 44, 2.2, '#d93636', 1),
    // apocalipse: brasão com chifres e risco biológico
    apocalypse: g => P('M11 26Q10 16 18 13Q17 22 25 25ZM53 26Q54 16 46 13Q47 22 39 25Z', '#ffe9ff', 1.6) + P('M32 20L52 28L48 50L32 62L16 50L12 28Z', g, 2.4) + circle(32, 40, 11, '#1a0530', 1.6) +
      '<g fill="none" stroke="#e9a8ff" stroke-width="2.6"><circle cx="32" cy="35" r="5"/><circle cx="27.6" cy="43" r="5"/><circle cx="36.4" cy="43" r="5"/></g>' + circle(32, 40.4, 2.2, '#fff', 0),
    // bolso apertado: saquinho de moedas
    bolso: g => P('M24 26L40 26L37 31Q54 40 50 52Q47 60 32 60Q17 60 14 52Q10 40 27 31Z', g, 2.2) + P('M24 26L22 20L28 22L32 18L36 22L42 20L40 26Z', g) + '<path d="M25 30H39" stroke="#ffd24a" stroke-width="3.4"/>' + circle(32, 46, 9, '#ffd24a', 1.6) + circle(32, 46, 4, 'none', 1.8, '#8a5a00'),
    // horda blindada: escudo com rebites
    blindada: g => P('M12 22H52V40Q52 54 32 62Q12 54 12 40Z', g, 2.4) + P('M19 28H45V40Q45 50 32 55Q19 50 19 40Z', '#33507e', 1.6) + P('M27 33H37V39H43V45H37V50H27V45H21V39H27Z', '#d8ecff', 1.4) + [[16, 26], [48, 26], [16, 40], [48, 40]].map(p => circle(p[0], p[1], 1.8, '#fff', 1)).join(''),
    // última chance: coração partido ao meio e costurado
    ultima: g => P('M32 61Q8 44 11 31Q14 20 24 21Q30 22 32 29Q34 22 40 21Q50 20 53 31Q56 44 32 61Z', g, 2.4) + '<path d="M32 29L27 38L36 43L30 52L32 61" fill="none" stroke="#3a0612" stroke-width="2.6"/><path d="M24 36L31 38M31 44L39 46M27 51L35 53" stroke="#fff1f3" stroke-width="2"/>',
    // só recrutas: plaqueta com divisas
    recruta: g => P('M18 20Q32 14 46 20L48 54Q32 64 16 54Z', g, 2.4) + '<path d="M22 32L32 25L42 32M22 42L32 35L42 42M22 52L32 45L42 52" fill="none" stroke="#fbffe4" stroke-width="4" stroke-linejoin="round"/>',
    // modo ferro: engrenagem com bigorna
    ferro: g => P(star(32, 40, 23, 19, 10, 0), g, 2.2) + circle(32, 40, 15, '#2b313d', 1.6) + P('M21 33H43Q41 39 36 40V45H41V50H23V45H28V40Q22 39 21 33Z', g, 1.4) + '<path d="M37 27L40 31M32 25V30M27 27L24 31" stroke="#ff8a2a" stroke-width="2.2" stroke-linecap="round"/>'
  };
  let uid = 0;
  function svg(kind, won) {
    const s = SHAPES[kind] || SHAPES.easy, col = C[kind] || C.easy, id = 'md' + (++uid);
    if (!won) return '<svg viewBox="0 0 64 64" aria-hidden="true"><g opacity=".38" style="filter:grayscale(1)">' + s('#39425c') + '</g></svg>';
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="' + id + '" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="' + col[0] + '"/><stop offset=".55" stop-color="' + col[1] + '"/><stop offset="1" stop-color="' + col[2] + '"/></radialGradient></defs>' +
      ribbon(col[3]) + s('url(#' + id + ')') + '<path d="M19 30Q24 22 34 22" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/></svg>';
  }
  const api = { svg, KINDS: Object.keys(SHAPES), COLORS: C };
  root.QZ_MEDALS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
