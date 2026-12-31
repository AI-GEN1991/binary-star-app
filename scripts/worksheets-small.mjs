/* Small versions of the drawings that turn into specks or into boxes of tiny words in a 74 x 50 picture: the same idea, drawn for that size. `*` keeps the colour.
   The other kinds (charts, trees, loops) stay readable when small and use the drawing itself. */
const parts = (s) => s.split(';').map((t) => t.trim()), hot = (t) => /\*$/.test(t.trim());
const n1 = (v) => String(+v.toFixed(1)), bar = (x, y, w, h, on, r = 4) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" class="${on ? 'k1' : 'f0'}"/>`;
const num = (t) => { const u = t.replace(/\*$/, '').trim(); return +u.slice(u.lastIndexOf(' ') + 1); };
const svg = (h, body) => `<svg viewBox="0 0 100 ${n1(h)}">${body}</svg>`;

const SMALL = {
  flow(s) {                                                                          // boxes and arrows, in one or two rows
    const back = s.includes(' < '), it = s.split(back ? ' < ' : ' > '), marked = it.some(hot), on = it.map((t, i) => (marked ? hot(t) : i === (back ? 0 : it.length - 1)));
    const n = it.length, per = n > 3 ? Math.ceil(n / 2) : n, gap = 14, w = (100 - (per - 1) * gap) / per, h = n > 3 ? 24 : 36, row = h + 12;
    let out = '';
    it.forEach((_, i) => {
      const r = Math.floor(i / per), c = i % per, x = (r ? per - 1 - c : c) * (w + gap), y = 1 + r * row; out += bar(x, y, w, h, on[i], 6);
      if (i === n - 1) return;
      const turn = c === per - 1, a = turn ? [x + w / 2, y + h + 2, x + w / 2, y + row - 2] : r ? [x - 3, y + h / 2, x - gap + 3, y + h / 2] : [x + w + 3, y + h / 2, x + w + gap - 3, y + h / 2], [p, q, u, v] = back ? [a[2], a[3], a[0], a[1]] : a, d = Math.hypot(u - p, v - q), k = 4 / d, dx = (u - p) * k, dy = (v - q) * k;
      out += `<path class="ax" d="M${n1(p)} ${n1(q)}L${n1(u)} ${n1(v)}M${n1(u - dx - dy)} ${n1(v - dy + dx)}L${n1(u)} ${n1(v)}L${n1(u - dx + dy)} ${n1(v - dy - dx)}"/>`;
    });
    return svg(n > 3 ? row + h + 2 : h + 2, out);
  },
  line(s) {
    const [head, ...m] = parts(s), [lo, hi] = head.split(' ').map(Number), seen = [];
    return svg(52, '<path class="ax" d="M2 42H98M2 37V47M98 37V47"/>' + m.map((t) => { const x = 10 + (80 * (parseFloat(t) - lo)) / (hi - lo), up = seen.filter((q) => Math.abs(q - x) < 9).length; seen.push(x); return `<circle cx="${n1(x)}" cy="${42 - (up ? 0 : 0) - (hot(t) ? 14 : 0)}" r="${hot(t) ? 8 : 5.5}" class="${hot(t) ? 'k1' : 'f0'}"/>` + (hot(t) ? `<path class="ax" d="M${n1(x)} 36V42"/>` : ''); }).join(''));
  },
  bars(s) {
    const b = parts(s), v = b.map(num), lo = Math.min(0, ...v), hi = Math.max(0, ...v), k = 98 / (hi - lo || 1), h = Math.min(18, (62 - (b.length - 1) * 5) / b.length), zero = 1 - lo * k;
    return svg(b.length * (h + 5) - 5 + 4, `<path class="ax" d="M${n1(zero)} 0V${n1(b.length * (h + 5) - 1)}"/>` + b.map((t, i) => { const w = Math.max(3, Math.abs(v[i]) * k); return bar(v[i] < 0 ? zero - w : zero, 2 + i * (h + 5), w, h, hot(t)); }).join(''));
  },
  split(s) {
    const b = parts(s), v = b.map(num), sum = v.reduce((a, x) => a + x, 0), room = 100 - (b.length - 1) * 3; let x = 0;
    return svg(46, b.map((t, i) => { const w = Math.max(4, (room * v[i]) / sum), o = bar(Math.min(x, 100 - w), 0, w, 46, hot(t), 5); x += w + 3; return o; }).join(''));
  },
  grid(s) {                                                                          // the tables only, up to the one that matters
    let t = parts(s).filter((x) => /^[^^">×=+]/.test(x) && !/^s\d+ /.test(x));
    if (!t.length) return null;
    const read = (x) => { const m = /^(\d+)×(\d+)/.exec(x); return m ? { w: +m[2], h: +m[1], rows: Array.from({ length: Math.min(4, +m[1]) }, () => Array(Math.min(4, +m[2])).fill('')) } : { rows: x.split(' / ').map((r) => r.trim().split(/\s+/)) }; };
    t = t.map(read);
    const wide = (a) => a.reduce((n, p) => n + Math.max(...p.rows.map((r) => r.length)) * 14 + 8, -8), tall = (a) => Math.max(...a.map((p) => p.rows.length)) * 14;
    const marked = (p) => p.rows.some((r) => r.some(hot));
    while (t.length > 1 && wide(t) > 2.3 * tall(t)) { if (marked(t[0]) && !marked(t[t.length - 1])) t.pop(); else t.shift(); }
    let x = 5; const H = tall(t) + 4;
    const body = t.map((p) => { const c = Math.max(...p.rows.map((r) => r.length)), h = p.rows.length * 14, y0 = 2 + (H - 4 - h) / 2, o = p.rows.map((r, i) => r.map((v, j) => (v === '_' ? '' : bar(x + j * 14 + 1, y0 + i * 14 + 1, 12, 12, hot(v), 3))).join('')).join('') + `<path class="br" d="M${x} ${n1(y0 - 1)}h-4v${h + 2}h4M${x + c * 14} ${n1(y0 - 1)}h4v${h + 2}h-4"/>`; x += c * 14 + 12; return o; }).join('');
    return `<svg viewBox="0 0 ${x - 7} ${H}">${body}</svg>`;
  }
};
export const small = (s) => { const i = s.indexOf(' '); return SMALL[s.slice(0, i)]?.(s.slice(i + 1)) || null; };
