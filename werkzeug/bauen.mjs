// Baut index.html und sw.js aus src/ und inhalt/. Aufruf: node werkzeug/bauen.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const W = join(dirname(fileURLToPath(import.meta.url)), '..'), lies = p => readFileSync(join(W, p), 'utf8');
export async function inhaltLaden() { const I = {}; for (const f of readdirSync(join(W, 'inhalt')).filter(f => f.endsWith('.mjs')).sort()) Object.assign(I, await import(join(W, 'inhalt', f))); return I; }
export const TEILE = ['speicher', 'kern', 'dateien', 'firmen', 'anlagen', 'oberflaeche', 'pdf', 'start'];
export async function bauen() {
  const js = "const INHALT=JSON.parse(document.getElementById('inhalt').textContent);\n" + TEILE.map(t => lies(`src/js/${t}.js`)).join('\n').replace('__FBCONFIG__', () => lies('src/firebase.json').trim());
  const html = lies('src/index.html').replace('__CSS__', () => lies('src/stil.css').trim()).replace('__INHALT__', () => JSON.stringify(globalInhalt).replace(/</g, '\\u003c')).replace('__JS__', () => js.replace(/<\/script/gi, '<\\/script'));
  return { html, sw: lies('src/sw.js').replace('__VERSION__', createHash('sha1').update(html).digest('hex').slice(0, 10)) };
}
const globalInhalt = await inhaltLaden();
if (process.argv[1] === fileURLToPath(import.meta.url)) { const { html, sw } = await bauen(); writeFileSync(join(W, 'index.html'), html); writeFileSync(join(W, 'sw.js'), sw); console.log('index.html', Math.round(html.length / 1024) + ' KB, sw.js'); }
