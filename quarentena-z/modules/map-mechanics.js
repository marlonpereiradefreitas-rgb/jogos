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
    },
    nevoa: {
      name: 'Bosque da Névoa', skin: 'forest', like: 'forest', diff: 'normal', desc: 'A névoa esconde os infectados', base: 'CABANA',
      theme: { c: ['#25403f', '#325450', '#456c65'], mark: '#cfe9e4' },
      tip: '🌫 Dentro da névoa, só torres próximas (ou que veem camuflados) enxergam os infectados.',
      lanes: [[[[-25, 140], [210, 140], [210, 470], [430, 470], [430, 170], [640, 170], [640, 460], [790, 460], [790, 320], [850, 320]]]],
      fog: [{ x: 210, y: 305, rx: 80, ry: 130 }, { x: 535, y: 170, rx: 125, ry: 70 }, { x: 640, y: 380, rx: 78, ry: 100 }]
    },
    apagao: {
      name: 'Cidade Apagada', skin: 'metro', like: 'four', diff: 'hard', desc: 'No escuro o alcance diminui', base: 'GERADOR',
      theme: { c: ['#1c2130', '#262c3e', '#323a50'], mark: '#fde68a' },
      tip: '🔦 Torre fora da luz dos postes perde 25% do alcance.',
      lanes: [[[[-25, 500], [200, 500], [200, 140], [420, 140], [420, 390], [610, 390], [610, 150], [760, 150], [760, 320], [850, 320]]]],
      lights: [{ x: 105, y: 390, r: 82 }, { x: 310, y: 250, r: 88 }, { x: 510, y: 290, r: 80 }, { x: 515, y: 490, r: 78 }, { x: 685, y: 265, r: 76 }, { x: 310, y: 80, r: 62 }]
    },
    garimpo: {
      name: 'Garimpo Abandonado', skin: 'four', like: 'ferrovia', diff: 'easy', desc: 'Veios de ouro rendem moedas', base: 'COFRE',
      theme: { c: ['#5c4326', '#735532', '#8c6a40'], mark: '#ffd34d' },
      tip: '⛏ Cada torre sobre um veio de ouro paga +40 moedas no fim da onda.',
      lanes: [[[[-25, 200], [160, 200], [160, 520], [380, 520], [380, 110], [600, 110], [600, 500], [760, 500], [760, 320], [850, 320]]]],
      veins: [[70, 350], [270, 200], [270, 360], [490, 250], [490, 420], [690, 180]], veinR: 28, veinPay: 40
    },
    bode: {
      name: 'Morro do Bode', skin: 'clareira', like: 'forest', diff: 'normal', desc: 'Toque o sino e o bode atropela a horda', base: 'CURRAL', special: true,
      theme: { c: ['#4f6128', '#677c34', '#889a48'], mark: '#ffd65a' },
      tip: '🐐 Toque no SINO quando a trilha encher: o bode desce atropelando. Toque no Bode Dourado antes que ele fuja. Os penhascos dão força às torres.',
      lanes: [
        [[[-25, 130], [180, 130], [180, 480], [340, 480], [340, 190], [620, 190], [620, 450], [760, 450], [760, 320], [850, 320]]]
      ],
      pads: [[260, 290], [480, 128], [480, 440], [692, 268]], padR: 27,
      clear: [[480, 310, 56], [300, 600, 84], [76, 310, 70]]
    },
    tridente: {
      name: 'Tripla Ameaça', skin: 'industrial', like: 'cruzamento', diff: 'hard', desc: 'Três entradas ao mesmo tempo', base: 'BUNKER',
      theme: { c: ['#3d2f45', '#4e3c57', '#644d6e'], mark: '#f9a8d4' },
      tip: '🔱 Três entradas: a horda alterna entre elas. Não deixe nenhuma sem defesa.',
      lanes: [
        [[[-25, 90], [260, 90], [260, 240], [520, 240], [640, 320], [850, 320]]],
        [[[-25, 320], [850, 320]]],
        [[[-25, 550], [260, 550], [260, 400], [520, 400], [640, 320], [850, 320]]]
      ]
    },
    /* ---------- mapas secretos ---------- */
    valeperdido: {
      name: 'Vale Perdido', skin: 'forest', like: 'pantano', diff: 'normal', desc: 'Lama que atrasa e plataformas de fóssil', base: 'SANTUÁRIO',
      theme: { c: ['#2f5a24', '#43762c', '#5d9438'], mark: '#fbbf24' },
      secret: { id: 'kills', need: 1500, hint: 'Elimine 1.500 infectados no total' },
      tip: '🦕 A lama atrasa os infectados; torres nos fósseis ganham +30% de dano e +20% de alcance.',
      lanes: [[[[-25, 420], [150, 420], [150, 120], [360, 120], [360, 500], [560, 500], [560, 180], [740, 180], [740, 320], [850, 320]]]],
      zones: [{ x: 150, y: 270, rx: 52, ry: 110, k: 0.62, kind: 'mud' }, { x: 460, y: 500, rx: 90, ry: 48, k: 0.62, kind: 'mud' }],
      pads: [[255, 260], [460, 320], [660, 340]], padR: 27
    },
    lunar: {
      name: 'Base Lunar', skin: 'arctic', like: 'artico', diff: 'hard', desc: 'Chuva de meteoros a cada 4 ondas', base: 'MÓDULO',
      theme: { c: ['#4b4e5c', '#626676', '#7d8193'], road: ['#2a2c38', '#c7cbe0', '#3b3f52', '#474b60'], mark: '#a5b4fc' },
      secret: { id: 'wins', need: 1, hint: 'Vença uma partida (onda 40)' },
      tip: '☄ Nas ondas 4, 8, 12… os meteoros castigam as crateras: torres ali ficam paradas.',
      lanes: [[[[-25, 150], [230, 150], [230, 430], [120, 520]], [[420, 90], [420, 420], [640, 420]], [[640, 130], [790, 130], [790, 320], [850, 320]]]],
      floods: [{ x: 325, y: 270, rx: 62, ry: 100 }, { x: 540, y: 250, rx: 70, ry: 95 }], floodEvery: 4, floodKind: 'meteor'
    },
    coracao: {
      name: 'Coração do Vírus', skin: 'lab', like: 'labirinto', diff: 'hard', desc: 'Dois vasos e portais pulsantes', base: 'ANTÍDOTO',
      theme: { c: ['#3a0f1c', '#571528', '#761d34'], road: ['#1c060c', '#ff4d6d', '#4a1423', '#5a1a2c'], mark: '#ff4d6d' },
      secret: { id: 'medals', need: 8, hint: 'Conquiste 8 medalhas de mapas' },
      tip: '🫀 Duas artérias trazem a horda. As células brancas fortalecem as torres sobre elas.',
      lanes: [
        [[[-25, 120], [240, 120], [360, 260], [500, 260], [500, 120], [660, 120], [720, 320], [850, 320]]],
        [[[-25, 520], [240, 520], [360, 380], [500, 380], [500, 520], [660, 520], [720, 320], [850, 320]]]
      ],
      pads: [[240, 320], [600, 220], [600, 420]], padR: 27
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

  /* névoa: escondido se estiver nela e a torre estiver longe */
  function hidden(id, x, y, tx, ty) {
    const m = MAPS[id];
    return !!(m && m.fog && m.fog.some(f => inside(f, x, y)) && (x - tx) * (x - tx) + (y - ty) * (y - ty) > 130 * 130);
  }
  function inDark(id, x, y) {
    const m = MAPS[id];
    return !!(m && m.lights && !m.lights.some(l => (x - l.x) * (x - l.x) + (y - l.y) * (y - l.y) <= l.r * l.r));
  }
  function onVein(id, x, y) {
    const m = MAPS[id];
    return !!(m && m.veins && m.veins.some(v => Math.hypot(v[0] - x, v[1] - y) <= m.veinR));
  }
  /* mapas secretos: progresso = { kills, wins, medals } */
  function unlocked(id, progress) {
    const m = MAPS[id];
    return !m || !m.secret || (progress[m.secret.id] || 0) >= m.secret.need;
  }

  const api = { MAPS, IDS: Object.keys(MAPS), speedAt, onPad, inFlood, floodWave, hidden, inDark, onVein, unlocked };
  root.QZ_MECH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
