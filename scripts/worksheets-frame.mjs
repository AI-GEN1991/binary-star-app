/* How tightly a drawing can be framed. A drawing is 340 wide on paper; in the app it fills whatever screen it is on.
   Returns two frames as [x, y, width, height]: the whole drawing with its words, and only its shapes for small pictures.
   The second is null when a drawing says little without its words, or is too flat to read when small: then worksheets-small.mjs draws its own, or the app shows the words as bars. */
const num = '-?\\d*\\.?\\d+';
const attr = (tag, name) => new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1];
const width = (t, size) => [...t.replace(/&\w+;/g, '&')].reduce((n, c) => n + (/[ilj.,:;'|! ]/.test(c) ? 0.33 : /[mwMW%—]/.test(c) ? 0.88 : /[A-Z×→+=−]/.test(c) ? 0.7 : c.codePointAt(0) > 0x1f000 ? 1.4 : 0.58), 0) * size;

export function frame(svg) {
  const all = [Infinity, Infinity, -Infinity, -Infinity], shapes = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = (box, x, y) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); };
  const key = svg.indexOf('<g class="lg">'), keyEnd = svg.indexOf('</g>', key);        // the key to the colours says nothing without its words
  let count = 0, inKey = false;
  const shape = (x, y) => { grow(all, x, y); if (!inKey) grow(shapes, x, y); };
  for (const { 0: tag, 1: name, index } of svg.matchAll(/<(rect|circle|path|text)\b[^>]*>/g)) {
    const n = (k) => +(attr(tag, k) || 0);
    inKey = key > -1 && index > key && index < keyEnd;
    if (name !== 'text' && !inKey) count++;
    if (name === 'rect') { shape(n('x'), n('y')); shape(n('x') + n('width'), n('y') + n('height')); }
    else if (name === 'circle') { shape(n('cx') - n('r'), n('cy') - n('r')); shape(n('cx') + n('r'), n('cy') + n('r')); }
    else if (name === 'path') {
      let x = 0, y = 0, from = [0, 0];
      for (const [, c, rest] of attr(tag, 'd').matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
        const v = (rest.match(new RegExp(num, 'g')) || []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase();
        if (C === 'Z') { [x, y] = from; continue; }
        const step = C === 'H' || C === 'V' ? 1 : C === 'Q' ? 4 : 2;
        if (!'MLHVQ'.includes(C)) throw new Error('unknown path command ' + c);
        for (let i = 0; i + step <= v.length; i += step) {
          const bx = rel ? x : 0, by = rel ? y : 0;
          if (C === 'H') x = bx + v[i]; else if (C === 'V') y = by + v[i];
          else { if (C === 'Q') shape(bx + v[i], by + v[i + 1]); x = bx + v[i + step - 2]; y = by + v[i + step - 1]; }
          if (C === 'M' && !i) from = [x, y];
          shape(x, y);
        }
      }
    }
  }
  let letters = 0;
  for (const [, tag, words] of svg.matchAll(/(<text\b[^>]*>)([^<]*)<\/text>/g)) {
    const size = +(attr(tag, 'font-size') || (/\bbig\b/.test(attr(tag, 'class') || '') ? 22 : 14)), w = width(words, size), x = +attr(tag, 'x'), y = +attr(tag, 'y'), a = attr(tag, 'text-anchor'), left = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x;
    grow(all, left, y - size * 0.8); grow(all, left + w, y + size * 0.25); letters += words.length;
  }
  const out = (b, pad) => [b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad].map((v) => +v.toFixed(1));
  const w = shapes[2] - shapes[0], h = shapes[3] - shapes[1], boxes = (svg.match(/class="b/g) || []).length;
  const plain = count < 3 || (boxes >= count / 2.5 && letters > 0);                   // only boxes around words
  return [out(all, 4), plain || !(w / h < 3.4) || !(h / w < 2.4) ? null : out(shapes, 3)];
}
