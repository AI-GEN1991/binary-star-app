import { ReactNode, useEffect, useRef, useState } from 'react';
import { Course, Part, lecture, nameOf, readOf } from '../data/content';
import { FREE_SESSIONS, hasPlan, partPractice, practice } from '../lib/access';
import { focus, opened } from '../lib/actions';
import { chosen, due, isDone, pace, progress, progressMap } from '../lib/learn';
import { coursePath, stopsOf, watchPath } from '../lib/path';
import { QuizSpec } from '../lib/quiz';
import { go, kept } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { mins } from '../lib/util';
import { afterSession } from '../player/Player';
import { Quiz } from '../practice/Quiz';
import { Worksheet } from '../practice/Worksheet';
import { useApp } from '../ui/app-context';
import { Diagram, Screen } from '../ui/Diagram';
import { Ember } from '../ui/Ember';
import { Glyph } from '../ui/Glyph';
import { Icon } from '../ui/icons';
import { Sheet } from '../ui/Modal';
import { Dial, partsText, Ring, threeOf } from '../ui/Ring';
import { ShareCard } from '../ui/Share';

/** One course: its next session on a lit screen with one button, then the path that follows. Home is the chosen course; from the library any course opens the same way. */
export function CoursePage({ course, home, hold }: { course: Course; home?: boolean; hold?: (id: string) => void }) {
  const db = useDB(), app = useApp(), me = meOf(db), l = learnOf(db), p = progress(course, l), next = p.next, mine = l.goals.includes(course.id), again = home ? due(l) : [];
  const [quiz, setQuiz] = useState<QuizSpec | null>(null), [page, setPage] = useState(''), [list, setList] = useState(false);
  const busy = !!quiz || !!page, play = useRef<HTMLAnchorElement>(null);
  useEffect(() => { opened(course.id); }, [course]);
  useEffect(() => { if (busy) { hold?.(course.id); return; } const t = setTimeout(() => hold?.(''), 200); return () => clearTimeout(t); }, [busy]);      // eslint-disable-line -- a quiz may be followed by its worksheet
  useEffect(() => () => hold?.(''), []);                                                              // eslint-disable-line
  const many = chosen(l).length > 1, name = next && nameOf(next.vid), sure = next && pace(l, course.id) === 'fast' && practice(db, next.vid) === 'open';

  return (
    <main id="main" tabIndex={-1} className="course" data-hue={course.cat}>
      <header className="course-h">
        {home ? <>
          <span className="course-l">{Icon.brand}</span>
          <button type="button" className="switch" aria-haspopup="dialog" aria-label={course.title + (many ? ', switch course' : ', my courses')} onClick={() => setList(true)}><span>{course.title}</span>{Icon.down}</button>
          <h2 className="course-t">{course.title}</h2>
        </> : <><a className="ico-b" aria-label="Back to the library" href={'#' + kept('library', '/lectures')}>{Icon.back}</a><h2 className="course-t show">{course.title}</h2></>}
      </header>

      {next ? (
        <section className="hero" key={next.vid} aria-labelledby="next-name">
          <a className="lamp" href={'#' + watchPath(course, next.vid)} tabIndex={-1} aria-hidden="true"><Screen lit><Diagram vid={next.vid} course={course.id} /></Screen></a>
          <div className="hero-t"><div><h1 id="next-name" className={name!.length < 15 ? 'big' : name!.length > 24 ? 'long' : ''}>{name}</h1><Ring on={threeOf(l, me, next.vid)} className="ring-l" /></div><p>{readOf(next.vid)?.idea}</p></div>
          <div className="hero-b">
            <a ref={play} className="btn btn-solid" href={'#' + watchPath(course, next.vid)} aria-label={`Play ${name}, ${mins(lecture(next.vid).time)}`}>{Icon.play}Play<small>{mins(lecture(next.vid).time)}</small></a>
            {!mine && <button type="button" className="btn" onClick={() => { focus(course.id); app.say('Added to your courses.', 'happy'); play.current?.focus({ preventScroll: true }); }}>{Icon.plus}Add to my courses</button>}
          </div>
          {sure && <button type="button" className="txt" onClick={() => setQuiz({ kind: 'lecture', vid: next.vid, part: next.part, course, skip: true })}>Know this? Try the quiz</button>}
        </section>
      ) : (
        <section className="hero hero-done" aria-labelledby="next-name">
          <Ember size="xl" mood="fire" /><div className="hero-t"><h1 id="next-name" className="big">Well done!</h1><p>You finished {course.title}.</p></div>
          <div className="hero-b"><a className="btn btn-solid" href={mine && chosen(l).some((c) => progressMap(l)[c.id].next) ? '#/' : '#/choose'}>What comes next</a></div>
        </section>
      )}

      <div className="course-p">
        {again.length > 0 && <button type="button" className="recall" onClick={() => setQuiz({ kind: 'review', ids: again })}><span className="recall-i">{Icon.again}</span>Quick recall{Icon.next}</button>}
        <Path course={course} at={next?.vid} onRecap={(part) => {
          const from = hasPlan(db) ? undefined : part.ids.filter((v) => FREE_SESSIONS.has(v)), spec: QuizSpec = { kind: 'part', part, from };
          if (from && !from.length) app.askPlan(); else if (partPractice(db) === 'join') app.askJoin(() => setQuiz(spec)); else setQuiz(spec);
        }} />
        {home && me && <ShareCard me={me} />}
      </div>

      {list && <MyCourses at={course} onClose={() => setList(false)} />}
      {quiz && <Quiz spec={quiz} onClose={() => setQuiz(null)} after={quiz.kind === 'lecture' ? afterSession(course, quiz.vid, me?.done[quiz.vid] ? null : () => setPage(quiz.vid), () => go(watchPath(course, quiz.vid))) : undefined} />}
      {page && <Worksheet vid={page} onClose={() => setPage('')} />}
    </main>
  );
}

/** A row that opens. Its content is only made once it is needed: a long course has hundreds of drawings. */
function Fold({ title, start = false, mark, children }: { title: string; start?: boolean; mark?: ReactNode; children: () => ReactNode }) {
  const [used, setUsed] = useState(start);
  return <details className="fold" open={start} onToggle={(e) => { if (e.currentTarget.open) setUsed(true); }}><summary><span>{title}</span>{mark}{Icon.down}</summary>{used && children()}</details>;
}
/** Every stop of the course. What is behind you folds into one row; the part you are in is open; the rest waits, closed. */
function Path({ course, at, onRecap }: { course: Course; at?: string; onRecap: (part: Part) => void }) {
  const db = useDB(), l = learnOf(db), me = meOf(db), locked = partPractice(db) === 'join', stops = stopsOf(course), from = at ? stops.indexOf(at) : stops.length, several = course.parts.length > 1;
  const wide = matchMedia('(min-width: 980px)').matches;
  let n = 0;
  const parts = course.parts.map((part) => { const start = n; n += part.ids.length; return { part, start, end: n }; });

  const stop = (v: string, i: number, start: number) => {
    const t = threeOf(l, me, v), done = isDone(l, v), now = v === at, said = partsText(t, v);
    return (
      <li key={v} className={(done ? 'past' : '') + (now ? ' now' : '')}>
        <a className="stop" href={'#' + watchPath(course, v)} aria-current={now ? 'step' : undefined}>
          <Ring on={t}>{done ? Icon.check : <b>{i - start + 1}</b>}</Ring>
          <span className="stop-n">{nameOf(v)}{(done || said) && <span className="sr">{done ? ', finished' : ''}{said && ': ' + said + ' done'}</span>}</span>
          <Screen lit={now} className="thumb"><Diagram vid={v} course={course.id} small /></Screen>
        </a>
      </li>
    );
  };
  const recap = (part: Part) => <button type="button" className="recap" onClick={() => onRecap(part)}><span className="recall-i">{locked ? Icon.lock : l.best[part.id] ? Icon.check : Icon.quiz}</span>Recap quiz{several && <span className="sr">: {part.title}</span>}{locked && <span className="sr">, locked</span>}</button>;
  const rows = ({ part, start, end }: (typeof parts)[number], a = start, b = end) => <ol className="thread">{part.ids.slice(a - start, b - start).map((v, i) => stop(v, a + i, start))}</ol>;

  const behind = parts.filter((x) => x.start < from), here = parts.find((x) => from >= x.start && from < x.end), ahead = parts.filter((x) => x.start > from);
  return (
    <section className="path" aria-label="All sessions">
      {from > 0 && <Fold title={at ? 'Earlier' : 'All sessions'} start={!at || (wide && from < 9)}>{() => behind.map((x) => <div key={x.part.id}>{several && !(behind.length === 1 && x === here) && <h3>{x.part.title}</h3>}{rows(x, x.start, Math.min(x.end, from))}{x.end <= from && recap(x.part)}</div>)}</Fold>}
      {here && <div className="here">{several && <h3>{here.part.title}</h3>}{rows(here, from)}{recap(here.part)}</div>}
      {ahead.map((x) => <Fold key={x.part.id} title={x.part.title} mark={x.part.ids.some((v) => isDone(l, v)) && <Dial part={x.part.ids.filter((v) => isDone(l, v)).length / x.part.ids.length} />}>{() => <>{rows(x)}{recap(x.part)}</>}</Fold>)}
    </section>
  );
}

/** The chosen courses: a tap puts one on screen. */
function MyCourses({ at, onClose }: { at: Course; onClose: () => void }) {
  const l = learnOf(useDB()), map = progressMap(l);
  return (
    <Sheet label="My courses" title="My courses" onClose={onClose}>
      <ul className="picks">{chosen(l).map((c) => (
        <li key={c.id}><button type="button" data-hue={c.cat} aria-current={c === at ? 'true' : undefined} onClick={() => { onClose(); if (c !== at) { if (map[c.id].next) focus(c.id); else go(coursePath(c)); } }}>
          <Screen lit={c === at} className="thumb"><Glyph course={c.id} /></Screen><span>{c.title}</span>{c === at ? Icon.check : <Dial part={map[c.id].done / map[c.id].all} />}</button></li>
      ))}</ul>
      <a className="btn" href="#/choose" onClick={onClose}>{Icon.plus}Add or remove courses</a>
    </Sheet>
  );
}
