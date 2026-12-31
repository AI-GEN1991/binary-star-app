import { memo } from 'react';
import { sessionOf } from '../data/content';
import { useDrawings } from '../lib/sheets';
import { Glyph } from './Glyph';

/** Small pictures cannot hold words. A drawing that is mostly words shows them as bars, like text seen from far away. */
const bars = (svg: string) => svg.replace(/<text\b([^>]*)>([^<]*)<\/text>/g, (_, tag: string, words: string) => {
  const get = (k: string) => new RegExp(` ${k}="([^"]*)"`).exec(tag)?.[1], hi = /\bhi\b/.test(get('class') || ''), size = /\bbig\b/.test(get('class') || '') ? 22 : 14;
  const w = Math.max(size, words.replace(/&\w+;/g, '&').length * size * 0.54), x = +get('x')! - (get('text-anchor') === 'middle' ? w / 2 : get('text-anchor') === 'end' ? w : 0), h = size * 0.62;
  return `<rect class="${hi ? 'k1' : 'f0'}" x="${x.toFixed(1)}" y="${(+get('y')! - size * 0.35 - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}"/>`;
});
/** The drawing of a session, framed to fill the screen it is on. Small ones keep only the shapes. If the drawings did not load, the course's picture stands in. */
export const Diagram = memo(function Diagram({ vid, course, small }: { vid: string; course: string; small?: boolean }) {
  const session = sessionOf(vid), all = useDrawings(session);
  if (!all) return null;                                                             // an empty lit screen for a moment, never a wrong picture
  const d = all === 'failed' ? undefined : all[session];
  if (!d) return <Glyph course={course} />;
  if (small && d.m) return <span className="dgs mini" dangerouslySetInnerHTML={{ __html: d.m.replace('<svg', '<svg class="dg" aria-hidden="true"') }} />;
  const [x, y, w, h] = (small && d.s) || d.f, wide = small ? w : Math.max(w, 230), svg = (small && !d.s ? bars(d.p) : d.p).replace(/viewBox="[^"]*"/, `class="dg" viewBox="${x - (wide - w) / 2} ${y} ${wide} ${h}" aria-hidden="true"`);
  return <span className={'dgs' + (small ? ' mini' : '')} dangerouslySetInnerHTML={{ __html: svg }} />;
});
/** A picture on a screen. Lit: this is where you are. `label`: what it shows, where the page needs the picture. */
export function Screen({ lit, className = '', label, children }: { lit?: boolean; className?: string; label?: string; children: React.ReactNode }) {
  return <span role={label && 'img'} aria-label={label} className={'screen' + (lit ? ' lit' : '') + (className && ' ' + className)}>{children}</span>;
}
