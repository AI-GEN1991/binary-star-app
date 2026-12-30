import { useEffect, useRef, useState } from 'react';
import { CATS, COURSES, Course, lecture } from '../data/content';
import { due, Map_, progressMap, todayStep, upNext } from '../lib/learn';
import { go, keep } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { smooth } from '../lib/util';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Ember } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Quiz } from './Quiz';
import { Sign } from './signs';

/* The address keeps the search and filters, so Back, reload and sharing work: /lectures/all?q=pca&subject=maths */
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
  return '/lectures/all' + (t ? '?' + t : '');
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
function Card({ c, ws, map }: { c: Course; ws: string[]; map: Map_ }) {
  const p = map[c.id], pct = { '--pct': (100 * p.done) / p.all + '%' } as React.CSSProperties;
  return (
    <li className="cc" data-hue={c.cat} style={pct}>
      <Cover art={artOf(c.id)} hue={c.cat} />
      <div className="cc-b"><h3><a href={'#/course/' + c.id}><Lit text={c.title} ws={ws} /></a></h3><p><Lit text={c.about} ws={ws} /></p>
        {ws.length > 0 && <div className="cc-in">{look(c, ws).lecs.slice(0, 2).map((v) => <a key={v} href={`#/course/${c.id}/${v}`}><Lit text={lecture(v).title} ws={ws} /></a>)}</div>}
        {p.done > 0 && <div className="cc-bar" role="img" aria-label={p.done === p.all ? 'All done' : 'Started'} />}</div>
    </li>
  );
}
export const LecturesNav = ({ at }: { at: 'you' | 'all' | 'reels' }) => (
  <nav className="seg lec-nav" aria-label="Lectures">{([['you', 'For you', '/lectures'], ['reels', 'Reels', '/reels'], ['all', 'Courses', '/lectures/all']] as const).map(([k, t, to]) => <a key={k} href={'#' + to} aria-current={at === k ? 'page' : undefined}>{t}</a>)}</nav>
);

export function Catalogue({ browse, query }: { browse: boolean; query: URLSearchParams }) {
  const db = useDB(), l = learnOf(db), map = progressMap(l), v = readView(query), ws = words(v.q);
  const [text, setText] = useState(v.q), [sheet, setSheet] = useState(false), [review, setReview] = useState<string[] | null>(null), cats = useRef<HTMLElement>(null), results = useRef<HTMLElement>(null);
  useEffect(() => { if (text.trim() !== v.q.trim()) setText(v.q); /* the address changed: Back, or a cleared chip */ }, [v.q]);   // eslint-disable-line
  const set = (ch: Partial<View>) => { const to = viewPath({ ...v, ...ch }); keep('lec-list', to); go(to, browse); };
  useEffect(() => {
    const nav = cats.current, on = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (nav && on) nav.scrollTo({ left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: smooth() });
  }, [v.subject.join()]);   // eslint-disable-line

  const chips: [string, () => void][] = [
    ...(v.q.trim() ? [[`“${v.q.trim()}”`, () => set({ q: '' })] as [string, () => void]] : []),
    ...v.subject.map((x) => [CATS.find((c) => c.id === x)!.title, () => set({ subject: v.subject.filter((y) => y !== x) })] as [string, () => void]),
    ...v.length.map((x) => [x === 'short' ? 'Up to 3 minutes' : 'Longer', () => set({ length: v.length.filter((y) => y !== x) })] as [string, () => void]),
    ...(v.mine ? [['My courses', () => set({ mine: false })] as [string, () => void]] : []), ...(v.reels ? [['With Reels', () => set({ reels: false })] as [string, () => void]] : [])
  ];
  const start = !browse && !l.met && !Object.keys(l.trail).length && !meOf(db)?.reacts.channel, step = browse || start ? null : todayStep(l, map);
  const found = !browse ? (start ? [] : upNext(l, map)) : COURSES.filter((c) => fits(c, v, map)).sort(SORT[v.sort] || ((a, b) => look(a, ws).rank - look(b, ws).rank || a.order - b.order));

  const flip = (k: 'subject' | 'length', x: string) => set({ [k]: v[k].includes(x) ? v[k].filter((y) => y !== x) : [...v[k], x] });
  const option = (name: string, note: string, on: boolean, can: boolean, act: () => void, sw = false) => (
    <label key={name} className={'ff-o' + (sw ? ' ff-t' : '') + (!on && !can ? ' none' : '')}><input type="checkbox" role={sw ? 'switch' : undefined} checked={on} onChange={act} />{!sw && <i aria-hidden="true" />}<span>{name}{note && <small>{note}</small>}</span>{sw && <i aria-hidden="true" />}</label>
  );
  const filters = (
    <form className="ff" onSubmit={(e) => e.preventDefault()}>
      <div className="ff-g">{option('My courses', 'Ones you have started', v.mine, COURSES.some((c) => fits(c, v, map, 'mine') && map[c.id].done), () => set({ mine: !v.mine }), true)}{option('With Reels', 'One-minute videos inside', v.reels, COURSES.some((c) => fits(c, v, map, 'reels') && c.reels.length), () => set({ reels: !v.reels }), true)}</div>
      <fieldset className="ff-g"><legend>Subject</legend>{CATS.map((c) => option(c.title, '', v.subject.includes(c.id), COURSES.some((x) => x.cat === c.id && fits(x, v, map, 'subject')), () => flip('subject', c.id)))}</fieldset>
      <fieldset className="ff-g"><legend>Lecture length</legend>{([['short', 'Up to 3 minutes'], ['long', 'Longer']] as const).map(([k, t]) => option(t, '', v.length.includes(k), COURSES.some((x) => x.length === k && fits(x, v, map, 'length')), () => flip('length', k)))}</fieldset>
    </form>
  );
  const catPct = (id: string) => { const cs = COURSES.filter((c) => c.cat === id); return (100 * cs.reduce((a, c) => a + map[c.id].done, 0)) / cs.reduce((a, c) => a + map[c.id].all, 0); };

  return (
    <>
      <header className="find"><div className="wrap find-in">
        <h1 className="view-t">Lectures</h1><LecturesNav at={browse ? 'all' : 'you'} />
        {browse && <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement)?.blur(); results.current?.scrollIntoView({ behavior: smooth() }); }}>{Icon.search}<input type="search" aria-label="Search courses and lectures" placeholder="Course or topic, e.g. PCA" autoComplete="off" enterKeyHint="search" maxLength={80} value={text} onChange={(e) => { setText(e.target.value); set({ q: e.target.value }); }} /></form>}
      </div></header>
      <main id="main" tabIndex={-1} className="wrap">
        <nav className="cats" ref={cats} aria-label="Subjects">
          {[{ id: '', title: 'All' }, ...CATS].map((c) => {
            const on = c.id ? browse && v.subject.includes(c.id) : browse && !v.subject.length;
            return <button type="button" key={c.id} data-hue={c.id} aria-pressed={on} style={c.id ? ({ '--pct': catPct(c.id) + '%' } as React.CSSProperties) : undefined} onClick={() => set({ subject: !c.id || (v.subject.length === 1 && v.subject[0] === c.id) ? [] : [c.id] })}><i aria-hidden="true"><Sign id={c.id || 'all'} /></i><span>{c.title}</span></button>;
          })}
        </nav>
        <div className="cat-in">
          <aside className="side" aria-label="Filters">{browse && filters}</aside>
          <section id="results" ref={results} aria-label="Courses">
            {start && <div className="welcome"><h2>New here? Pick one to begin.</h2><div className="picks">
              {[['first-steps', 'start-here', 'First steps in AI'], ['PLQ_GvwNATRaU', 'maths', 'The maths, gently'], ['PLSUJwK-JikuM', 'computer-vision', 'How computers see']].map(([id, hue, t]) => <a key={id} className="pick" href={'#/course/' + id}><Cover art={artOf(id)} hue={hue} /><b>{t}</b></a>)}
            </div></div>}
            {step && <div className="today"><div id="today-art">{step.course ? <Cover art={artOf(step.course.id)} hue={step.course.cat} /> : <Ember size="xl" mood="happy" />}</div><div className="today-b"><span>{step.kicker}</span><strong>{step.title}</strong><button type="button" className="btn btn-solid" onClick={() => (step.review ? setReview(due(l)) : go(step.to!))}>{step.button}</button></div></div>}
            {!start && (browse || found.length > 0) && <div className="resbar"><h2 role="status">{!browse ? 'Up next' : !chips.length ? 'All courses' : found.length + (found.length === 1 ? ' course' : ' courses')}</h2>
              {browse && <><label className="sort"><span className="sr">Sort courses</span><select value={v.sort} onChange={(e) => set({ sort: e.target.value })}><option value="">Suggested order</option><option value="az">A to Z</option><option value="short">Shortest first</option><option value="long">Longest first</option></select></label>
                <button type="button" className={'more' + (chips.length > (v.q.trim() ? 1 : 0) ? ' on' : '')} aria-haspopup="dialog" onClick={() => setSheet(true)}>{Icon.filter}Filter</button></>}</div>}
            {browse && chips.length > 0 && <div className="chips">{chips.map(([t, off]) => <button type="button" className="chip" key={t} aria-label={'Remove filter ' + t} onClick={off}>{t}<i aria-hidden="true" /></button>)}<button type="button" className="txt" onClick={() => go('/lectures/all', true)}>Clear all</button></div>}
            <ul className="ccs">{found.map((c) => <Card key={c.id} c={c} ws={browse ? ws : []} map={map} />)}</ul>
            {!browse && <a className="see" href="#/lectures/all">See all courses</a>}
            {browse && !found.length && <div className="none-found"><Ember mood="sad" /><p>No course matches that. Try a shorter word, or clear the filters.</p></div>}
          </section>
        </div>
      </main>
      {sheet && <Modal className="sheet" label="Filter courses" onClose={() => setSheet(false)}><div className="sheet-b"><h2>Filter courses</h2>{filters}<button type="button" className="btn btn-solid" onClick={() => setSheet(false)}>{!found.length ? 'No courses match' : `Show ${found.length} ${found.length === 1 ? 'course' : 'courses'}`}</button></div></Modal>}
      {review && <Quiz spec={{ kind: 'review', ids: review }} onClose={() => setReview(null)} />}
    </>
  );
}
