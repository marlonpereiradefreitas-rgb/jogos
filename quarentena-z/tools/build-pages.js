// Monta o que vai para o GitHub Pages: o site na raiz e o jogo em jogar.html.
//   node tools/build-pages.js <pasta-de-saida>
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || path.join(root, '..', 'site'));
const copy = (from, to) => fs.cpSync(path.join(root, from), path.join(out, to || from), { recursive: true });

fs.mkdirSync(out, { recursive: true });
copy('index.html', 'jogar.html');
for (const f of ['game.js', 'sw.js', 'assets', 'modules', ...fs.readdirSync(root).filter(f => f.endsWith('.css'))]) copy(f);
for (const f of ['index.html', 'site.css', 'site.js', 'data.js', 'img', 'fonts']) copy('site/' + f, f);
// o app instalado abre direto no jogo
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
manifest.start_url = './jogar.html';
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Pages montado em', out);
