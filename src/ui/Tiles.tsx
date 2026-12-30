import { useEffect, useRef } from 'react';
import { go } from '../lib/router';
import { CATS } from '../data/content';
import { ReelGroup } from '../lib/learn';
import { smooth } from '../lib/util';
import { Sign } from '../lectures/signs';
import { artFor } from './art';
import { Cover } from './Cover';
import { Icon } from './icons';
import { Seen } from './Seen';

const pct = (n: number) => ({ '--pct': n + '%' }) as React.CSSProperties;
/** A group of Shorts as one tall picture. A tap plays it on the full screen. */
export function ShortTile({ sub, hue }: { sub: ReelGroup['subs'][number]; hue: string }) {
  const part = sub.been.length / sub.ids.length;
  return <a className="tall-t" data-hue={hue} href={'#/reels/' + sub.id} style={pct(100 * part)}><Cover art={artFor(sub.title)} hue={hue} /><i className="go-i" aria-hidden="true">{part === 1 ? Icon.check : Icon.play}</i><b>{sub.title}</b>{part === 1 ? <Seen mark /> : part > 0 && <i className="bar" role="img" aria-label="Started" />}</a>;
}
/** My course or everything. The chosen course is what opens; the rest is one tap away, never locked. */
export function Scope({ page, all }: { page: '/reels' | '/lectures'; all: boolean }) {
  return <nav className="seg scope" aria-label="Show">{([['My course', page, !all], ['All', page + '?all=1', all]] as const).map(([name, to, on]) => <a key={to} href={'#' + to} aria-current={on ? 'true' : undefined} onClick={(e) => { e.preventDefault(); go(to, true); }}>{name}</a>)}</nav>;
}

/** The map of subjects: a row of signs, each ring filling up with what is done. */
export function Subjects({ only, on, done, onPick, label }: { only?: string[]; on: string[]; done: (id: string) => number; onPick: (id: string) => void; label: string }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (n && b) n.scrollTo({ left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: smooth() });
  }, [on.join()]);   // eslint-disable-line
  return (
    <nav className="cats" ref={nav} aria-label={label}>
      {CATS.filter((c) => !only || only.includes(c.id)).map((c) => (
        <button type="button" key={c.id} data-hue={c.id} aria-pressed={on.includes(c.id)} style={pct(done(c.id))} onClick={() => onPick(c.id)}><i aria-hidden="true"><Sign id={c.id} /></i><span>{c.title}</span></button>
      ))}
    </nav>
  );
}
