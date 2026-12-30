/* Builds src/data/sheets.json, the one-page worksheet of every session, from scripts/worksheets/*.txt.
   One line per session, in teaching order:  number | the one concept | picture | example | question => answer | (three questions)
   " ~~ sum" after an answer is a calculation: the build stops when it does not give the number in the answer.
   Run: npm run worksheets. The picture language is explained above each drawing function. */
import fs from 'node:fs';
import { draw } from './worksheets-draw.mjs';

const dir = new URL('./worksheets/', import.meta.url), order = JSON.parse(fs.readFileSync(new URL('order.json', dir)));
const lines = fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().flatMap((f) => fs.readFileSync(new URL(f, dir), 'utf8').split('\n').filter(Boolean));
const { hypot, sqrt, log, log2, exp, floor } = Math, bad = [], out = {};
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
  out[order[i]] = { t: title, x: example, q, p: svg };
});
if (lines.length !== order.length) bad.push(`${lines.length} pages for ${order.length} sessions`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
fs.writeFileSync(new URL('../src/data/sheets.json', import.meta.url), JSON.stringify(out));
console.log(`${lines.length} worksheets, ${checked} calculated answers checked.`);
