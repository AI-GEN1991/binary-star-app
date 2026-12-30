import { useEffect, useState } from 'react';
import { Course, lecture, readOf, sessionOf, versions } from '../data/content';
import { practice } from '../lib/access';
import { opened, visit } from '../lib/actions';
import { isDone, videoStatus } from '../lib/learn';
import { go } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Clip } from '../ui/Clip';
import { Ember } from '../ui/Ember';
import { useFeed } from '../ui/feed';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Seen } from '../ui/Seen';
import { Subscribe } from '../ui/Social';
import { AfterQuiz, Quiz } from './Quiz';
import { Worksheet } from './Worksheet';

export const watchPath = (course: Course, vid: string) => `/course/${course.id}/${vid}`;
export const partOf = (course: Course, vid: string) => course.parts.find((p) => p.ids.includes(vid));
/** The session after this one, across the parts of the course. */
export const nextIn = (course: Course, vid: string): string | undefined => { const all = course.parts.flatMap((p) => p.ids); return all[all.indexOf(vid) + 1]; };
/** What the end of a session's quiz offers. */
export function afterQuiz(course: Course, vid: string, sheet: (() => void) | null, watch: () => void, onward?: () => void): AfterQuiz {
  const part = partOf(course, vid)!, nx = nextIn(course, vid);
  return { watch, next: nx ? onward || (() => go(watchPath(course, nx))) : null, sheet, short: (v) => go('/reels/one-' + v, !!onward), partDone: part.ids[part.ids.length - 1] === vid ? part.title : '' };
}

/** A course on the full screen, the same way as Shorts: swipe or tap the arrow from one session to the next.
    A session plays its Short, then its lecture, and ends on a card with its quiz and worksheet. The address follows along. */
export function Watch({ course, vid: want, onClose }: { course: Course; vid: string; onClose: () => void }) {
  const db = useDB(), app = useApp(), l = learnOf(db), me = meOf(db), vid = sessionOf(want), stops = course.parts.flatMap((p) => p.ids), cards = stops.flatMap((v) => [{ v, end: false }, { v, end: true }]);
  const [pick, setPick] = useState<Record<string, number>>({}), [open, setOpen] = useState<'' | 'quiz' | 'sheet'>(''), { box, at, to } = useFeed(cards.length, 2 * stops.indexOf(vid), !!open, onClose);
  const now = cards[at].v, vs = versions(now), shown = pick[now] || 0, choose = (v: string, k: number) => setPick((p) => ({ ...p, [v]: k }));
  useEffect(() => { opened(course.id); }, [course]);
  useEffect(() => { if (now !== vid) go(watchPath(course, now), true); }, [now]);   // eslint-disable-line
  useEffect(() => { if (now !== vid) to(2 * stops.indexOf(vid), 'instant'); }, [vid]);   // eslint-disable-line -- the address was changed by hand
  const lockOf = (v: string) => practice(db, v) !== 'open', first = at - (at % 2), next = () => to(first + 2), jump = () => to(first + 2, 'instant');      // jump: a closing pop-up would stop a slide
  const ask = (what: 'quiz' | 'sheet') => () => { const a = practice(db, now); if (a === 'plan') app.askPlan(); else if (a === 'join') app.askJoin(() => setOpen(what)); else setOpen(what); };
  return (
    <Modal className="watch" label={lecture(now).title} onClose={onClose} backdrop={false}>
      <div className="w-top">
        <button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button>
        {vs.length > 1 ? <div className="seg" role="group" aria-label="Versions">{vs.map((x, k) => <button type="button" key={x.id} aria-pressed={k === shown} onClick={() => { choose(now, k); if (at % 2) to(at - 1); }}>{x.label === 'Music only' ? 'Music' : x.label}{videoStatus(l, x.id) === 'Watched' && <Seen mark />}</button>)}</div> : <strong>{at % 2 || vs[0].label === 'Short' ? lecture(now).title : ''}</strong>}
        <button type="button" className="ico-b" aria-label="All sessions" title="All sessions" onClick={() => go('/course/' + course.id, true)}>{Icon.map}</button>
        <span className="yt-links"><Subscribe /></span>
      </div>
      <div className="reels-feed" ref={box} tabIndex={-1}>
        {cards.map(({ v, end }, i) => {
          const near = Math.abs(i - at) < 3, last = i >= cards.length - 2, lock = near && lockOf(v), done = !!me?.done[v];
          if (!near) return <section className="reel" key={i} data-i={i} />;                                    // far away: only its place
          if (!end) {
            const all = versions(v), k = pick[v] || 0;
            return (
              <section className="reel" key={i} data-i={i} aria-label={lecture(v).title}>
                <Clip v={all[k]} tall={all[k].label === 'Short'} live={at === i} quiz={{ act: ask('quiz'), lock }} sheet={{ act: ask('sheet'), lock, done }} next={{ act: next, name: last ? 'Finish' : undefined }}
                  onEnd={() => { if (all[k].label === 'Short' && all[k + 1]?.label === 'Lecture') choose(v, k + 1); else { visit(v); to(i + 1); } }} />
              </section>
            );
          }
          const been = isDone(l, v), why = readOf(v)?.why;
          return (
            <section className="reel reel-q" key={i} data-i={i} aria-label="Quiz and worksheet"><div className="fin">
              <Ember size="xl" mood={been ? 'fire' : 'happy'} tick={at === i ? 1 : 0} /><h2>{been ? 'Well done!' : 'Your turn'}</h2>{why && <p>{why}</p>}
              <div className="fin-b">
                {lock ? <button type="button" className="btn btn-solid" onClick={ask('quiz')}>{Icon.lock}{practice(db, v) === 'plan' ? 'See Full practice' : 'Unlock for free'}</button>
                  : <><button type="button" className="btn btn-solid" onClick={ask('quiz')}>{Icon.quiz}Quiz</button><button type="button" className="btn" onClick={ask('sheet')}>{done ? Icon.check : Icon.sheet}Worksheet</button></>}
                <button type="button" className="btn" onClick={next}>{last ? 'Finish' : <>Next{Icon.down}</>}</button>
              </div>
              <button type="button" className="ico-b" aria-label="Watch again" title="Watch again" onClick={() => to(i - 1)}>{Icon.again}</button>
            </div></section>
          );
        })}
      </div>
      {open === 'quiz' && <Quiz spec={{ kind: 'lecture', vid: now, part: partOf(course, now)!, course }} after={afterQuiz(course, now, me?.done[now] ? null : () => setOpen('sheet'), () => to(first, 'instant'), jump)} onClose={() => setOpen('')} />}
      {open === 'sheet' && <Worksheet vid={now} next={nextIn(course, now) ? jump : null} onClose={() => setOpen('')} />}
    </Modal>
  );
}
