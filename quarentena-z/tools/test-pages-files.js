// Tudo que a página carrega precisa ir para o GitHub Pages (já faltou um CSS no site).
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const wf = fs.readFileSync(path.join(root, '..', '.github/workflows/pages.yml'), 'utf8');
const copied = wf.split('\n').filter(l => /\bcp\b/.test(l)).join('\n');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8') + fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const missing = [...new Set([...html.matchAll(/["'](?:\.\/)?((?:[\w-]+\/)*[\w.-]+\.(?:js|css|webmanifest))(?:\?[^"']*)?["']/g)].map(m => m[1]))]
  .filter(f => fs.existsSync(path.join(root, f)))
  .filter(f => {
    const dir = f.split('/')[0];
    if (f.includes('/')) return !copied.includes('cp -r ' + dir);
    return !(copied.includes(f) || (f.endsWith('.css') && copied.includes('*.css')));
  });
if (missing.length) { console.error('Fora do Pages:', missing.join(', ')); process.exit(1); }
console.log('OK: todos os arquivos da página vão para o Pages');
