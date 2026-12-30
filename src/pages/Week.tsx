import type { User } from '../lib/store';
import { monday } from '../lib/util';
/** A dot lights up on each day of this week with a finished worksheet. */
export function Week({ me }: { me: User }) {
  const days = new Set(Object.values(me.done).map((t) => new Date(t).toDateString())), today = new Date().toDateString(), start = monday();
  const week = [...'MTWTFSS'].map((name, i) => { const d = new Date(start); d.setDate(d.getDate() + i); const k = d.toDateString(); return { name, hit: days.has(k), now: k === today }; });
  const n = week.filter((d) => d.hit).length;
  const line = days.has(today) ? (n > 1 ? n + ' learning days this week. Lovely!' : 'You learned something today!') : n ? n + (n === 1 ? ' learning day' : ' learning days') + ' this week. Ten minutes adds another.' : 'Ten minutes today lights your first dot.';
  return <div className="week"><ol aria-hidden="true">{week.map((d, i) => <li key={i} className={(d.hit ? 'hit' : '') + (d.now ? ' now' : '')}><i>{d.hit ? '✓' : ''}</i><span>{d.name}</span></li>)}</ol><p>{line}</p></div>;
}
