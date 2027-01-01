/* Arte do painel de status das torres: cada mapa tem cena, enfeite pendurado, partículas e ficha do setor. */
(function () {
  const f1 = v => Math.round(v * 10) / 10;
  const R = (x, y, w, h, c, a) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${c}"${a ? ` opacity="${a}"` : ''}/>`;
  const P = (d, c, a) => `<path d="${d}" fill="${c}"${a ? ` opacity="${a}"` : ''}/>`;
  const L = (d, c, w, a) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${a ? ` opacity="${a}"` : ''}/>`;
  const C = (x, y, r, c, a) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"${a ? ` opacity="${a}"` : ''}/>`;
  const sky = (a, b) => `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` + R(0, 0, 300, 100, 'url(#s)');
  const each = (list, fn) => list.map((v, i) => fn(v, i)).join('');
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const win = (x, y, cols, rows, c) => each(seq(cols * rows), i => (i * 7 + Math.floor(x)) % 3 ? R(x + (i % cols) * 7, y + Math.floor(i / cols) * 8, 3, 4, c) : '');
  const pine = (x, h, c) => P(`M${x} ${100 - h}l${h * .24} ${h * .34}h-${h * .12}l${h * .24} ${h * .34}h-${h * .14}l${h * .24} ${h * .32}h-${h * .72}l${h * .24}-${h * .32}h-${h * .14}l${h * .24}-${h * .34}h-${h * .12}z`, c);
  const water = (y, c, l) => R(0, y, 300, 100 - y, c) + each(seq(9), i => L(`M${i * 34 + 4} ${y + 5 + (i % 3) * 4}q6 -3 12 0t12 0`, l, 1.2, .6));
  const flame = (x, y, s) => P(`M${x} ${y - 14 * s}q${9 * s} ${8 * s} ${5 * s} ${14 * s}q-${5 * s} ${5 * s} -${10 * s} 0q-${4 * s} -${7 * s} ${5 * s} -${14 * s}z`, '#ff8a1e') + P(`M${x} ${y - 7 * s}q${4 * s} ${4 * s} ${2 * s} ${7 * s}h-${4 * s}q-${2 * s} -${3 * s} ${2 * s} -${7 * s}z`, '#ffe066');

  /* cenas 300×100 */
  const SCENE = {
    four: () => sky('#1b2433', '#4a5566') + C(250, 24, 11, '#dfe6f2', .8) + each([[0, 38, 34], [38, 20, 30], [72, 52, 26], [102, 30, 40], [196, 44, 32], [232, 28, 28], [264, 50, 36]], ([x, y, w]) => P(`M${x} 100V${y + 6}l${w * .3}-6 ${w * .2} 5 ${w * .5}-3V100z`, '#141a25') + win(x + 4, y + 12, Math.floor((w - 6) / 7), 5, '#ffd76a')) + R(0, 86, 300, 14, '#0d1119') + each(seq(8), i => R(i * 40 + 6, 92, 18, 2, '#f6c945')) + each(seq(26), i => L(`M${i * 12 + 6} ${(i * 37) % 60}l-3 9`, '#bcd0ee', .8, .5)),
    suburbio: () => sky('#4f86c6', '#f5c99a') + C(45, 30, 13, '#ffe7a3') + each([[30, '#c75b4a'], [105, '#4a7fc7'], [185, '#d9a441'], [255, '#7a5bb0']], ([x, c]) => R(x - 24, 58, 48, 28, '#e9e0d0') + P(`M${x - 30} 60L${x} 36l30 24z`, c) + R(x - 5, 68, 11, 18, '#5a3d2b') + R(x - 19, 66, 9, 9, '#ffd76a') + R(x + 11, 66, 9, 9, '#ffd76a')) + each([70, 146, 222], x => C(x, 64, 13, '#3f8a34') + R(x - 2, 72, 4, 14, '#5a3d2b')) + R(0, 86, 300, 14, '#55963b') + each(seq(30), i => R(i * 10, 82, 3, 12, '#f3efe6')) + R(0, 86, 300, 2, '#f3efe6'),
    forest: () => sky('#0d2417', '#2f6b3d') + each(seq(14), i => pine(i * 23 + 4, 52 + (i % 3) * 9, '#1c4a29')) + each(seq(11), i => pine(i * 31 + 14, 66 + (i % 4) * 7, '#0f2e19')) + R(0, 90, 300, 10, '#0a1f10') + each([36, 148, 238], x => R(x, 84, 5, 10, '#e9e0d0') + P(`M${x - 8} 86q10 -15 21 0z`, '#d5761f') + C(x, 81, 1.5, '#fff')) + each(seq(14), i => C((i * 61) % 300, 20 + (i * 29) % 60, 1.8, '#d9ff7a', .9)),
    clareira: () => sky('#171233', '#5a4b8f') + C(232, 30, 18, '#e8e4ff') + C(240, 25, 15, '#4a3d80') + each([20, 70, 150, 270], (x, i) => L(`M${x} 100V${52 + i * 4}m0 14l-14 -14m14 4l15 -18m-15 30l-18 -4`, '#1a1030', 6) + C(x - 15, 48 + i * 4, 13, '#8b44c9', .9) + C(x + 14, 42 + i * 4, 15, '#6a4fc0', .9)) + each([[110, 28], [130, 18], [178, 40]], ([x, y]) => L(`M${x - 8} ${y}q4 -6 8 0q4 -6 8 0`, '#0b0718', 2.4)) + R(0, 90, 300, 10, '#1b1533') + each([110, 196], x => R(x - 5, 80, 10, 10, '#554a6b') + flame(x, 80, 1)),
    industrial: () => sky('#2a1d14', '#c06a2b') + each([[34, 30], [62, 44], [238, 22]], ([x, y]) => R(x, y, 16, 100 - y, '#221813') + R(x - 2, y, 20, 5, '#e0ac1c') + C(x + 12, y - 8, 9, '#b9a79a', .55) + C(x + 24, y - 15, 12, '#b9a79a', .4)) + R(90, 54, 70, 46, '#2c201a') + win(96, 62, 8, 3, '#ffb347') + P('M160 100V60l20 14V60l20 14V60l20 14v26z', '#1e1511') + R(252, 60, 40, 40, '#3a2d24') + P('M252 62q20 -16 40 0z', '#57463a') + R(0, 90, 300, 10, '#120c09') + each(seq(22), i => P(`M${i * 14} 90h7l-7 10h-7z`, '#e0ac1c')),
    ferrovia: () => sky('#5b3a52', '#f0a24e') + C(150, 52, 20, '#ffe29a') + P('M0 62l60-14 60 12 70-18 110 16v42H0z', '#6f5137') + R(14, 56, 76, 28, '#a8452f') + each(seq(9), i => R(20 + i * 8, 58, 2, 24, '#7d3021')) + R(196, 50, 84, 34, '#2f6d78') + R(204, 56, 16, 14, '#ffd76a') + R(262, 40, 10, 10, '#1d4249') + each([28, 74, 212, 262], x => C(x, 86, 6, '#1c1410')) + R(0, 90, 300, 2, '#d9d2c6') + R(0, 97, 300, 2, '#d9d2c6') + each(seq(20), i => R(i * 16, 88, 7, 12, '#4a2f1c', .8)) + R(142, 30, 4, 60, '#241a14') + C(144, 30, 6, '#ff4d3d'),
    espiral: () => sky('#24210c', '#7a6a14') + L(seq(70).map(i => { const a = i * .36, r = 2 + i * .62; return (i ? 'L' : 'M') + f1(150 + Math.cos(a) * r * 1.5) + ' ' + f1(50 + Math.sin(a) * r * .8); }).join(''), '#facc15', 2.4, .55) + C(150, 50, 17, '#15130a') + each(seq(3), i => { const a = -1.5708 + i * 2.094; return P(`M150 50L${f1(150 + Math.cos(a - .5) * 14)} ${f1(50 + Math.sin(a - .5) * 14)}A14 14 0 0 1 ${f1(150 + Math.cos(a + .5) * 14)} ${f1(50 + Math.sin(a + .5) * 14)}z`, '#facc15'); }) + C(150, 50, 3.5, '#facc15') + each([24, 60, 226, 262], x => R(x, 60, 22, 34, '#c9a70f') + R(x, 68, 22, 4, '#3a330b') + R(x, 82, 22, 4, '#3a330b') + C(x + 11, 58, 4, '#d9ff4a')) + R(0, 92, 300, 8, '#121005'),
    metro: () => sky('#0a1120', '#1e3152') + each(seq(19), i => R(i * 16, 0, 1, 100, '#3c5379', .5)) + P('M40 100V60a110 52 0 0 1 220 0v40h-16V62a94 40 0 0 0 -188 0v38z', '#3c5379') + P('M56 100V62a94 40 0 0 1 188 0v38z', '#05080f') + R(92, 46, 116, 40, '#8fa3bd') + R(92, 72, 116, 5, '#e0444f') + each(seq(4), i => R(100 + i * 27, 53, 20, 14, '#ffe9a8')) + C(104, 84, 4, '#fff') + C(196, 84, 4, '#fff') + L('M96 100l24-14M204 100l-24-14', '#aab8cc', 2.4) + R(0, 92, 300, 8, '#0b0f18') + each([20, 280], x => C(x, 22, 6, '#38bdf8') + C(x, 22, 13, '#38bdf8', .25)),
    cruzamento: () => sky('#1e5a66', '#9bd6c4') + each(seq(12), i => C(i * 28 + 8, 70, 15 + (i % 3) * 3, '#2f6650')) + R(0, 40, 300, 11, '#46536a') + R(0, 44, 300, 1.6, '#f8fafc', .8) + each(seq(6), i => P(`M${i * 58 - 4} 100V51h58v49h-9V78a20 20 0 0 0 -40 0v22z`, '#5b6b84')) + R(70, 30, 26, 10, '#e8b51c') + R(190, 28, 34, 12, '#d24b4b') + each([76, 90, 196, 218], x => C(x, 40, 3, '#111')) + water(88, '#23698a', '#bfe9f2'),
    porto: () => sky('#16324a', '#7fb3cf') + each([[46, 1], [236, -1]], ([x, d]) => L(`M${x} 84V22M${x - 12} 84l12-40 12 40M${x - 18 * d} 24H${x + 56 * d}M${x} 14L${x + 40 * d} 24M${x + 40 * d} 24v24`, '#e8b51c', 3) + R(x + 34 * d - 6, 48, 12, 9, '#d24b4b')) + each([['#b5452f', 96, 62], ['#2f6d9e', 122, 62], ['#3f8a4a', 148, 62], ['#d9a441', 109, 50], ['#7a5bb0', 135, 50]], ([c, x, y]) => R(x, y, 24, 12, c) + R(x + 5, y + 2, 1.5, 8, '#000', .3) + R(x + 12, y + 2, 1.5, 8, '#000', .3) + R(x + 19, y + 2, 1.5, 8, '#000', .3)) + P('M84 74h108l-14 14H98z', '#22303c') + water(84, '#1f5878', '#bfe2f2'),
    artico: () => sky('#0d2749', '#8fc4e8') + L('M0 30q50 -26 100 -6t100 -8t100 4', '#6dffcb', 7, .45) + L('M0 42q60 -22 110 -4t190 -14', '#9ad7ff', 5, .4) + P('M0 100L62 40l34 36 44-52 52 58 34-34 74 52z', '#cfe6f5') + P('M62 40l-13 13 9-2 6 7 8-5zM140 24l-16 19 11-3 7 9 9-8zM226 48l-12 12 9-2 5 6 8-3z', '#fff') + P('M196 88a24 24 0 0 1 48 0z', '#eef7fd') + R(214, 76, 11, 12, '#33597a') + L('M220 64v-14', '#33597a', 2) + C(220, 48, 2.6, '#ff5a5a') + R(0, 88, 300, 12, '#f4fbff') + each(seq(26), i => C((i * 53) % 300, (i * 31) % 86, 1.4, '#fff', .9)),
    pantano: () => sky('#1a2610', '#5f7a2a') + C(58, 28, 13, '#e6ffb0', .7) + each([44, 118, 232, 282], (x, i) => L(`M${x} 88V${34 + i * 6}m0 16l-16 -16m16 6l18 -20`, '#241a10', 5) + L(`M${x - 16} ${34 + i * 6}v14M${x + 18} ${36 + i * 6}v18`, '#7f9a3a', 2)) + water(76, '#3a4a14', '#a3e635') + each([[80, 84, 6], [92, 78, 3], [168, 88, 8], [182, 80, 4], [258, 86, 5]], ([x, y, r]) => C(x, y, r, '#a3e635', .75) + C(x - r / 3, y - r / 3, r / 3, '#efffc0')) + each(seq(12), i => L(`M${140 + i * 5} 84q${i % 2 ? 4 : -4} -12 ${i % 2 ? 2 : -2} -${18 + (i % 3) * 5}`, '#52662c', 2)),
    highway: () => sky('#7a2f3e', '#ffb45a') + C(218, 50, 22, '#fff0a8') + P('M10 74V42h14v-8h34v8h10v32zM92 74V52h30v22zM236 74V46h16v-9h26v9h14v28z', '#8f3f24') + R(0, 74, 300, 26, '#b5673c') + P('M126 74h48l70 26H56z', '#3a3d43') + each([[150, 76, 2, 4], [150, 83, 3, 6], [150, 92, 4, 8]], ([x, y, w, h]) => R(x - w / 2, y, w, h, '#f6c945')) + each([34, 272, 196], x => L(`M${x} 94V66M${x} 82h-9V72M${x} 78h9V68`, '#2f6b3a', 5)) + C(96, 90, 6, 'none') + L('M84 90h26M90 90l5-8h10l5 8', '#3a1d14', 3),
    zigzag: () => sky('#3a3128', '#a58a60') + each([[60, 30, 10], [200, 22, 13], [262, 34, 8]], ([x, y, r]) => C(x, y, r, '#4e3f2f', .7) + C(x + r, y - 5, r * .8, '#4e3f2f', .55)) + P('M0 60l40 8 40-10 50 12 60-14 60 10 50-8v42H0z', '#54422f') + L('M0 58' + seq(25).map(i => `l6 ${i % 2 ? 6 : -6}l6 ${i % 2 ? -6 : 6}`).join(''), '#1f1a14', 1.4) + each(seq(13), i => L(`M${i * 25 + 5} 48v18`, '#2b2118', 3)) + each(seq(3), j => each(seq(15), i => `<ellipse cx="${i * 22 + (j % 2) * 11}" cy="${78 + j * 9}" rx="12" ry="5.5" fill="${j % 2 ? '#a58a60' : '#8f754f'}" stroke="#4e3f2f"/>`)) + L('M240 60V26', '#2b2118', 2.4) + P('M240 26h26l-6 7 6 7h-26z', '#b9352c'),
    aneis: () => sky('#1f0f11', '#6d2f24') + each([44, 34, 24], (r, i) => `<circle cx="150" cy="54" r="${r}" fill="none" stroke="${['#5a5a66', '#f59e0b', '#38bdf8'][i]}" stroke-width="${i ? 3.5 : 7}"/>`) + C(150, 54, 14, '#ffd76a') + C(150, 54, 7, '#fff4cc') + each(seq(8), i => { const a = i * .785; return R(150 + Math.cos(a) * 44 - 5, 54 + Math.sin(a) * 44 - 5, 10, 10, '#4a4a52'); }) + each([20, 250], x => R(x, 40, 32, 60, '#3a2226') + R(x + 7, 68, 18, 20, '#ff8a1e') + flame(x + 16, 88, 1.1) + R(x + 8, 20, 10, 22, '#2a181b') + C(x + 15, 14, 7, '#c9a9a0', .4)) + R(0, 92, 300, 8, '#120809'),
    laboratorio: () => sky('#08202a', '#1f5a68') + each(seq(6), i => P(`M${i * 60 + 10} 8l13 7v15l-13 7-13-7V15z`, '#2be3a1', .14)) + each([34, 82, 222, 270], (x, i) => R(x - 15, 26, 30, 60, '#9ff5ff', .18) + R(x - 15, 44 + (i % 2) * 10, 30, 42 - (i % 2) * 10, i % 2 ? '#38bdf8' : '#2be3a1', .75) + R(x - 18, 20, 36, 8, '#33506a') + R(x - 18, 84, 36, 8, '#33506a') + C(x - 4, 66, 3, '#fff', .6) + C(x + 6, 56, 2, '#fff', .6)) + R(114, 30, 72, 42, '#0b141f') + L('M120 54h14l6-16 8 30 7-20 5 6h20', '#2be3a1', 2) + R(144, 72, 12, 14, '#33506a') + R(0, 90, 300, 10, '#0c2029') + each(seq(16), i => R(i * 20 + 4, 94, 10, 2, '#2be3a1')),
    cratera: () => sky('#1c0705', '#a2330f') + each([[150, 12, 13], [170, 4, 16], [128, 2, 11], [196, -2, 14]], ([x, y, r]) => C(x, y, r, '#2a1512', .85)) + P('M52 100L122 26h14l8 8 10-6 8-2h14l72 74z', '#2c1512') + P('M122 26h14l8 8 10-6 8-2h14l-7 7-12 1-8 7-9-6-10 3z', '#ffd23f') + L('M140 36q-6 14 2 24t-10 26t-6 14', '#ff7a1a', 5) + L('M166 34q10 16 2 26t12 22t4 18', '#ff4a14', 4) + L('M152 34v18', '#ffd23f', 2) + P('M0 100V64l22 10 20-6 26 32zM300 100V58l-26 16-22-2-22 28z', '#170806') + R(0, 90, 300, 10, '#ff6a14') + each(seq(14), i => P(`M${i * 23} 90q8 ${i % 2 ? 7 : 4} 17 0z`, '#ffd23f', .8)) + each(seq(22), i => C((i * 47) % 300, 8 + (i * 31) % 70, (i % 3) * .6 + .8, '#ffb02a', .9)),
    labirinto: () => sky('#150d26', '#4b3b70') + each(seq(13), i => each(seq(6), j => R(i * 26 - (j % 2) * 13, j * 17, 24, 15, '#2e2347', .7))) + P('M104 100V48q46 -44 92 0v52h-14V54q-32 -30 -64 0v46z', '#6b5c86') + P('M118 100V54q32 -30 64 0v46z', '#0b0616') + each([[142, 66], [158, 66]], ([x, y]) => C(x, y, 2.6, '#e879f9')) + each([56, 244], x => R(x - 3, 62, 6, 30, '#453a5c') + P(`M${x - 12} 60h24l-5 9h-14z`, '#6b5c86') + flame(x, 60, 1.3)) + each([22, 280], x => L(`M${x} 30l8 10-8 10-8-10zM${x} 50v12M${x - 6} 56h12`, '#c084fc', 2)) + R(0, 90, 300, 10, '#160f26')
  };

  /* enfeites pendurados (60×16, repetem na horizontal) */
  const drip = (c, d) => () => P('M0 0h60v3q-4 1-6 6t-6 1q-1-5-5-5t-4 6q-1 7-5 7t-4-8q-1-6-5-5t-4 4q-3 3-5-1t-5-3t-6 1z', c) + C(22, 13, 1.6, d);
  const HANG = {
    lava: drip('#ff6a14', '#ffd23f'), slime: drip('#8fcf2a', '#efffc0'),
    ice: () => P('M0 0h60v3l-5 9-4-9-5 13-5-13-6 7-5-7-6 11-5-11-6 8-5-8-4 6-4-6z', '#dff4ff'),
    vine: () => L('M0 3q15 7 30 0t30 0', '#3f7a30', 2) + each([6, 20, 34, 48], (x, i) => L(`M${x} 5v${5 + (i % 2) * 4}`, '#3f7a30', 1.4) + P(`M${x} ${10 + (i % 2) * 4}q6 0 5 5q-5 1-5-5z`, '#70ad48') + P(`M${x} ${7}q-5 0-4 4q4 1 4-4z`, '#55963b')),
    cable: () => L('M0 2q15 15 30 0t30 0', '#0b1019', 2.6) + L('M0 2q15 10 30 0t30 0', '#38bdf8', 1) + C(15, 10, 2, '#ffe9a8') + C(45, 10, 2, '#ffe9a8'),
    chain: () => each(seq(8), i => `<ellipse cx="${i * 8 + 3}" cy="${f1(3 + Math.sin(i / 8 * Math.PI) * 8)}" rx="4.6" ry="2.6" fill="none" stroke="#b7c0cc" stroke-width="1.4"/>`),
    tape: () => R(0, 1, 60, 8, '#facc15') + each(seq(6), i => P(`M${i * 12 - 2} 9l8-8h5l-8 8z`, '#15130a')),
    wire: () => L('M0 6h60', '#c9ced6', 1.4) + each([10, 30, 50], x => L(`M${x - 4} 2l8 8M${x + 4} 2l-8 8M${x - 5} 6q5 5 10 0`, '#c9ced6', 1.4)),
    bunting: () => L('M0 2q30 8 60 0', '#f3efe6', 1.2) + each([['#d24b4b', 4], ['#f6c945', 18], ['#4a7fc7', 32], ['#55963b', 46]], ([c, x], i) => P(`M${x} ${3 + (i % 3 ? 2 : 0)}h11l-5.5 10z`, c)),
    rail: () => R(0, 2, 60, 2.4, '#d9d2c6') + R(0, 9, 60, 2.4, '#d9d2c6') + each(seq(5), i => R(i * 12 + 3, 0, 5, 14, '#5a3a22'))
  };

  /* mapa: enfeite, partícula, terreno, clima, marco */
  const MAP = {
    four: ['cable', 'rain', 'Asfalto rachado', 'Chuva constante', 'Rotatórias com chafariz'],
    suburbio: ['bunting', 'leaf', 'Gramado e ruas sem saída', 'Fim de tarde calmo', 'Casas abandonadas'],
    forest: ['vine', 'leaf', 'Trilha de terra', 'Névoa e vaga-lumes', 'Pinheiros contaminados'],
    clareira: ['vine', 'spark', 'Pedra antiga', 'Noite de lua', 'Braseiros dos corvos'],
    industrial: ['tape', 'ember', 'Chapas de aço', 'Fumaça e fuligem', 'Chaminés e tanques'],
    ferrovia: ['rail', 'dust', 'Brita e trilhos', 'Poeira ao entardecer', 'Vagões parados'],
    espiral: ['tape', 'spark', 'Placas de contenção', 'Alerta de radiação', 'Espiral de quarentena'],
    metro: ['cable', 'spark', 'Piso de estação', 'Ar parado e frio', 'Túneis e plataformas'],
    cruzamento: ['cable', 'leaf', 'Viadutos e canais', 'Brisa úmida', 'Arcos sobrepostos'],
    porto: ['chain', 'rain', 'Cais de concreto', 'Maresia', 'Guindastes e contêineres'],
    artico: ['ice', 'snow', 'Neve e gelo', 'Nevasca', 'Estação sob a aurora'],
    pantano: ['slime', 'bubble', 'Lama e passarelas', 'Vapores tóxicos', 'Árvores mortas'],
    highway: ['wire', 'dust', 'Asfalto no deserto', 'Calor e vento seco', 'Mesas de pedra'],
    zigzag: ['wire', 'dust', 'Trincheiras de barro', 'Fumaça de combate', 'Sacos de areia'],
    aneis: ['tape', 'ember', 'Piso de fundição', 'Calor das fornalhas', 'Anéis da forja'],
    laboratorio: ['cable', 'bubble', 'Piso esterilizado', 'Ar filtrado', 'Tanques de amostras'],
    cratera: ['lava', 'ember', 'Basalto e lava', 'Cinzas e calor extremo', 'Cratera ativa'],
    labirinto: ['chain', 'spark', 'Lajes da cripta', 'Escuridão fria', 'Arcos e braseiros']
  };
  const DOT = { snow: '#fff', ember: '#ffb02a', rain: '#bcd0ee', leaf: '#a6d86a', spark: '#d8b4fe', bubble: '#c8ff9a', dust: '#f0d7a8' };
  const url = (w, h, body, extra) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${extra || ''}>${body}</svg>`)}")`;
  const particles = kind => url(90, 90, each([[12, 14, 1.8], [52, 8, 1.1], [74, 40, 1.9], [30, 52, 1.2], [60, 70, 1.5], [10, 78, 1]], ([x, y, r]) => kind === 'rain' ? L(`M${x} ${y}l-2 7`, DOT[kind], 1, .8) : C(x, y, r, DOT[kind], .95)));

  const cache = {};
  function get(id) {
    const m = MAP[id] || MAP.four, key = MAP[id] ? id : 'four';
    return cache[key] || (cache[key] = {
      scene: url(300, 100, SCENE[key](), ' preserveAspectRatio="xMidYMax slice"'),
      hang: url(60, 16, HANG[m[0]]()),
      dots: particles(m[1]),
      rising: m[1] === 'ember' || m[1] === 'bubble' || m[1] === 'spark',
      terrain: m[2], climate: m[3], landmark: m[4]
    });
  }
  window.QZ_PANEL_ART = { get, ids: Object.keys(MAP), scenes: SCENE };
})();
