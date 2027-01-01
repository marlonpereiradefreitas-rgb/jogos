/* Monta o instalador do Windows a partir de dist/win-unpacked (gerado pelo electron-builder):
 *   npx electron-builder --win dir && node installer/build.js
 * Precisa do NSIS (makensis no PATH, em MAKENSIS ou na pasta padrao do Windows). */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const APPDIR = path.join(ROOT, 'dist', 'win-unpacked');
const version = require(path.join(ROOT, 'package.json')).version;
const out = path.join(ROOT, 'dist', `Quarentena Z Setup ${version}.exe`);

if (!fs.existsSync(path.join(APPDIR, 'Quarentena Z.exe'))) {
  console.error('Nao achei dist/win-unpacked. Rode antes: npx electron-builder --win dir');
  process.exit(1);
}

const files = [], dirs = [];
(function walk(rel) {
  for (const e of fs.readdirSync(path.join(APPDIR, rel), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) { dirs.push(r); walk(r); } else files.push({ rel: r, size: fs.statSync(path.join(APPDIR, r)).size });
  }
})('');

const win = rel => rel.split('/').join('\\');
const esc = s => s.replace(/\$/g, '$$$$');

// A copia tem cinco etapas, cada uma com uma cena. O executavel sozinho e dois tercos do jogo,
// entao ele vai em pedacos (juntados no fim): a barra anda de verdade e todas as cenas aparecem.
const total = files.reduce((s, f) => s + f.size, 0);
const stages = [
  ['s1', 'Erguendo as defesas'], ['s2', 'Catalogando os infectados'], ['s3', 'Mapeando os setores'],
  ['s4', 'Despertando as ascensoes'], ['s5', 'Abrindo o canal dos sobreviventes']
];
const MAIN = 'Quarentena Z.exe', CHUNK = Math.ceil(total / 12);
const PARTS = path.join(ROOT, 'dist', 'installer-parts');
fs.rmSync(PARTS, { recursive: true, force: true }); fs.mkdirSync(PARTS, { recursive: true });
const queue = [];
let parts = 0;
for (const f of files) {
  if (f.rel !== MAIN) { queue.push({ ...f, src: path.join(APPDIR, f.rel) }); continue; }
  const data = fs.readFileSync(path.join(APPDIR, f.rel));
  for (let at = 0; at < data.length; at += CHUNK) {
    const src = path.join(PARTS, `main.${parts}`), slice = data.subarray(at, at + CHUNK);
    fs.writeFileSync(src, slice); queue.push({ rel: `main.${parts}`, size: slice.length, src }); parts++;
  }
}
const install = [];
let done = 0, stage = -1;
for (const f of queue) {
  const s = Math.min(stages.length - 1, Math.floor(done / total * stages.length));
  if (s !== stage) { stage = s; install.push(`  !insertmacro STAGE "${stages[s][0]}" "${stages[s][1]}"`); }
  const dir = path.posix.dirname(f.rel);
  install.push(`  SetOutPath "$INSTDIR${dir === '.' ? '' : '\\' + esc(win(dir))}"`);
  install.push(`  File "${f.src}"`);
  done += f.size;
  install.push(`  !insertmacro PROGRESS ${Math.min(99, Math.round(done / total * 100))}`);
}
const join = Array.from({ length: parts }, (_, i) => `  !insertmacro APPEND "$INSTDIR\\main.${i}"`);
const mainSize = files.find(f => f.rel === MAIN).size;
const uninstall = files.map(f => `  Delete "$INSTDIR\\${esc(win(f.rel))}"`)
  .concat(Array.from({ length: parts }, (_, i) => `  Delete "$INSTDIR\\main.${i}"`))
  .concat(dirs.slice().reverse().map(d => `  RMDir "$INSTDIR\\${esc(win(d))}"`));

const nsh = path.join(ROOT, 'dist', 'installer-files.nsh');
fs.writeFileSync(nsh, '\ufeff' + [
  `!define VERSION "${version}"`,
  `!define SIZE_KB ${Math.round(total / 1024)}`,
  `!define MAIN_SIZE ${mainSize}`,
  '!macro INSTALL_FILES', ...install, '!macroend',
  '!macro JOIN_MAIN', ...join, '!macroend',
  '!macro UNINSTALL_FILES', ...uninstall, '!macroend', ''
].join('\n'));

const makensis = [process.env.MAKENSIS, 'C:\\Program Files (x86)\\NSIS\\makensis.exe', 'C:\\Program Files\\NSIS\\makensis.exe']
  .find(p => p && fs.existsSync(p)) || 'makensis';
const D = process.platform === 'win32' ? '/D' : '-D';
const V = process.platform === 'win32' ? '/V2' : '-V2';
const INPUT = process.platform === 'win32' ? ['/INPUTCHARSET', 'UTF8'] : ['-INPUTCHARSET', 'UTF8'];
execFileSync(makensis, [V, ...INPUT, `${D}ROOT=${ROOT}`, `${D}SEP=${path.sep}`, `${D}BUILD_NSH=${nsh}`, `${D}OUTFILE=${out}`, path.join(__dirname, 'quarentena.nsi')], { stdio: 'inherit' });
console.log(`Instalador pronto: ${out} (${(fs.statSync(out).size / 1048576).toFixed(1)} MB, ${files.length} arquivos)`);
