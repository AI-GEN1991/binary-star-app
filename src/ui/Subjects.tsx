import { useEffect, useRef } from 'react';
import { CATS, COURSES } from '../data/content';
import { smooth } from '../lib/util';

/** The subjects as a row of buttons, each with its colour. */
export function Subjects({ on, all, only, onPick }: { on: string; all?: boolean; only?: string[]; onPick: (id: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { const r = row.current, b = r?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (r && b) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: smooth() }); }, [on]);
  const list = CATS.filter((c) => (only ? only.includes(c.id) : COURSES.some((x) => x.cat === c.id)));
  return (
    <div className="chips" ref={row} role="group" aria-label="Subjects">
      {all && <button type="button" aria-pressed={!on} onClick={() => onPick('')}>All</button>}
      {list.map((c) => <button type="button" key={c.id} data-hue={c.id} aria-pressed={on === c.id} onClick={() => onPick(all && on === c.id ? '' : c.id)}><i aria-hidden="true" />{c.title}</button>)}
    </div>
  );
}
