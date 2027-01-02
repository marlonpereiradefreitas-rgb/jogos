/* Quarentena Z — golpe próprio de cada linha de melhoria.
 * A partir do nível 3 de uma linha, a torre solta o golpe daquela linha de tempos em tempos.
 * Só dados e regra de nomes: a execução fica no jogo (sem sorteio, para salas online baterem).
 */
(function (root) {
  'use strict';

  /* cd = intervalo em segundos; mul = força relativa */
  const EFFECTS = {
    blast:   { cd: 3.2, mul: 1.0, ico: '💥', desc: 'explosão em área' },
    chain:   { cd: 3.0, mul: 0.75, ico: '⚡', desc: 'raio que salta entre até 5 infectados' },
    frost:   { cd: 4.5, mul: 0.5, ico: '❄', desc: 'estilhaço gelado que deixa o grupo lento' },
    fire:    { cd: 4.0, mul: 0.45, ico: '🔥', desc: 'poça de fogo que incendeia o grupo' },
    venom:   { cd: 4.0, mul: 0.45, ico: '☣', desc: 'nuvem tóxica que envenena o grupo' },
    push:    { cd: 4.5, mul: 0.6, ico: '🌀', desc: 'onda que empurra os infectados para trás' },
    mark:    { cd: 4.0, mul: 0.4, ico: '🎯', desc: 'marca o grupo: ele recebe +25% de dano' },
    stun:    { cd: 5.0, mul: 0.6, ico: '💫', desc: 'choque que paralisa o grupo' },
    execute: { cd: 3.5, mul: 1.5, ico: '☠', desc: 'golpe final: dobra o dano em quem está ferido' },
    shards:  { cd: 3.0, mul: 0.55, ico: '✴', desc: 'estilhaços em até 6 infectados próximos' }
  };

  /* [nome, efeito, cor] por linha */
  const S = (n, e, c) => ({ name: n, effect: e, color: c });
  const SIGS = {
    gunner:     [S('Bala Explosiva', 'blast', '#ffb020'), S('Rajada Estilhaçada', 'shards', '#ffe066'), S('Marcador Laser', 'mark', '#ff4d6d')],
    sniper:     [S('Tiro de Misericórdia', 'execute', '#ff3b3b'), S('Bala Ricocheteante', 'shards', '#c7d2fe'), S('Designador de Alvo', 'mark', '#22d3ee')],
    mortar:     [S('Ogiva Incendiária', 'fire', '#ff7a18'), S('Carga de Fragmentação', 'shards', '#fbbf24'), S('Granada de Concussão', 'stun', '#e2e8f0')],
    flame:      [S('Gêiser de Magma', 'fire', '#ff4d00'), S('Estouro de Gás', 'blast', '#38bdf8'), S('Fuligem Tóxica', 'venom', '#a3e635')],
    tesla:      [S('Arco em Cadeia', 'chain', '#60a5fa'), S('Pulso Paralisante', 'stun', '#fde047'), S('Sobrecarga', 'blast', '#c084fc')],
    ice:        [S('Nevasca Concentrada', 'frost', '#7dd3fc'), S('Lanças de Gelo', 'shards', '#e0f7ff'), S('Zero Absoluto', 'stun', '#a5f3fc')],
    poison:     [S('Nuvem Pestilenta', 'venom', '#84cc16'), S('Frasco Volátil', 'blast', '#bef264'), S('Toxina Marcadora', 'mark', '#d9f99d')],
    antitank:   [S('Ogiva Perfurante', 'execute', '#f97316'), S('Recuo Sísmico', 'push', '#fcd34d'), S('Estilhaço de Blindagem', 'shards', '#cbd5e1')],
    archer:     [S('Flecha Bomba', 'blast', '#f59e0b'), S('Chuva de Flechas', 'shards', '#fef3c7'), S('Flecha Envenenada', 'venom', '#65a30d')],
    boomerang:  [S('Lâmina Ventania', 'push', '#2dd4bf'), S('Turbilhão de Lâminas', 'shards', '#5eead4'), S('Lâmina Elétrica', 'chain', '#818cf8')],
    engineer:   [S('Torreta de Arco', 'chain', '#fbbf24'), S('Rede Magnética', 'stun', '#94a3b8'), S('Carga Improvisada', 'blast', '#fb923c')],
    radar:      [S('Varredura Reveladora', 'mark', '#34d399'), S('Pulso Sonar', 'push', '#6ee7b7'), S('Descarga Orbital', 'blast', '#bbf7d0')],
    shotgun:    [S('Cartucho Sopro de Dragão', 'fire', '#ef4444'), S('Coice Brutal', 'push', '#fca5a5'), S('Chumbo Grosso', 'shards', '#d6d3d1')],
    drone:      [S('Microbombas', 'blast', '#38bdf8'), S('Enxame de Agulhas', 'shards', '#bae6fd'), S('Feixe Atordoante', 'stun', '#f0abfc')],
    demolition: [S('Napalm', 'fire', '#ff6b00'), S('Onda de Choque', 'push', '#fde68a'), S('Bomba de Gás', 'venom', '#86efac')],
    railgun:    [S('Descarga Residual', 'chain', '#67e8f9'), S('Impacto Cinético', 'push', '#a5b4fc'), S('Aniquilação', 'execute', '#f472b6')],
    medstation: [S('Bisturi de Plasma', 'execute', '#fb7185'), S('Soro Paralisante', 'stun', '#99f6e4'), S('Névoa Antisséptica', 'venom', '#5eead4')],
    acid:       [S('Lago Corrosivo', 'venom', '#a3e635'), S('Bolha Ácida', 'blast', '#d9f99d'), S('Dissolver Armadura', 'mark', '#facc15')],
    beacon:     [S('Sinal de Ataque', 'mark', '#fbbf24'), S('Clarão Ofuscante', 'stun', '#fef9c3'), S('Fogo de Apoio', 'blast', '#fdba74')],
    cryogen:    [S('Campo Criogênico', 'frost', '#bfdbfe'), S('Distorção Temporal', 'push', '#c4b5fd'), S('Prisão de Estase', 'stun', '#ddd6fe')],
    nanomed:    [S('Enxame Corrosivo', 'venom', '#4ade80'), S('Nanos Saltadores', 'chain', '#86efac'), S('Marca Biológica', 'mark', '#bbf7d0')],
    dartgun:    [S('Míssil de Bolso', 'blast', '#0ea5e9'), S('Dardos Ramificados', 'shards', '#7dd3fc'), S('Dardo de Arco', 'chain', '#38bdf8')],
    dino:       [S('Rugido do Tirano', 'stun', '#fb923c'), S('Maremoto', 'push', '#22d3ee'), S('Tempestade de Penas', 'shards', '#fcd34d')],
    minefactory:[S('Mina Termobárica', 'fire', '#ea580c'), S('Mina de Fragmentos', 'shards', '#fde047'), S('Mina de Pulso', 'stun', '#93c5fd')],
    portal:     [S('Colapso do Portal', 'push', '#c084fc'), S('Fenda Cortante', 'execute', '#e879f9'), S('Eco Dimensional', 'chain', '#a78bfa')]
  };

  /* nomes das linhas do domador: cada uma cria um tipo de fera */
  const BEASTS = [
    { id: 'terra', name: 'Fera da Terra', ico: '🦖' },
    { id: 'agua', name: 'Fera da Água', ico: '🦈', ups: ['Piranha Mutante', 'Barracuda Cinzenta', 'Tubarão de Aço', 'Orca Sombria', 'Megalodon Z'] },
    { id: 'ar', name: 'Fera do Ar', ico: '🦅', ups: ['Falcão Caçador', 'Coruja Noturna', 'Águia de Guerra', 'Condor Colossal', 'Fênix de Ferro'] }
  ];

  const api = { EFFECTS, SIGS, BEASTS };
  root.QZ_SIGS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* desenho de cada efeito (usado na partida e na prévia do arsenal). f = {effect,color,x,y,t,life,pts} */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, api = root.QZ_SIGS;
  api.RADIUS = { blast: 60, chain: 120, frost: 66, fire: 60, venom: 66, push: 70, mark: 66, stun: 60, execute: 20, shards: 90 };
  api.draw = function (g, f) {
    const k = Math.min(1, f.t / f.life), a = 1 - k, R = api.RADIUS[f.effect] || 60, c = f.color, x = f.x, y = f.y;
    const ring = (r, w, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * .62, 0, 0, TAU); g.stroke(); };
    const dot = (px, py, r, col, al) => { g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill(); };
    g.save(); g.lineCap = 'round';
    switch (f.effect) {
      case 'blast':
        dot(x, y - 6, R * (.25 + k * .55), c, a * .6); dot(x, y - 6, R * .22 * a, '#ffffff', a);
        ring(R * (.3 + k * .8), 4 * a + 1, a);
        for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; dot(x + Math.cos(an) * R * k, y - 6 + Math.sin(an) * R * .62 * k - 14 * Math.sin(k * 3.14), 3 * a + 1, i % 2 ? c : '#3b3b3b', a); }
        break;
      case 'chain':
        for (const p of f.pts || []) {
          g.globalAlpha = a;
          for (const [w, col] of [[6, c], [2, '#ffffff']]) {
            g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y - 10);
            for (let i = 1; i < 5; i++) { const u = i / 5; g.lineTo(x + (p[0] - x) * u + Math.sin(i * 9 + f.t * 60) * 8, y - 10 + (p[1] - y) * u + Math.cos(i * 7 + f.t * 50) * 8); }
            g.lineTo(p[0], p[1] - 10); g.stroke();
          }
          dot(p[0], p[1] - 10, 5 * a + 2, c, a);
        }
        break;
      case 'frost':
        dot(x, y, R * .9, c, a * .25); ring(R * (.4 + k * .6), 2, a);
        for (let i = 0; i < 9; i++) {
          const an = i / 9 * TAU + .3, d = R * .65, px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * .62, h = 18 * Math.min(1, k * 4) * (i % 3 ? 1 : 1.5);
          g.globalAlpha = a; g.fillStyle = '#e8faff'; g.strokeStyle = c; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(px - 4, py); g.lineTo(px, py - h); g.lineTo(px + 4, py); g.closePath(); g.fill(); g.stroke();
        }
        break;
      case 'fire':
        dot(x, y, R * .8, '#7a1500', a * .35);
        for (let i = 0; i < 14; i++) {
          const an = i * 2.4, d = R * .75 * ((i * 37 % 10) / 10 + .1), px = x + Math.cos(an) * d, py = y + Math.sin(an) * d * .62, h = (10 + (i % 4) * 6) * a * (1 + Math.sin(f.t * 22 + i) * .3);
          g.globalAlpha = a; g.fillStyle = i % 3 ? c : '#ffd75a';
          g.beginPath(); g.moveTo(px - 5, py); g.quadraticCurveTo(px - 4, py - h * .6, px, py - h * 1.6); g.quadraticCurveTo(px + 5, py - h * .6, px + 5, py); g.closePath(); g.fill();
        }
        break;
      case 'venom':
        for (let i = 0; i < 11; i++) { const an = i * 2.1 + f.t, d = R * .7 * ((i * 53 % 10) / 10); dot(x + Math.cos(an) * d, y + Math.sin(an) * d * .62 - k * 14, 10 + (i % 4) * 4, c, a * .3); }
        for (let i = 0; i < 6; i++) dot(x + Math.sin(i * 4) * R * .5, y - (k * 40 + i * 5) % 34, 2.5, '#eaffc2', a);
        break;
      case 'push':
        for (let i = 0; i < 3; i++) ring(R * Math.min(1, k * 1.4 + i * .18), 5 - i, a * (1 - i * .25));
        for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + k * 3; g.globalAlpha = a; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, R * .6 * k + 8, (R * .6 * k + 8) * .62, 0, an, an + .6); g.stroke(); }
        break;
      case 'mark':
        ring(R * (1 - k * .35), 2.5, a); ring(R * .45, 1.5, a);
        g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 2.5;
        for (let i = 0; i < 4; i++) { const an = i * TAU / 4 + k * 1.5; g.beginPath(); g.moveTo(x + Math.cos(an) * R * .3, y + Math.sin(an) * R * .19); g.lineTo(x + Math.cos(an) * R * 1.05, y + Math.sin(an) * R * .65); g.stroke(); }
        break;
      case 'stun':
        ring(R * (.4 + k * .6), 3, a);
        for (let i = 0; i < 5; i++) {
          const an = i / 5 * TAU + f.t * 7, px = x + Math.cos(an) * R * .55, py = y - 20 + Math.sin(an) * R * .3;
          g.globalAlpha = a; g.fillStyle = c; g.beginPath();
          for (let j = 0; j < 10; j++) { const r = j % 2 ? 2.4 : 6, b = j / 10 * TAU; g.lineTo(px + Math.cos(b) * r, py + Math.sin(b) * r); }
          g.closePath(); g.fill();
        }
        break;
      case 'execute':
        g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 7 * a + 1;
        g.beginPath(); g.moveTo(x - 24, y - 34); g.lineTo(x + 24, y + 8); g.moveTo(x + 24, y - 34); g.lineTo(x - 24, y + 8); g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = 2 * a + .5; g.stroke(); ring(12 + k * 34, 2, a);
        break;
      default: // estilhaços
        for (const p of f.pts || []) {
          const u = Math.min(1, k * 2.2), px = x + (p[0] - x) * u, py = y - 10 + (p[1] - y) * u;
          g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x + (p[0] - x) * u * .55, y - 10 + (p[1] - y) * u * .55); g.lineTo(px, py); g.stroke();
          dot(px, py, 3.5, '#ffffff', a);
        }
        ring(10 + k * 24, 2, a);
    }
    g.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
