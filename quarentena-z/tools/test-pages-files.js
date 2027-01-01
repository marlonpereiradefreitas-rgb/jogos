// Tudo que o site e o jogo carregam precisa ir para o GitHub Pages (já faltou um CSS no site).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'qz-pages-'));
execFileSync(process.execPath, [path.join(__dirname, 'build-pages.js'), out], { stdio: 'ignore' });
const read = f => fs.readFileSync(path.join(out, f), 'utf8');
const refs = new Set();
for (const f of ['index.html', 'jogar.html', 'sw.js', 'site.css', 'site.js'])
  for (const m of read(f).matchAll(/["'(](?:\.\/)?((?:[\w-]+\/)*[\w.-]+\.(?:js|css|webmanifest|html|woff2|jpg|png|svg))(?:\?[^"')]*)?["')]/g)) refs.add(m[1]);
const data = JSON.parse(read('data.js').match(/window\.QZ_SITE = (.*);/)[1]);
for (const m of data.maps) refs.add('img/mapa-' + m.key + '.jpg');
const source = path.join(__dirname, '..');
const missing = [...refs].filter(f => !fs.existsSync(path.join(out, f)) && (f.includes('/') || fs.existsSync(path.join(source, f))));
fs.rmSync(out, { recursive: true, force: true });
if (missing.length) { console.error('Fora do Pages:', missing.join(', ')); process.exit(1); }
console.log('OK: todos os arquivos do site e do jogo vão para o Pages (' + refs.size + ' referências)');
