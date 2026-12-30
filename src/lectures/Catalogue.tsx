import { useEffect, useRef, useState } from 'react';
import { CATS, COURSES, Course, courseById, lecture } from '../data/content';
import { Map_, progressMap, resume } from '../lib/learn';
import { go, keep } from '../lib/router';
import { learnOf, useDB } from '../lib/store';
import { smooth } from '../lib/util';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Ember } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Seen } from '../ui/Seen';
import { Scope, Subjects } from '../ui/Tiles';

/* The address keeps the search and filters, so Back, reload and sharing work: /lectures?q=pca&subject=maths */
type View = { q: string; subject: string[]; length: string[]; mine: boolean; reels: boolean; sort: string };
const list = (v: string | null, ok: (x: string) => boolean) => (v || '').split(',').filter(ok);
export const readView = (p: URLSearchParams): View => ({
  q: (p.get('q') || '').slice(0, 80), subject: list(p.get('subject'), (x) => CATS.some((c) => c.id === x)), length: list(p.get('length'), (x) => x === 'short' || x === 'long'),
  mine: p.get('mine') === '1', reels: p.get('reels') === '1', sort: ['az', 'short', 'long'].includes(p.get('sort') || '') ? p.get('sort')! : ''
});
export function viewPath(v: View) {
  const p = new URLSearchParams();
  if (v.q.trim()) p.set('q', v.q);
  for (const k of ['subject', 'length'] as const) if (v[k].length) p.set(k, v[k].join(','));
  for (const k of ['mine', 'reels'] as const) if (v[k]) p.set(k, '1');
  if (v.sort) p.set('sort', v.sort);
  const t = p.toString().replace(/%2C/g, ',');
  return '/lectures' + (t ? '?' + t : '');
}
const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);
const has = (text: string, ws: string[]) => ws.every((w) => text.toLowerCase().includes(w));
/** 0 title, 1 description or subject, 2 only a lecture inside, -1 no match */
export function look(c: Course, ws: string[]) {
  if (!ws.length) return { rank: 0, lecs: [] as string[] };
  const lecs = c.ids.filter((v) => has(lecture(v).title, ws));
  return { rank: has(c.title, ws) ? 0 : has(c.text, ws) ? 1 : lecs.length ? 2 : -1, lecs };
}
export function fits(c: Course, v: View, map: Map_, skip = '') {
  return look(c, words(v.q)).rank > -1 && (skip === 'subject' || !v.subject.length || v.subject.includes(c.cat)) && (skip === 'length' || !v.length.length || v.length.includes(c.length)) &&
    (skip === 'mine' || !v.mine || map[c.id].done > 0) && (skip === 'reels' || !v.reels || c.reels.length > 0);
}
const SORT: Record<string, (a: Course, b: Course) => number> = { az: (a, b) => a.title.localeCompare(b.title), short: (a, b) => a.seconds - b.seconds, long: (a, b) => b.seconds - a.seconds };

function Lit({ text, ws }: { text: string; ws: string[] }) {
  if (!ws.length) return text;
  const re = new RegExp('(' + ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
  return text.split(re).map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x));
}
/** A course as one tall picture, like a group of Shorts. A tap plays its next session; a finished course opens its map. */
export function CourseTile({ c, ws = [], map }: { c: Course; ws?: string[]; map: Map_ }) {
  const p = map[c.id], all = p.done === p.all;
  return <a className="tall-t" data-hue={c.cat} href={'#/course/' + c.id + (p.next ? '/' + p.next.vid : '')} style={{ '--pct': (100 * p.done) / p.all + '%' } as React.CSSProperties}><Cover art={artOf(c.id)} hue={c.cat} /><i className="go-i" aria-hidden="true">{all ? Icon.check : Icon.play}</i><b><Lit text={c.title} ws={ws} /></b>{all ? <Seen mark /> : p.done > 0 && <i className="bar" role="img" aria-label="Started" />}</a>;
}

/** Every course. With a chosen course the address says ?all=1, because plain /lectures shows that course. */
const ALL = '/lectures?all=1';
/** Every course, laid out like Shorts: the subjects, one big button, then a row for each subject. A search or a filter shows its results instead. */
export function Catalogue({ query }: { query: URLSearchParams }) {
  const db = useDB(), l = learnOf(db), map = progressMap(l), v = readView(query), ws = words(v.q);
  const [text, setText] = useState(v.q), [sheet, setSheet] = useState(false), results = useRef<HTMLElement>(null), [on, setOn] = useState<string>(CATS.find((c) => COURSES.some((x) => x.cat === c.id))!.id);
  useEffect(() => { if (text.trim() !== v.q.trim()) setText(v.q); /* the address changed: Back, or a cleared chip */ }, [v.q]);   // eslint-disable-line
  const set = (ch: Partial<View>) => { const p = viewPath({ ...v, ...ch }), to = p === '/lectures' ? ALL : p; keep('lec-list', to); go(to, true); };
  const chips: [string, () => void][] = [
    ...v.subject.map((x) => [CATS.find((c) => c.id === x)!.title, () => set({ subject: v.subject.filter((y) => y !== x) })] as [string, () => void]),
    ...v.length.map((x) => [x === 'short' ? 'Up to 3 minutes' : 'Longer', () => set({ length: v.length.filter((y) => y !== x) })] as [string, () => void]),
    ...(v.mine ? [['My courses', () => set({ mine: false })] as [string, () => void]] : []), ...(v.reels ? [['With Shorts', () => set({ reels: false })] as [string, () => void]] : [])
  ];
  const found = COURSES.filter((c) => fits(c, v, map)).sort(SORT[v.sort] || ((a, b) => look(a, ws).rank - look(b, ws).rank || a.order - b.order));
  // a search also finds the videos themselves: each one plays with a tap
  const seen = new Set<string>(), clips = ws.length ? found.flatMap((c) => look(c, ws).lecs.flatMap((id) => (seen.has(id) ? [] : (seen.add(id), [{ c, id }])))).slice(0, 12) : [], tiles = ws.length ? found.filter((c) => look(c, ws).rank < 2) : found;
  const flip = (k: 'length', x: string) => set({ [k]: v[k].includes(x) ? v[k].filter((y) => y !== x) : [...v[k], x] });
  const option = (name: string, on: boolean, can: boolean, act: () => void, sw = false) => (
    <label key={name} className={'ff-o' + (sw ? ' ff-t' : '') + (!on && !can ? ' none' : '')}><input type="checkbox" role={sw ? 'switch' : undefined} checked={on} onChange={act} />{!sw && <i aria-hidden="true" />}<span>{name}</span>{sw && <i aria-hidden="true" />}</label>
  );
  const filters = (
    <form className="ff" onSubmit={(e) => e.preventDefault()}>
      <div className="ff-g">{option('My courses', v.mine, COURSES.some((c) => fits(c, v, map, 'mine') && map[c.id].done), () => set({ mine: !v.mine }), true)}{option('With Shorts', v.reels, COURSES.some((c) => fits(c, v, map, 'reels') && c.reels.length), () => set({ reels: !v.reels }), true)}</div>
      <label className="sort"><span className="sr">Sort courses</span><select value={v.sort} onChange={(e) => set({ sort: e.target.value })}><option value="">Suggested order</option><option value="az">A to Z</option><option value="short">Shortest first</option><option value="long">Longest first</option></select></label>
      <fieldset className="ff-g"><legend>Length</legend>{([['short', 'Up to 3 minutes'], ['long', 'Longer']] as const).map(([k, t]) => option(t, v.length.includes(k), COURSES.some((x) => x.length === k && fits(x, v, map, 'length')), () => flip('length', k)))}</fieldset>
    </form>
  );
  const done = (id: string) => { const cs = COURSES.filter((c) => c.cat === id); return (100 * cs.reduce((a, c) => a + map[c.id].done, 0)) / cs.reduce((a, c) => a + map[c.id].all, 0); };

  const rows = !ws.length && !chips.length && !v.sort, mine = courseById(l.goal), go1 = (mine && map[mine.id].next ? mine : null) || resume(l, map) || COURSES.find((c) => map[c.id].next);
  return (
    <>
      <header className="find"><div className="wrap find-in">
        <h1 className="view-t">Lectures</h1>{mine && <Scope page="/lectures" all />}
        <div className="find-r">
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement)?.blur(); results.current?.scrollIntoView({ behavior: smooth() }); }}>{Icon.search}<input type="search" aria-label="Search courses and lectures" placeholder="Search" autoComplete="off" enterKeyHint="search" maxLength={80} value={text} onChange={(e) => { setText(e.target.value); set({ q: e.target.value }); }} /></form>
          <button type="button" className={'more' + (chips.length || v.sort ? ' on' : '')} aria-label="Filter and sort" aria-haspopup="dialog" onClick={() => setSheet(true)}>{Icon.filter}</button>
        </div>
      </div></header>
      <main id="main" tabIndex={-1} className="wrap">
        {rows && <Subjects label="Subjects" on={[on]} done={done} onPick={(id) => { setOn(id); document.getElementById('s-' + id)?.scrollIntoView({ behavior: smooth() }); }} />}
        {rows ? <div className="shorts">
          {go1 && <a className="mix" data-hue={go1.cat} href={`#/course/${go1.id}/${map[go1.id].next!.vid}`}><Cover art={artOf(go1.id)} hue={go1.cat} /><b>{map[go1.id].done ? 'Continue' : 'Start here'}</b><i className="go-i" aria-hidden="true">{Icon.play}</i></a>}
          {CATS.map((s) => { const cs = COURSES.filter((c) => c.cat === s.id); return cs.length > 0 && <section key={s.id} id={'s-' + s.id}><h2>{s.title}</h2><div className="row">{cs.map((c) => <CourseTile key={c.id} c={c} map={map} />)}</div></section>; })}
        </div> : <div className="cat-in">
          <section id="results" ref={results} aria-label="Courses">
            <p className="sr" role="status">{found.length + (found.length === 1 ? ' course' : ' courses')}</p>
            {chips.length > 0 && <div className="chips">{chips.map(([t, off]) => <button type="button" className="chip" key={t} aria-label={'Remove filter ' + t} onClick={off}>{t}<i aria-hidden="true" /></button>)}</div>}
            {tiles.length > 0 && <div className="cts">{tiles.map((c) => <CourseTile key={c.id} c={c} ws={ws} map={map} />)}</div>}
            {clips.length > 0 && <div className="clips">{clips.map(({ c, id }) => <a className="nx" key={id} href={`#/course/${c.id}/${id}`}><Cover art={artOf(c.id)} hue={c.cat} /><b><Lit text={lecture(id).title} ws={ws} /></b></a>)}</div>}
            {!found.length && <div className="none-found"><Ember mood="sad" /><p>Nothing found.</p><button type="button" className="btn" onClick={() => go(ALL, true)}>Show all</button></div>}
          </section>
        </div>}
      </main>
      {sheet && <Modal className="sheet" label="Filter courses" onClose={() => setSheet(false)}><div className="sheet-b"><h2>Filter</h2>{filters}<button type="button" className="btn btn-solid" onClick={() => setSheet(false)}>{found.length ? 'Show courses' : 'No courses match'}</button></div></Modal>}
    </>
  );
}
