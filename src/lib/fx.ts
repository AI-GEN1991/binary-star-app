/* Pixel celebrations: launch speed, gravity, air drag, spin. */
import { calm } from './util';

const SPRITE: Record<string, string[]> = { heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], spark: ['..X..', '..X..', 'XXWXX', '..X..', '..X..'], dot: ['XX', 'XX'], star: ['.X.', 'XWX', '.X.'] };
const SETS = {
  like: [['heart', '#e2917b'], ['heart', '#ff6b81'], ['spark', '#ffd23f'], ['star', '#ffffff'], ['dot', '#ff9f1c']],
  right: [['spark', '#8fcaa4'], ['star', '#ffd23f'], ['dot', '#8fcaa4'], ['spark', '#ecc277'], ['star', '#ffffff']]
};
export function burst(el: Element | null, kind: keyof typeof SETS, count = 14) {
  if (!el || calm()) return;
  const b = el.getBoundingClientRect(), layer = document.createElement('div');
  layer.className = 'pfx';
  (document.querySelector('dialog[open]') || document.body).appendChild(layer);        // stay above an open dialog
  const parts = Array.from({ length: count }, (_, i) => {
    const [name, color] = SETS[kind][i % 5], rows = SPRITE[name], bit = document.createElement('i');
    bit.innerHTML = `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * 3}" height="${rows.length * 3}" shape-rendering="crispEdges">` +
      rows.map((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${c === 'W' ? '#fff' : color}"/>`)).join('')).join('') + '</svg>';
    layer.appendChild(bit);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 3.4 + Math.random() * (count > 20 ? 6 : 3.4);
    return { bit, x: b.left + b.width / 2, y: b.top + b.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0, vr: (Math.random() - 0.5) * 7, life: 0, max: 70 + Math.random() * 40 };
  });
  let last = performance.now();
  requestAnimationFrame(function tick(now) {
    const dt = Math.min(2.5, Math.max(0, now - last) / 16.67);
    let alive = 0;
    last = now;
    for (const p of parts) {
      if (p.life > p.max) { p.bit.style.opacity = '0'; continue; }
      alive++; p.vy += 0.13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life += dt;
      p.bit.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%) rotate(${p.r.toFixed(0)}deg)`;
      p.bit.style.opacity = Math.min(1, 3 * (1 - p.life / p.max)).toFixed(2);
    }
    if (alive && layer.isConnected) requestAnimationFrame(tick); else layer.remove();
  });
}
