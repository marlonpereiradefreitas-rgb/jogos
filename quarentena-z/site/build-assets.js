/* Gera site/data.js e site/img/*.jpg a partir do próprio jogo (rode quando o jogo mudar):
 *   node site/build-assets.js          (precisa do Playwright) */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.join(__dirname, '..'), IMG = path.join(__dirname, 'img');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(d); });
});

// as ascensões (nome e poderes) são lidas do código do jogo
const game = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8');
const asc = eval('(' + game.match(/const ASCENSION_BALANCE = (\{[\s\S]*?\n\});/)[1] + ')');

srv.listen(0, async () => {
  const browser = await chromium.launch();
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  fs.mkdirSync(IMG, { recursive: true });
  const open = async (opt) => {
    const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, opt));
    const page = await ctx.newPage(); await page.route(/^https?:\/\/(?!127)/, r => r.abort());
    await page.goto(url); await page.waitForFunction(() => window.ZTD); await page.waitForTimeout(700);
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: path.join(IMG, name + '.jpg'), type: 'jpeg', quality: 82 });

  let page = await open({ viewport: { width: 1600, height: 900 } });
  // textos
  await page.evaluate(() => document.getElementById('btnHomeBestiary').click()); await page.waitForTimeout(500);
  const data = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#bestiaryGrid .bst-card')];
    const keys = Object.keys(window.ZTD.ZOMBIES);
    return {
      towers: Object.entries(window.ZTD.TOWERS).map(([key, t]) => ({ key, name: t.name, cost: t.cost, text: t.short, role: t.role === 'support' ? 'support' : 'combat', type: t.dtype })),
      zombies: cards.map((c, i) => { const z = window.ZTD.ZOMBIES[keys[i]]; return { key: keys[i], name: z.name, hp: z.hp, speed: z.speed, armor: Math.round((z.armor || 0) * 100), boss: !!z.boss, wave: c.querySelector('small').textContent, tip: c.querySelector('.bst-tip').textContent }; }),
      maps: Object.entries(window.ZTD.MAPS).filter(([, m]) => !m.secret).sort((a, b) => !!b[1].special - !!a[1].special).map(([key, m]) => ({ key, name: m.name }))
    };
  });
  for (const t of data.towers) { const a = asc[t.key]; if (a && a.title) { t.asc = a.title; t.perks = a.perks; } }
  fs.writeFileSync(path.join(__dirname, 'data.js'), '/* gerado por site/build-assets.js — não edite à mão */\nwindow.QZ_SITE = ' + JSON.stringify(data) + ';\n');

  // miniaturas dos mapas
  await page.evaluate(() => { document.getElementById('bestiaryModal').classList.add('hidden'); document.getElementById('btnPlay').click(); });
  for (const m of data.maps) {
    const src = await page.evaluate(async id => {
      window.ZTD.selectMap(id); await new Promise(r => setTimeout(r, 150));
      const src = document.getElementById('bgCanvas'), c = document.createElement('canvas'); c.width = 720; c.height = 440;
      const s = Math.max(c.width / src.width, c.height / src.height);
      c.getContext('2d').drawImage(src, (c.width - src.width * s) / 2, (c.height - src.height * s) / 2, src.width * s, src.height * s);
      return c.toDataURL('image/jpeg', .8);
    }, m.key);
    fs.writeFileSync(path.join(IMG, 'mapa-' + m.key + '.jpg'), Buffer.from(src.split(',')[1], 'base64'));
  }
  await page.context().close();

  // capturas de uma batalha, no computador e no celular
  const battle = async (page, map) => {
    await page.evaluate(() => document.getElementById('btnHomePlay').click()); await page.waitForTimeout(400);
    await page.evaluate(id => document.querySelector('.map-card[data-map="' + id + '"]').click(), map);
    await page.evaluate(() => document.getElementById('btnPlay').click()); await page.waitForTimeout(900);
    await page.evaluate(() => {
      const Z = window.ZTD; const keys = Object.keys(Z.TOWERS); let k = 0;
      const free = (x, y) => !Z.validSpot(x, y);
      const road = (x, y) => [0, 1, 2, 3, 4, 5, 6, 7].some(a => Z.validSpot(x + Math.cos(a * .785) * 46, y + Math.sin(a * .785) * 46) === 'Não pode construir no caminho');
      for (let i = 0; i < 900 && Z.towers.length < 14; i++) { const x = 110 + (i * 233) % 690, y = 95 + (i * 151) % 465;
        if (!free(x, y) || !road(x, y) || Z.towers.some(t => Math.hypot(t.x - x, t.y - y) < 74)) continue; Z.G.money = 999999; const n = Z.towers.length; Z.placeTower(keys[(k * 5) % keys.length], x, y);
        if (Z.towers.length > n) { const t = Z.towers[n]; for (let j = 0; j < 4; j++) { Z.G.money = 999999; Z.upgradeTower(t, 0, k % 3); } k++; }
      }
      Z.towers.slice(0, 2).forEach(t => t.paragon = true); Z.G.life = 1e9; Z.G.money = 4200;
      for (let i = 0; i < 34; i++) { const z = Z.acquireZombie(['common', 'runner', 'armored', 'toxic', 'brute', 'camo', 'healer', 'shielded', 'giant'][i % 9], 18); z.dist = 40 + i * 34; z.place(); z.max = z.hp = z.hp * 30; Z.zombies.push(z); }
      Z.WM.num = 17; Z.dispatch({ type: 'wave' }); Z.WM.state = 'active'; Z.WM.queue.push({ t: 1e9, type: 'common', wave: 18 });
    });
    await page.waitForTimeout(2600);
    await page.evaluate(() => { window.ZTD.G.banner = null; });
    await page.evaluate(() => { for (const id of ['toasts', 'hint', 'weatherAlertBanner']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } });
    await page.waitForTimeout(150);
  };
  for (const [name, map] of [['batalha', 'clareira'], ['batalha-2', 'cratera']]) {
    page = await open({ viewport: { width: 1600, height: 900 } }); await battle(page, map); await shot(page, name); await page.context().close();
  }
  page = await open({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) Chrome/120 Mobile Safari/537.36' });
  await battle(page, 'highway'); await shot(page, 'celular'); await page.context().close();
  page = await open({ viewport: { width: 1600, height: 900 } });
  await page.evaluate(() => document.getElementById('btnHomePlay').click()); await page.waitForTimeout(900); await shot(page, 'setores'); await page.context().close();

  // imagem de compartilhamento (1200x630) com a arte da tela do instalador
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const art = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'installer', 'art', '200', 'welcome.jpg')).toString('base64');
  await og.setContent('<body style="margin:0;overflow:hidden;width:1200px;height:630px;background:url(' + art + ') center top/1200px auto no-repeat #0a0e17"></body>');
  await og.waitForTimeout(300); await og.screenshot({ path: path.join(IMG, 'compartilhar.jpg'), type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 580 } });
  await browser.close(); srv.close();
  console.log(data.towers.length, 'torres', data.zombies.length, 'infectados', data.maps.length, 'mapas');
});
