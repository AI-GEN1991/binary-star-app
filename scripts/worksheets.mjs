/* Builds the one-page worksheet of every session from scripts/worksheets/*.txt: src/data/sheets.json has the words, src/data/drawings/ the pictures, one file per course (with a small version where the picture would not read),
   and src/data/names.json, the short name each session goes by in the app: the one concept of its worksheet.
   One line per session, in teaching order:  number | the one concept | picture | example | question => answer | (three questions)
   " ~~ sum" after an answer is a calculation: the build stops when it does not give the number in the answer.
   Run: npm run worksheets. The picture language is explained above each drawing function. */
import fs from 'node:fs';
import { createServer } from 'vite';
import { draw } from './worksheets-draw.mjs';
import { frame } from './worksheets-frame.mjs';
import { small } from './worksheets-small.mjs';
import { say } from './worksheets-words.mjs';

const dir = new URL('./worksheets/', import.meta.url), order = JSON.parse(fs.readFileSync(new URL('order.json', dir)));
const lines = fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().flatMap((f) => fs.readFileSync(new URL(f, dir), 'utf8').split('\n').filter(Boolean));
const { hypot, sqrt, log, log2, exp, floor } = Math, bad = [], out = {}, pics = {}, names = {};
const calc = (s) => new Function('hypot', 'sqrt', 'log', 'log2', 'exp', 'floor', 'return ' + s)(hypot, sqrt, log, log2, exp, floor);
let checked = 0;
function answer(no, text) {
  const [a, sum] = text.split(' ~~ ');
  if (sum) {
    const m = /[−-]?\d[\d,]*(\.\d+)?/.exec(a), shown = m && +m[0].replace('−', '-').replace(/,/g, ''), places = m && (m[1] || '.').length - 1, got = calc(sum);
    checked++;
    if (!m || Math.abs(shown - got) > 0.5 * 10 ** -places + 1e-9) bad.push(`${no}: "${a}" but ${sum} = ${got}`);
  }
  return a.trim();
}
lines.forEach((line, i) => {
  const [no, title, picture, example, ...ask] = line.split('|');
  if (+no !== i + 1 || ask.length !== 3) { bad.push(`line ${i + 1}: wrong number or not three questions`); return; }
  const q = ask.map((x) => { const at = x.lastIndexOf(' => '); if (at < 0) bad.push(no + ': no answer in "' + x + '"'); return [x.slice(0, at).trim(), answer(no, x.slice(at + 4))]; });
  let svg = '';
  try { svg = draw(picture); } catch (e) { bad.push(`${no}: picture: ${e.message}`); }
  const [whole, shapes] = frame(svg), mini = small(picture);
  out[order[i]] = { x: example, q, a: say(picture) };
  pics[order[i]] = { p: svg, f: whole, ...(mini ? { m: mini } : shapes ? { s: shapes } : {}) };
  names[order[i]] = title;
});
if (lines.length !== order.length) bad.push(`${lines.length} pages for ${order.length} sessions`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
fs.writeFileSync(new URL('../src/data/sheets.json', import.meta.url), JSON.stringify(out));
fs.writeFileSync(new URL('../src/data/names.json', import.meta.url), JSON.stringify(names, null, 1) + '\n');
// a session that is in more than one course is in the file of the first, the same way src/lib/sheets.ts looks for it
const vite = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname.replace(/%20/g, ' '), logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
const { COURSES } = await vite.ssrLoadModule('/src/data/content.ts'), into = new URL('../src/data/drawings/', import.meta.url), placed = new Set();
await vite.close();
fs.rmSync(into, { recursive: true, force: true }); fs.mkdirSync(into);
for (const c of COURSES) {
  const own = c.ids.filter((v) => pics[v] && !placed.has(v)); own.forEach((v) => placed.add(v));
  if (own.length) fs.writeFileSync(new URL(c.id + '.json', into), JSON.stringify(Object.fromEntries(own.map((v) => [v, pics[v]]))));
}
if (placed.size !== order.length) { console.error(`${order.length - placed.size} pictures without a course`); process.exit(1); }
console.log(`${lines.length} worksheets, ${checked} calculated answers checked.`);
