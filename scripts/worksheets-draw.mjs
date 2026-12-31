/* Small line drawings for the worksheets. They use classes, so the screen shows them light on dark and paper dark on white. */
const W = 340, FS = 14, CH = 7.3;
const wide = (t, fs = FS) => [...String(t)].reduce((n, c) => n + (/[ilj.,:;'|! ]/.test(c) ? 0.58 : /[mwMW%—]/.test(c) ? 1.35 : /[A-Z×→+=−]/.test(c) ? 1.15 : c.codePointAt(0) > 0x1f000 ? 2.4 : 1), 0) * CH * (fs / FS);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n1 = (v) => String(+v.toFixed(1));
const nice = (t) => String(t).replace(/_/g, ' ').replace(/^-(?=[\d.])/, '−');
const text = (x, y, t, cls = '', anchor = 'middle', fs) => `<text x="${n1(x)}" y="${n1(y)}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}${cls ? ` class="${cls}"` : ''}${fs ? ` font-size="${fs}"` : ''}>${esc(nice(t))}</text>`;
const path = (d, cls) => `<path d="${d}" class="${cls}"/>`;
const rect = (x, y, w, h, cls, r = 8) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" class="${cls}"/>`;
const dot = (x, y, cls, r = 4.5) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" class="${cls}"/>`;
const svg = (h, body, w = W) => `<svg viewBox="0 0 ${n1(w)} ${n1(h)}">${body}</svg>`;
const star = (t) => (t.endsWith('*') ? [t.slice(0, -1).trim(), true] : [t, false]);
function wrap(t, max, fs) {
  const out = [];
  for (const w of nice(t).split(' ')) { const last = out[out.length - 1]; if (last && wide(last + ' ' + w, fs) <= max) out[out.length - 1] = last + ' ' + w; else out.push(w); }
  return out;
}
function arrow(x1, y1, x2, y2, cls = 'ax') {
  const a = Math.atan2(y2 - y1, x2 - x1), s = 8, p = (d) => `${n1(x2 - s * Math.cos(a + d))} ${n1(y2 - s * Math.sin(a + d))}`;
  return path(`M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}M${p(0.5)}L${n1(x2)} ${n1(y2)}L${p(-0.5)}`, cls);
}
/** A rounded box around wrapped text, centred on x, y. */
function box(x, y, w, t, hot, h) {
  const ls = wrap(t, w - 10), hh = h || ls.length * 18 + 16;
  return rect(x - w / 2, y - hh / 2, w, hh, hot ? 'b hot' : 'b') + ls.map((l, i) => text(x, y + 5 + (i - (ls.length - 1) / 2) * 18, l, hot ? 'hi' : '')).join('');
}
const edge = (a, b) => {      // where the line from a to b leaves a's box
  const dx = b.x - a.x, dy = b.y - a.y, k = Math.min(dx ? (a.w / 2 + 3) / Math.abs(dx) : 9, dy ? (a.h / 2 + 3) / Math.abs(dy) : 9);
  return [a.x + dx * k, a.y + dy * k];
};

/* flow a > b* > c    boxes in a row, or below each other when the words are long; * marks the important one */
function flow(s) {
  const back = s.includes(' < '), items = s.split(back ? ' < ' : ' > ').map((t) => star(t.trim())), n = items.length, need = (pad, g) => items.reduce((a, [t]) => a + wide(t) + pad, 0) + (n - 1) * g;
  const tight = n > 4 && need(18, 24) > W - 4 && need(12, 16) <= W - 4, gap = tight ? 16 : 24, end = tight ? 2 : 4, w = (W - 4 - (n - 1) * gap) / n;      // many short steps: closer together
  const single = items.map(([t]) => wide(t) + (tight ? 12 : 18)), sum = single.reduce((a, b) => a + b, 0) + (n - 1) * gap;
  const inRow = sum <= W - 4 || items.every(([t]) => t.split(' ').every((x) => wide(x) <= w - 10));
  if (inRow) {
    const ws = sum <= W - 4 ? single : items.map(() => w), h = Math.max(...items.map(([t], i) => wrap(t, ws[i] - 10).length)) * 18 + 16, all = ws.reduce((a, b) => a + b, 0) + (n - 1) * gap;
    let x = (W - all) / 2, out = '';
    items.forEach(([t, hot], i) => { out += box(x + ws[i] / 2, h / 2 + 4, ws[i], t, hot, h); x += ws[i]; if (i < n - 1) { out += back ? arrow(x + gap - end, h / 2 + 4, x + end, h / 2 + 4) : arrow(x + end, h / 2 + 4, x + gap - end, h / 2 + 4); x += gap; } });
    return svg(h + 8, out);
  }
  let y = 4, out = ''; const bw = Math.min(W - 40, Math.max(...single) + 14);
  items.forEach(([t, hot], i) => { const h = wrap(t, bw - 10).length * 18 + 14; out += box(W / 2, y + h / 2, bw, t, hot, h); y += h; if (i < n - 1) { out += back ? arrow(W / 2, y + 18, W / 2, y + 4) : arrow(W / 2, y + 4, W / 2, y + 18); y += 22; } });
  return svg(y + 4, out);
}
/* loop a > b > c    the same, going round */
function loop(s) {
  const items = s.split(' > ').map((t) => star(t.trim())), n = items.length, at = n === 3 ? [[170, 28], [262, 128], [78, 128]] : [[82, 30], [258, 30], [258, 128], [82, 128]];
  const b = items.map(([t, hot], i) => { const w = Math.min(130, wide(t) + 22), ls = wrap(t, w - 10); return { x: at[i][0], y: at[i][1], w, h: ls.length * 18 + 16, t, hot }; });
  return svg(160, b.map((a, i) => { const c = b[(i + 1) % n]; return arrow(...edge(a, c), ...edge(c, a)) + box(a.x, a.y, a.w, a.t, a.hot, a.h); }).join(''));
}
/* grid 1 2 / 3 4*; × ; 5 / 6; = ; 7 / 8; ^caption    tables with signs between them. s9 first: shades from 0 to 9. " leaves room. 6×1 draws an empty block */
function grid(s) {
  const parts = [];
  for (const raw of s.split(';')) {
    const t = raw.trim();
    if (t[0] === '^') { parts[parts.length - 1].cap = t.slice(1); continue; }
    if (t[0] === '"') { parts.push({ gap: true, w: 14, h: 0 }); continue; }
    if (/^([×=+]|>.*)$/.test(t)) { const label = t.slice(1).trim(); parts.push(t[0] === '>' ? { arrow: label, w: label ? Math.max(40, Math.min(92, wide(label, 12) + 8)) : 26, h: 30 } : { op: t, w: 16, h: 30 }); continue; }
    const b = /^(\d+)×(\d+)( .*)?$/.exec(t);
    if (b) { parts.push({ block: t, w: 26 + 13 * +b[2], h: 24 + 13 * +b[1] }); continue; }
    const m = /^s(\d+) /.exec(t), rows = (m ? t.slice(m[0].length) : t).split(' / ').map((r) => r.trim().split(/\s+/).map(star)), cols = Math.max(...rows.map((r) => r.length));
    const cw = Array.from({ length: cols }, (_, c) => (m ? 24 : Math.max(28, ...rows.map((r) => (r[c] ? wide(nice(r[c][0])) + 12 : 0))))), ch = m ? 24 : 28;
    parts.push({ rows, cw, ch, shade: m && +m[1], w: cw.reduce((a, x) => a + x, 0), h: rows.length * ch });
  }
  const size = (l) => l.reduce((a, p) => a + Math.max(p.w, p.cap ? Math.min(wide(p.cap, 12), p.w + 60) : 0), 0) + (l.length - 1) * 8;
  let lines = [parts];
  if (size(parts) > W && parts.some((p) => p.gap)) { lines = [[]]; for (const p of parts) if (p.gap) lines.push([]); else lines[lines.length - 1].push(p); }
  const full = Math.max(W, ...lines.map(size));
  let y = 2, out = '';
  for (const l of lines) {
    const h = Math.max(...l.map((p) => p.h)), caps = l.some((p) => p.cap); let x = (full - size(l)) / 2, deep = 0;
    for (const p of l) {
      const room = Math.max(p.w, p.cap ? Math.min(wide(p.cap, 12), p.w + 60) : 0), x0 = x + (room - p.w) / 2, cy = y + h / 2, y0 = cy - p.h / 2;
      if (p.op) out += text(x + p.w / 2, cy + 6, p.op, 'big');
      else if (p.arrow !== undefined) { const ls = p.arrow ? wrap(p.arrow, p.w, 12) : []; out += arrow(x + 3, cy, x + p.w - 3, cy) + ls.map((t, i) => text(x + p.w / 2, cy - 8 - (ls.length - 1 - i) * 14, t, 'm', 'middle', 12)).join(''); }
      else if (p.block) out += rect(x0, y0, p.w, p.h, 'b', 4) + text(x0 + p.w / 2, cy + 5, p.block.replace(' table', ''), '');
      else if (p.rows) {
        p.rows.forEach((r, i) => { let cx = x0; p.cw.forEach((w, c) => { const [v, hot] = r[c] || ['', false];
          if (p.shade) out += `<rect x="${n1(cx + 1)}" y="${n1(y0 + i * p.ch + 1)}" width="22" height="22" rx="3" class="px" style="fill:#${Math.round(255 * (0.06 + (0.94 * v) / p.shade)).toString(16).padStart(2, '0').repeat(3)}"/>`;
          else if (v && v !== '_') out += (hot ? rect(cx + 1.5, y0 + i * p.ch + 1.5, w - 3, p.ch - 3, 'hot', 6) : '') + text(cx + w / 2, y0 + i * p.ch + 19, v, hot ? 'hi' : '');
          cx += w; }); });
        if (!p.shade) { const x1 = x0 + p.w; out += path(`M${n1(x0 + 4)} ${n1(y0)}h-6v${p.h}h6M${n1(x1 - 4)} ${n1(y0)}h6v${p.h}h-6`, 'br'); }
      }
      if (p.cap) { const ls = wrap(p.cap, room + 8, 12); ls.forEach((t, i) => { out += text(x + room / 2, y0 + p.h + 18 + i * 14, t, 'm', 'middle', 12); }); deep = Math.max(deep, 14 * ls.length + 8); }
      x += room + 8;
    }
    y += h + (caps ? deep : 0) + 16;
  }
  return svg(y - 10, out, full);
}
/** Finds room for labels: tries the places around a point until nothing is in the way. */
function placer(w, h) {
  const used = [], hits = (a) => used.reduce((n, b) => n + Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), 0) + (a[0] < 0 || a[2] > w || a[1] < 0 || a[3] > h ? 400 : 0);
  return {
    keep: (x, y, r) => used.push([x - r, y - r, x + r, y + r]),
    along: (x1, y1, x2, y2) => { const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 12); for (let i = 0; i <= n; i++) used.push([x1 + ((x2 - x1) * i) / n - 2, y1 + ((y2 - y1) * i) / n - 2, x1 + ((x2 - x1) * i) / n + 2, y1 + ((y2 - y1) * i) / n + 2]); },
    put(x, y, t, cls, d = 9) {
      const tw = wide(t), spots = [[d, -d + 3], [-d - tw, -d + 3], [d, d + 10], [-d - tw, d + 10], [-tw / 2, -d - 2], [-tw / 2, d + 13], [d + 2, 5], [-d - 2 - tw, 5], [d, -d - 12], [-d - tw, -d - 12], [-tw / 2, -d - 18], [-tw / 2, d + 28]];
      let best = null, low = Infinity;
      for (const [dx, dy] of spots) { const b = [x + dx, y + dy - 11, x + dx + tw, y + dy + 3], c = hits(b); if (c < low - 0.01) { low = c; best = b; } }
      used.push(best);
      return text(best[0], best[3] - 3, t, cls, 'start');
    }
  };
}
/* line 0 10; 3 label*; 8    marks on a number line: the value below, its label above */
function line(s) {
  const [head, ...marks] = s.split(';').map((x) => x.trim()), [lo, hi] = head.split(' ').map(Number), px = (v) => 24 + ((v - lo) / (hi - lo)) * (W - 48), rowsUp = [], rowsLow = [];
  const fit = (rows, x, w) => { let r = 0; while (rows[r]?.some(([a, b]) => x - w / 2 < b + 5 && x + w / 2 > a - 5)) r++; (rows[r] ||= []).push([x - w / 2, x + w / 2]); return r; };
  const m = marks.map((t) => { const [u, hot] = star(t), i = u.indexOf(' '), v = i < 0 ? u : u.slice(0, i), l = i < 0 ? '' : u.slice(i + 1); return { v, l, hot, x: px(+v) }; });
  m.forEach((k) => { if (k.l) { const w = wide(k.l), x = Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, k.x)); k.lx = x; k.up = fit(rowsUp, x, w); } k.low = fit(rowsLow, k.x, wide(k.v)); });
  const y = 22 + rowsUp.length * 19;
  return svg(y + 14 + rowsLow.length * 18, path(`M8 ${y}H${W - 8}`, 'ax') + m.map((k) => (k.l ? (k.up ? path(`M${n1(k.x)} ${y - 8}V${n1(y - 13 - k.up * 19 + 3)}`, 'dash') : '') + text(k.lx, y - 14 - k.up * 19, k.l, k.hot ? 'hi' : '') : '') + dot(k.x, y, k.hot ? 'f1' : 'f0', k.hot ? 6.5 : 5) + text(k.x, y + 22 + k.low * 18, k.v, 'm')).join(''));
}
/* bars label 30; other label 50*    one bar each, always starting at 0 */
function bars(s) {
  const b = s.split(';').map((t) => { const [u, hot] = star(t.trim()), i = u.lastIndexOf(' '); return { l: u.slice(0, i), v: u.slice(i + 1), hot }; }), num = b.map((x) => +x.v);
  const lw = Math.min(130, Math.max(...b.map((x) => wide(x.l)))), vw = Math.max(...b.map((x) => wide(x.v))), lo = Math.min(0, ...num), hi = Math.max(...num), x0 = lw + 12, k = (W - x0 - vw - 10 - (lo < 0 ? vw : 0)) / (hi - lo), zero = x0 + (lo < 0 ? vw : 0) - lo * k;
  return svg(b.length * 32 + 4, b.map((x, i) => { const w = Math.max(1.5, Math.abs(num[i]) * k), y = i * 32 + 6; return text(x0 - 8, y + 15, x.l, '', 'end') + rect(num[i] < 0 ? zero - w : zero, y, w, 21, x.hot ? 'f1' : 'f0', 4) + text(num[i] < 0 ? zero + 6 : zero + w + 6, y + 15, x.v, x.hot ? 'hi' : 'm', 'start'); }).join('') + path(`M${n1(zero)} 0V${b.length * 32}`, 'ax'));
}
/* split label 7*; label 3    one whole, cut into shares */
function split(s) {
  const b = s.split(';').map((t) => { const [u, hot] = star(t.trim()), i = u.lastIndexOf(' '); return { l: u.slice(0, i), v: +u.slice(i + 1), hot }; }), sum = b.reduce((a, x) => a + x.v, 0), same = b.every((x) => x.v === 1);
  let x = 4, end = -9, out = '';
  for (const p of b) {
    const w = ((W - 8) * p.v) / sum, t = same ? p.l : `${p.l} ${p.v}`, tw = wide(t), mid = Math.min(W - 4 - tw / 2, Math.max(4 + tw / 2, x + w / 2)), low = mid - tw / 2 < end + 6;
    out += rect(x + 1, 8, Math.max(2, w - 2), 44, p.hot ? 'f1' : 'f0', 6) + text(mid, low ? 90 : 72, t, p.hot ? 'hi' : ''); if (!low) end = mid + tw / 2; x += w;
  }
  return svg(96, out);
}
/* venn left; right; both */
function venn(s) {
  const [a, b, both] = s.split(';').map((t) => t.trim()), t = (x, l, cls, w) => wrap(l, w).map((v, i, all) => text(x, 85 + (i - (all.length - 1) / 2) * 18, v, cls)).join('');
  return svg(162, `<circle cx="120" cy="80" r="76" class="c1"/><circle cx="220" cy="80" r="76" class="c2"/>` + t(88, a, '', 78) + t(252, b, '', 78) + t(170, both, 'hi', 48));
}
/* tree root(child(leaf,leaf),child) */
function tree(s) {
  const read = (t) => { const i = t.indexOf('('); if (i < 0) return { t: t.trim(), c: [] }; const inside = t.slice(i + 1, t.lastIndexOf(')')), c = ['']; let d = 0; for (const ch of inside) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) c.push(''); else c[c.length - 1] += ch; } return { t: t.slice(0, i).trim(), c: c.map(read) }; };
  const root = read(s), leaves = []; let deep = 0;
  (function walk(n, d) { n.d = d; deep = Math.max(deep, d); if (n.c.length) n.c.forEach((c) => walk(c, d + 1)); else leaves.push(n); })(root, 0);
  leaves.forEach((n, i) => { n.x = (W * (i + 0.5)) / leaves.length; });
  (function mid(n) { if (n.c.length) { n.c.forEach(mid); n.x = (n.c[0].x + n.c[n.c.length - 1].x) / 2; } })(root);
  let out = ''; const y = (d) => 20 + d * 54;
  (function go(n) { n.c.forEach((c) => { out += path(`M${n1(n.x)} ${y(n.d) + 15}L${n1(c.x)} ${y(c.d) - 15}`, 'ax'); go(c); }); const w = Math.max(32, wide(n.t) + 16); out += rect(n.x - w / 2, y(n.d) - 14, w, 28, n.d ? 'b' : 'b hot') + text(n.x, y(n.d) + 5, n.t, n.d ? '' : 'hi'); })(root);
  return svg(y(deep) + 18, out);
}
/* net 3 4 2; names of the layers */
function net(s) {
  const [head, ...names] = s.split(';').map((t) => t.trim()), ls = head.split(' ').map(Number), pos = ls.map((n, i) => Array.from({ length: n }, (_, k) => [50 + (i * 240) / (ls.length - 1), 82 + (k - (n - 1) / 2) * 40]));
  let out = '';
  for (let i = 1; i < ls.length; i++) for (const a of pos[i - 1]) for (const b of pos[i]) out += path(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, 'thin');
  pos.forEach((p, i) => p.forEach(([x, y], k) => { out += dot(x, y, i && i < ls.length - 1 ? (names.includes('some switched off') && k % 2 ? 'off' : 'f1') : 'f0', 12); }));
  return svg(182, out + names.slice(0, ls.length).map((t, i) => { const tw = wide(t), x = Math.min(W - tw / 2, Math.max(tw / 2, pos[i][0][0])); return text(x, 176, t, 'm'); }).join(''));
}
/* graph Name x,y; Other x,y; Name>Other label    places from 0,0 to 10,5 */
function graph(s) {
  const nodes = {}, edges = [];
  for (const t of s.split(';').map((x) => x.trim())) {
    const m = /^(.+?) ([\d.]+),([\d.]+)$/.exec(t);
    if (m) { const ls = wrap(m[1], 74); nodes[m[1]] = { x: +m[2] * 34, y: 165 - +m[3] * 32, w: Math.max(32, ...ls.map((l) => wide(l) + 14)), h: ls.length * 18 + 12, t: m[1] }; } else { const [a, r] = t.split('>'), b = Object.keys(nodes).filter((k) => r === k || r.startsWith(k + ' ')).sort((p, q) => q.length - p.length)[0]; edges.push([a, b, r.slice(b.length).trim()]); }
  }
  let out = '';
  for (const [p, q, l] of edges) {
    const a = nodes[p], b = nodes[q], two = edges.some((e) => e[0] === q && e[1] === p), off = two ? (a.x < b.x ? -13 : 13) : 0, [x1, y1] = edge(a, b), [x2, y2] = edge(b, a), len = Math.hypot(x2 - x1, y2 - y1);
    out += arrow(x1, y1 + off, x2, y2 + off) + (l ? text((x1 + x2) / 2 + (two ? 0 : (13 * (y2 - y1)) / len), (y1 + y2) / 2 + off + (two ? (off > 0 ? 18 : -7) : (-13 * (x2 - x1)) / len + 5), l, 'm') : '');
  }
  const ys = Object.values(nodes).flatMap((v) => [v.y - v.h / 2, v.y + v.h / 2]), top = Math.min(...ys) - (edges.some((e) => e[2]) ? 26 : 6), h = Math.max(...ys) + (edges.some((e) => e[2]) ? 22 : 6) - top;
  return `<svg viewBox="0 ${n1(top)} ${W} ${n1(h)}">` + out + Object.values(nodes).map((v) => box(v.x, v.y, v.w, v.t.replace(/·$/, ''), false, v.h)).join('') + '</svg>';
}
/* seq some words; 5>2 label    arcs from one word to another, counted from 0 */
function seq(s) {
  const [head, ...links] = s.split(';').map((t) => t.trim()), ws = head.split(' '), gap = 9, sum = ws.reduce((a, w) => a + wide(w) + gap, 0), full = Math.max(W, sum + 8); let x = (full - sum) / 2 + gap / 2;
  const mid = ws.map((w) => { const m = x + wide(w) / 2; x += wide(w) + gap; return m; });
  const arcs = links.map((t) => { const [, a, b, l] = /^(\d+)>(\d+) ?(.*)$/.exec(t); return { a: mid[a], b: mid[b], l, h: Math.min(60, 18 + Math.abs(mid[a] - mid[b]) * 0.3), i: +a, j: +b }; }), y = Math.max(...arcs.map((k) => k.h)) + 24;
  const hot = new Set(arcs.flatMap((k) => [k.i, k.j]));
  return svg(y + 28, arcs.map((k) => path(`M${n1(k.a)} ${n1(y)}Q${n1((k.a + k.b) / 2)} ${n1(y - k.h * 2)} ${n1(k.b)} ${n1(y)}m-5 -7l5 7l6 -5`, 's1') + (k.l ? text((k.a + k.b) / 2, y - k.h - 6, k.l, 'm') : '')).join('') + ws.map((w, i) => text(mid[i], y + 18, w, hot.has(i) ? 'hi' : '')).join(''), full);
}
/* plot 0 10 0 5; f x*x; 'name; …     a curve in its own scales
   plane 0 10 0 5; …                  the same with equal scales, for arrows and distances
   f curve  ' its name  @x point on it  #a,b area under it  :x upright line  =y level line  *x,y dot  +x,y marked dot  "x,y words
   >x,y arrow from 0,0  >x,y,x,y arrow  -x,y,x,y line  .x,y,x,y dashed line  %x,y,x,y,… shape  (x,y,rx,ry ring  &x,y,count,spread,colour cloud  xl yl axis names  ! no axes */
function chart(s, equal) {
  const [head, ...items] = s.split(';').map((t) => t.trim()), [x0, x1, y0, y1] = head.split(' ').map(Number);
  const names = items.filter((t) => t[0] === "'").map((t) => t.slice(1)), xl = items.find((t) => t.startsWith('xl '))?.slice(3), yl = items.find((t) => t.startsWith('yl '))?.slice(3), top = (names.length ? 26 : 6) + (yl ? 18 : 0), pad = 14;
  const k = equal ? Math.min((W - 2 * pad) / (x1 - x0), 210 / (y1 - y0)) : 0, pw = equal ? k * (x1 - x0) : W - 2 * pad, ph = equal ? k * (y1 - y0) : 168, left = (W - pw) / 2, X = (v) => left + ((v - x0) / (x1 - x0)) * pw, Y = (v) => top + ph - ((v - y0) / (y1 - y0)) * ph, H = top + ph + (xl ? 24 : 8), P = placer(W, H);
  const eps = (y1 - y0) * 1e-6, inside = (x, y) => x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - eps && y <= y1 + eps, trace = (pts) => { let d = '', pen = false; for (const [x, y] of pts) { const ok = Number.isFinite(y) && inside(x, y); if (ok) d += (pen ? 'L' : 'M') + n1(X(x)) + ' ' + n1(Y(y)); pen = ok; } return d; };
  let axes = '', under = '', lines = '', over = '', labels = [], f = null, c = 0, seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);
  const showAxes = !items.includes('!') && (!equal || xl || yl || items.some((t) => /^>[^,]+,[^,]+( |$)/.test(t) || /^[*+]/.test(t) && !items.some((u) => u[0] === '&')));
  if (showAxes) axes = path(`M${n1(X(x0))} ${n1(Y(ay))}H${n1(X(x1))}M${n1(X(ax))} ${n1(Y(y0))}V${n1(Y(y1))}`, 'ax');
  if (showAxes) { P.along(X(x0), Y(ay), X(x1), Y(ay)); P.along(X(ax), Y(y0), X(ax), Y(y1)); }
  const M = { sin: Math.sin, cos: Math.cos, exp: Math.exp, log: Math.log, sqrt: Math.sqrt, abs: Math.abs, tanh: Math.tanh, pi: Math.PI };
  for (const t of items) {
    const sign = t[0], cut = t.slice(1).trim(), sp = cut.indexOf(' '), nums = (sp < 0 ? cut : cut.slice(0, sp)).split(',').map(Number), label = sp < 0 ? '' : cut.slice(sp + 1);
    if (/^(xl|yl) |^'|^!$/.test(t)) continue;
    if (/^f /.test(t)) {
      const fn = new Function(...Object.keys(M), 'x', 'return ' + t.slice(2)); f = (x) => fn(...Object.values(M), x); c++;
      const pts = Array.from({ length: 241 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 240; return [x, f(x)]; });
      lines += path(trace(pts), 's' + (((c - 1) % 3) + 1)); pts.forEach(([x, y], i) => { if (i % 6 === 0 && inside(x, y)) P.keep(X(x), Y(y), 3); });
    } else if (nums.some(Number.isNaN)) throw new Error('cannot read "' + t + '"');
    else if (sign === '#') { const pts = Array.from({ length: 61 }, (_, i) => { const x = nums[0] + ((nums[1] - nums[0]) * i) / 60; return `${n1(X(x))} ${n1(Y(Math.min(y1, f(x))))}`; }); under += path(`M${n1(X(nums[0]))} ${n1(Y(ay))}L${pts.join('L')}L${n1(X(nums[1]))} ${n1(Y(ay))}z`, 'area'); }
    else if (sign === '@') { const x = X(nums[0]), y = Y(f(nums[0])); over += dot(x, y, 'dot'); P.keep(x, y, 6); if (label) labels.push([x, y, label, '']); }
    else if (sign === '*' || sign === '+') { const x = X(nums[0]), y = Y(nums[1]); over += dot(x, y, sign === '+' ? 'ring' : 'dot', sign === '+' ? 6.5 : 4.5); P.keep(x, y, 7); if (label) labels.push([x, y, label, sign === '+' ? 'hi' : '']); }
    else if (sign === ':') { const x = X(nums[0]); under += path(`M${n1(x)} ${n1(Y(y0))}V${n1(Y(y1))}`, 'dash'); if (label) labels.push([x, Y(y1) + 16, label, 'hi']); }
    else if (sign === '=') { const y = Y(nums[0]); under += path(`M${n1(X(x0))} ${n1(y)}H${n1(X(x1))}`, 'dash'); if (label) labels.push([X(x1) - wide(label) - 8, y, label, 'm']); }
    else if (sign === '"') labels.unshift([X(nums[0]), Y(nums[1]), label, 'hi', true]);
    else if ('>-.'.includes(sign)) {
      const [a, b, p, q] = nums.length === 2 ? [0, 0, ...nums] : nums; if (nums.length !== 2 && nums.length !== 4) throw new Error('four numbers needed in "' + t + '"');
      const l = [X(a), Y(b), X(p), Y(q)]; if (sign === '>') over += arrow(...l, 's1'); else under += path(`M${l.slice(0, 2).map(n1).join(' ')}L${l.slice(2).map(n1).join(' ')}`, sign === '-' ? 's2' : 'dash'); P.along(...l);
      if (label) labels.push(sign === '>' ? [l[2], l[3], label, ''] : [(l[0] + l[2]) / 2, (l[1] + l[3]) / 2, label, sign === '-' ? '' : 'm']);
    } else if (sign === '%') { const pts = []; for (let i = 0; i < nums.length; i += 2) pts.push([X(nums[i]), Y(nums[i + 1])]); under += path('M' + pts.map((p) => p.map(n1).join(' ')).join('L') + 'z', 'area'); pts.forEach((p, i) => P.along(...p, ...pts[(i + 1) % pts.length])); if (label) labels.unshift([pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length, label, '', true]); }
    else if (sign === '(') under += path(trace(Array.from({ length: 145 }, (_, i) => [nums[0] + nums[2] * Math.cos((i * Math.PI) / 72), nums[1] + nums[3] * Math.sin((i * Math.PI) / 72)])), 'ax');
    else if (sign === '&') { const [cx, cy, n, r, col] = nums; for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd() * 0.5, d = r * Math.sqrt((i + 0.4) / n), x = X(cx + d * Math.cos(a)), y = Y(cy + d * Math.sin(a)); over += dot(x, y, col ? 'k' + col : 'f0', 5); P.keep(x, y, 6); } }
    else throw new Error('unknown mark "' + t + '"');
  }
  const words = labels.map(([x, y, t, cls, exact]) => { if (exact) { const w = wide(t); P.keep(x, y, Math.min(16, w / 2)); return text(Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, x)), y + 5, t, cls); } return P.put(x, y, t, cls); }).join('');
  let nx = 14; const legend = names.map((t, i) => { const o = path(`M${n1(nx)} 11h16`, 's' + (i % 3 + 1)) + text(nx + 21, 16, t, '', 'start'); nx += 21 + wide(t) + 18; return o; }).join('');
  return svg(H, axes + under + lines + over + words + (legend && `<g class="lg">${legend}</g>`) + (yl ? text(left, top - 6, yl, 'm', 'start') : '') + (xl ? text(W - pad, H - 5, xl, 'm', 'end') : ''));
}
const KINDS = { flow, loop, grid, line, bars, split, venn, tree, net, graph, seq, plot: (s) => chart(s, false), plane: (s) => chart(s, true) };
export function draw(s) {
  const i = s.indexOf(' '), make = KINDS[s.slice(0, i)];
  if (!make) throw new Error('unknown kind "' + s.slice(0, i) + '"');
  return make(s.slice(i + 1));
}
