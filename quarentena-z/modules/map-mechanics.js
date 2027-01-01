/* Quarentena Z — mapas com mecânica própria.
 * Aqui fica só geometria e regra (nada de sorteio): salas online precisam ser idênticas.
 * lanes: cada entrada da horda é uma lista de trechos; um salto entre trechos é um portal.
 */
(function (root) {
  'use strict';

  const mirror = pts => pts.map(([x, y]) => [x, 640 - y]);
  const NORTH = [[-25, 120], [190, 120], [270, 230], [420, 230], [420, 90], [600, 90], [600, 250], [700, 320], [850, 320]];

  const MAPS = {
    bifurcacao: {
      name: 'Avenida Bifurcada', skin: 'four', like: 'four', diff: 'hard', desc: 'Duas entradas: a horda se divide', base: 'POSTO AVANÇADO',
      tip: '🔀 Duas entradas: a horda alterna entre o norte e o sul. Defenda os dois lados.',
      lanes: [[NORTH], [mirror(NORTH)]]
    },
    fenda: {
      name: 'Fenda Dimensional', skin: 'lab', like: 'labirinto', diff: 'normal', desc: 'Portais teleportam os infectados', base: 'SELO DA FENDA',
      tip: '🌀 Os infectados entram num portal e saem em outro ponto da pista.',
      lanes: [[[[-25, 110], [230, 110], [230, 310], [120, 310]], [[330, 545], [330, 140], [530, 140], [530, 340]], [[610, 545], [765, 545], [765, 320], [850, 320]]]]
    },
    lagogelado: {
      name: 'Lago Congelado', skin: 'arctic', like: 'artico', diff: 'normal', desc: 'Gelo acelera, neve funda atrasa', base: 'ABRIGO POLAR',
      tip: '❄ No gelo azul os infectados correm; na neve funda, andam devagar.',
      lanes: [[[[-25, 130], [240, 130], [240, 500], [480, 500], [480, 150], [700, 150], [700, 440], [805, 440], [805, 320], [850, 320]]]],
      zones: [
        { x: 240, y: 315, rx: 55, ry: 125, k: 1.55, kind: 'ice' },
        { x: 480, y: 325, rx: 55, ry: 115, k: 1.55, kind: 'ice' },
        { x: 700, y: 295, rx: 58, ry: 105, k: 0.6, kind: 'snow' },
        { x: 360, y: 500, rx: 95, ry: 52, k: 0.6, kind: 'snow' }
      ]
    },
    usina: {
      name: 'Usina de Energia', skin: 'industrial', like: 'industrial', diff: 'easy', desc: 'Plataformas fortalecem as torres', base: 'NÚCLEO',
      tip: '⚡ Torre sobre uma plataforma de energia: +30% de dano e +20% de alcance.',
      lanes: [[[[-25, 320], [130, 320], [130, 125], [400, 125], [400, 515], [670, 515], [670, 320], [850, 320]]]],
      pads: [[265, 235], [265, 415], [535, 235], [535, 415], [760, 190], [62, 190]],
      padR: 27
    },
    represa: {
      name: 'Represa Rompida', skin: 'harbor', like: 'porto', diff: 'hard', desc: 'Enchente a cada 3 ondas', base: 'COMPORTA',
      tip: '🌊 Nas ondas 3, 6, 9… a baixada alaga e as torres dentro dela param.',
      lanes: [[[[-25, 110], [180, 110], [180, 480], [370, 480], [370, 150], [565, 150], [565, 510], [765, 510], [765, 320], [850, 320]]]],
      floods: [{ x: 275, y: 310, rx: 58, ry: 130 }, { x: 467, y: 330, rx: 60, ry: 140 }],
      floodEvery: 3
    }
  };

  const inside = (e, x, y) => { const a = (x - e.x) / e.rx, b = (y - e.y) / e.ry; return a * a + b * b <= 1; };
  /* multiplicador de velocidade do terreno para quem anda no chão */
  function speedAt(id, x, y) {
    const m = MAPS[id];
    if (!m || !m.zones) return 1;
    for (const z of m.zones) if (inside(z, x, y)) return z.k;
    return 1;
  }
  function onPad(id, x, y) {
    const m = MAPS[id];
    return !!(m && m.pads && m.pads.some(p => Math.hypot(p[0] - x, p[1] - y) <= m.padR));
  }
  function inFlood(id, x, y) {
    const m = MAPS[id];
    return !!(m && m.floods && m.floods.some(f => inside(f, x, y)));
  }
  function floodWave(id, n) {
    const m = MAPS[id];
    return !!(m && m.floodEvery && n > 0 && n % m.floodEvery === 0);
  }

  const api = { MAPS, IDS: Object.keys(MAPS), speedAt, onPad, inFlood, floodWave };
  root.QZ_MECH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
