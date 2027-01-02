/* Gera assets/thumbs/<mapa>.jpg a partir do próprio jogo. Rode quando a arte de um mapa mudar:
 *   node tools/make-thumbs.js          (precisa do Playwright) */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (_) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets', 'thumbs');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); r.end(d); });
});
srv.listen(0, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, serviceWorkers: 'block' });
  await page.route(/^https?:\/\/(?!127)/, r => r.abort());
  await page.goto('http://127.0.0.1:' + srv.address().port + '/'); await page.waitForFunction(() => window.ZTD); await page.waitForTimeout(700);
  fs.mkdirSync(OUT, { recursive: true });
  const ids = await page.evaluate(() => Object.keys(window.ZTD.MAPS));
  for (const id of ids) {
    const url = await page.evaluate(id => window.ZTD.paintMapThumb(id), id);
    fs.writeFileSync(path.join(OUT, id + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(ids.length, 'miniaturas');
  await browser.close(); srv.close();
});
