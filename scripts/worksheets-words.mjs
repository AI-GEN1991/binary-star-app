/* What a worksheet picture says in words, for people who hear the page instead of seeing it. Made from the same line that draws it. */
const nice = (t) => String(t).replace(/_/g, ' ').replace(/^-(?=[\d.])/, '−').replace(/·$/, '').trim();
const plain = (t) => nice(t.trim().replace(/\*$/, ''));
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const parts = (s) => s.split(';').map((t) => t.trim());
const valued = (t) => { const u = plain(t), i = u.lastIndexOf(' '); return [u.slice(0, i), u.slice(i + 1)]; };
const round = (v) => nice(String(+v.toFixed(Math.abs(v) < 1 ? 2 : 1)));

const SAY = {
  flow: (s) => (s.includes(' < ') ? 'Steps that run backwards, from ' + s.split(' < ').reverse().map(plain).join(', to ') : 'Steps: ' + s.split(' > ').map(plain).join(', then ')),
  loop: (s) => 'A loop: ' + s.split(' > ').map(plain).join(', then ') + ', and round again',
  bars: (s) => 'Bars: ' + list(parts(s).map((t) => valued(t).join(' '))),
  split: (s) => { const v = parts(s).map(valued); return 'One whole, cut into ' + (v.every((x) => x[1] === '1') ? `${v.length} equal parts: ` + list(v.map((x) => x[0])) : 'parts: ' + list(v.map((x) => x.join(' ')))); },
  line: (s) => { const [h, ...m] = parts(s), [a, b] = h.split(' '); return `A number line from ${nice(a)} to ${nice(b)}, with marks at ` + list(m.map((t) => { const u = plain(t), i = u.indexOf(' '); return i < 0 ? u : `${u.slice(0, i)} (${u.slice(i + 1)})`; })); },
  venn: (s) => { const [a, b, both] = parts(s); return `Two circles that overlap: ${a}, and ${b}. Where they overlap: ${both}`; },
  net: (s) => { const [h, ...names] = parts(s); return 'A network of circles in layers: ' + list(h.split(' ').map((n, i) => (names[i] ? `${n} ${names[i]}` : n))) + '. Every circle is joined to all of the next layer'; },
  seq: (s) => { const [h, ...links] = parts(s), w = h.split(' '); return `The words “${h}”, with arrows: ` + list(links.map((t) => { const [, a, b, l] = /^(\d+)>(\d+) ?(.*)$/.exec(t); return `from “${w[a]}” to “${w[b]}”${l ? ` (${l})` : ''}`; })); },
  tree: (s) => {
    const read = (t) => { const i = t.indexOf('('); if (i < 0) return { t: t.trim(), c: [] }; const c = ['']; let d = 0; for (const ch of t.slice(i + 1, t.lastIndexOf(')'))) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) c.push(''); else c[c.length - 1] += ch; } return { t: t.slice(0, i).trim(), c: c.map(read) }; };
    const out = []; (function go(n) { if (n.c.length) { out.push(`${nice(n.t)} splits into ${list(n.c.map((x) => nice(x.t)))}`); n.c.forEach(go); } })(read(s));
    return 'A tree. ' + out.join('. ');
  },
  graph: (s) => {
    const names = [], out = [];
    for (const t of parts(s)) { const m = /^(.+?) ([\d.]+),([\d.]+)$/.exec(t); if (m) names.push(m[1]); else { const [a, r] = t.split('>'), b = names.filter((k) => r === k || r.startsWith(k + ' ')).sort((p, q) => q.length - p.length)[0], l = r.slice(b.length).trim(); out.push(`${nice(a)} to ${nice(b)}${l ? ` (${l})` : ''}`); } }
    return 'Boxes joined by arrows: ' + list(out);
  },
  grid: (s) => parts(s).map((t) => {
    if (t[0] === '^') return `(${t.slice(1).trim()})`;
    if (t[0] === '"') return 'and';
    if (/^([×=+]|>.*)$/.test(t)) return t[0] === '>' ? (t.length > 1 ? `then, by ${t.slice(1).trim()},` : 'then') : { '×': 'times', '=': 'equals', '+': 'plus' }[t[0]];
    if (/^\d+×\d+( |$)/.test(t)) return `a block of ${t.replace(' table', '')}`;
    const m = /^s(\d+) /.exec(t), rows = (m ? t.slice(m[0].length) : t).split(' / ').map((r) => r.trim().split(/\s+/).map((x) => (x === '_' ? 'empty' : plain(x))).join(' '));
    return (m ? 'a grid of grey squares, 0 is black: ' : rows.length > 1 ? 'a table with the rows ' : '') + rows.join('; ');
  }).join(' ').replace(/^./, (c) => c.toUpperCase()),
  plot: chart, plane: chart
};
function chart(s) {
  const [head, ...items] = parts(s), [x0, x1] = head.split(' ').map(Number), M = { sin: Math.sin, cos: Math.cos, exp: Math.exp, log: Math.log, sqrt: Math.sqrt, abs: Math.abs, tanh: Math.tanh, pi: Math.PI };
  const names = items.filter((t) => t[0] === "'").map((t) => t.slice(1).trim()), out = [], at = (a) => `${a.map(nice).join(', ')}`; let f = null, c = 0;
  const xl = items.find((t) => t.startsWith('xl ')), yl = items.find((t) => t.startsWith('yl '));
  if (xl || yl) out.push([xl && `across: ${xl.slice(3)}`, yl && `up: ${yl.slice(3)}`].filter(Boolean).join(', '));
  for (const t of items) {
    if (/^(xl|yl) |^'|^!$/.test(t)) continue;
    if (/^f /.test(t)) {
      const fn = new Function(...Object.keys(M), 'x', 'return ' + t.slice(2)); f = (x) => fn(...Object.values(M), x);
      const v = [x0, (x0 + x1) / 2, x1].map((x) => [x, f(x)]).filter((p) => Number.isFinite(p[1]));
      out.push(`${names[c] ? `the curve “${names[c]}”` : 'a curve'} through ${list(v.map((p) => `(${p.map(round).join(', ')})`))}`); c++; continue;
    }
    const sign = t[0], cut = t.slice(1).trim(), i = cut.indexOf(' '), n = (i < 0 ? cut : cut.slice(0, i)).split(','), label = i < 0 ? '' : cut.slice(i + 1), tag = label ? `“${label}” ` : '';
    if (sign === '#') out.push(`the area under the curve from ${at([n[0]])} to ${at([n[1]])} is filled`);
    else if (sign === '@') out.push(`${tag}a point on the curve at (${nice(n[0])}, ${round(f(+n[0]))})`);
    else if (sign === '*' || sign === '+') out.push(`${tag}${sign === '+' ? 'a marked' : 'a'} point at (${at(n)})`);
    else if (sign === ':') out.push(`${tag}an upright line at ${at(n)}`);
    else if (sign === '=') out.push(`${tag}a level line at ${at(n)}`);
    else if (sign === '"') out.push(`the words “${label}” near (${at(n)})`);
    else if ('>-.'.includes(sign)) { const [a, b] = n.length === 2 ? [['0', '0'], n] : [n.slice(0, 2), n.slice(2)]; out.push(`${tag}${{ '>': 'an arrow', '-': 'a line', '.': 'a dashed line' }[sign]} from (${at(a)}) to (${at(b)})`); }
    else if (sign === '%') out.push(`${tag}a filled shape`);
    else if (sign === '(') out.push(`a ring around (${at(n.slice(0, 2))})`);
    else if (sign === '&') out.push(`a group of ${n[2]} dots around (${at(n.slice(0, 2))})`);
  }
  return 'A chart: ' + out.join('; ');
}
export function say(s) { const i = s.indexOf(' '); return SAY[s.slice(0, i)](s.slice(i + 1)).replace(/\s+/g, ' ').trim().replace(/[^.?!]$/, '$&.'); }
