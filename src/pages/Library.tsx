import { useEffect, useRef, useState } from 'react';
import { CATS, nameOf } from '../data/content';
import { isDone, progressMap } from '../lib/learn';
import { watchPath } from '../lib/path';
import { go, keep } from '../lib/router';
import { find, readView, viewPath, View, words } from '../lib/search';
import { learnOf, useDB } from '../lib/store';
import { CourseTile } from '../ui/CourseTile';
import { Diagram, Screen } from '../ui/Diagram';
import { Ember } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Subjects } from '../ui/Subjects';

/** The words of a search, marked where they were found. */
function Lit({ text, ws }: { text: string; ws: string[] }) {
  if (!ws.length) return text;
  const re = new RegExp('(' + ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
  return text.split(re).map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x));
}

/** Everything: every course by subject, and a search that also finds single sessions. */
export function Library({ query }: { query: URLSearchParams }) {
  const l = learnOf(useDB()), map = progressMap(l), v = readView(query), ws = words(v.q), { courses, sessions, more } = find(v), box = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(v.q);
  useEffect(() => { if (text.trim() !== v.q.trim()) setText(v.q); }, [v.q]);                          // eslint-disable-line -- the address changed: Back, or a link
  useEffect(() => { keep('library', viewPath(v)); });
  const set = (ch: Partial<View>) => go(viewPath({ ...v, ...ch }), true), none = !courses.length && !sessions.length;
  const tiles = (list: typeof courses) => <div className="tiles">{list.map((c) => <CourseTile key={c.id} c={c} p={map[c.id]} lit={l.goals.includes(c.id)} name={<Lit text={c.title} ws={ws} />} />)}</div>;

  return (
    <main id="main" tabIndex={-1} className="lib">
      <header className="lib-h">
        <h1>Library</h1>
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); box.current?.blur(); }}>{Icon.search}
          <input ref={box} type="search" aria-label="Search courses and sessions" placeholder="Search an idea" autoComplete="off" enterKeyHint="search" maxLength={80} value={text} onChange={(e) => { setText(e.target.value); set({ q: e.target.value }); }} />
        </form>
        <Subjects on={v.subject} all onPick={(subject) => set({ subject })} />
      </header>
      <p className="sr" role="status">{ws.length ? (none ? 'Nothing found' : `${courses.length + sessions.length + more} found`) : ''}</p>
      {!ws.length ? CATS.map((s) => { const cs = courses.filter((c) => c.cat === s.id); return cs.length > 0 && <section key={s.id} aria-labelledby={'s-' + s.id}><h2 id={'s-' + s.id}>{s.title}</h2>{tiles(cs)}</section>; }) : <>
        {sessions.length > 0 && <section aria-label="Sessions"><ul className="hits">{sessions.map(({ course, vid }) => (
          <li key={vid} data-hue={course.cat}><a href={'#' + watchPath(course, vid)}><Screen className="thumb"><Diagram vid={vid} course={course.id} small /></Screen><span><b><Lit text={nameOf(vid)} ws={ws} /></b><small>{course.title}</small></span>{isDone(l, vid) ? <i className="tick on">{Icon.check}<span className="sr">finished</span></i> : Icon.play}</a></li>
        ))}</ul>{more > 0 && <p className="note">Type another word to narrow it down.</p>}</section>}
        {courses.length > 0 && <section aria-labelledby="s-c"><h2 id="s-c">Courses</h2>{tiles(courses)}</section>}
      </>}
      {none && <div className="none"><Ember size="lg" mood="sad" /><p>Nothing found{v.subject ? ' here' : ''}.</p>{v.subject && ws.length ? <button type="button" className="btn" onClick={() => set({ subject: '' })}>Look in every subject</button> : <button type="button" className="btn" onClick={() => set({ q: '', subject: '' })}>Show all</button>}</div>}
    </main>
  );
}
