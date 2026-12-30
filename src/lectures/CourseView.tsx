import { useEffect, useRef, useState } from 'react';
import { Course, lecture, readOf } from '../data/content';
import { FREE_SESSIONS, hasPlan, joined, partPractice, practice } from '../lib/access';
import { focus, opened } from '../lib/actions';
import { chosen, isDone, pace, progress, sessionStatus } from '../lib/learn';
import { go, kept } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { useApp } from '../ui/app-context';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Ember } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Seen } from '../ui/Seen';
import { Mine, Scope } from '../ui/Tiles';
import { Quiz, QuizSpec } from './Quiz';
import { Trail } from './signs';
import { afterQuiz, watchPath } from './Watch';
import { Worksheet } from './Worksheet';

/** One course: its picture, one big button, and the map of its stops. Every stop plays on the full screen. */
export function CourseView({ course }: { course: Course }) {
  const db = useDB(), app = useApp(), l = learnOf(db), full = hasPlan(db), member = joined(db), p = progress(course, l), whole = p.done === p.all, mine = l.goals.includes(course.id), nv = p.next?.vid || '';
  const [all, setAll] = useState(false), [parts, setParts] = useState<string[]>([(p.next || { part: course.parts[0] }).part.id]), [quiz, setQuiz] = useState<QuizSpec | null>(null), [page, setPage] = useState(''), title = useRef<HTMLHeadingElement>(null);
  const brief = !all && !whole;                         // one stop behind and two ahead; "See all" opens the whole map
  useEffect(() => { opened(course.id); title.current?.focus({ preventScroll: true }); }, [course]);
  useEffect(() => { if (p.next) setParts((o) => [...new Set([...o, p.next!.part.id])]); }, [p.next?.part.id]);   // eslint-disable-line
  /** A quiz on a whole part opens, or the step that is still missing does. */
  function recap(s: QuizSpec & { kind: 'part' }) { if (s.from && !s.from.length) app.askPlan(); else if (partPractice(db) === 'join') app.askJoin(() => setQuiz(s)); else setQuiz(s); }

  return (
    <main id="main" tabIndex={-1} className="wrap">
      {mine && <Mine list={chosen(l)} at={course} onPick={(id) => { focus(id); go('/lectures', true); }} />}
      <section className="chead" aria-label="Course" data-hue={course.cat} style={{ '--pct': (100 * p.done) / p.all + '%' } as React.CSSProperties}>
        <Cover art={artOf(course.id)} hue={course.cat} />
        {mine ? <Scope page="/lectures" all={false} /> : <a className="back ico-b" aria-label="All lectures" href={'#' + kept('lec-list', '/lectures?all=1')}>{Icon.next}</a>}
        <div className="ch-b">
          <h1 ref={title} tabIndex={-1}>{course.title}</h1><div className="ch-bar" aria-hidden="true" />
          {p.next ? <>
            <a className="btn btn-solid ch-go" href={'#' + watchPath(course, nv)}>{Icon.play}{p.done ? 'Continue' : 'Start'}</a>
            <p className="ch-n"><b>{lecture(nv).title}</b>{readOf(nv)?.idea}</p>
            {pace(l, course.id) === 'fast' && practice(db, nv) === 'open' && <div className="ch-l"><button type="button" className="txt" onClick={() => setQuiz({ kind: 'lecture', vid: nv, part: p.next!.part, course, skip: true })}>Know this? Try the quiz</button></div>}
          </> : <p className="ch-done">Course finished. Well done!</p>}
          <div className="ch-l">{mine ? <a className="txt" href="#/choose">{whole ? 'Choose what comes next' : 'Change courses'}</a> : !whole && <button type="button" className="txt" onClick={() => { focus(course.id); app.say('Added to your courses.', 'happy'); }}>Add to my courses</button>}</div>
        </div>
      </section>
      <div className="path">
        <div id="lists" className={brief ? 'brief' : ''}><section className="track" data-hue={course.cat}><div className={'series' + (course.parts.length === 1 ? ' solo' : '')}>
          {course.parts.map((part) => {
            const at = p.next?.part.id === part.id ? p.next.index : -9;
            if (brief && at < 0) return null;
            const n = part.ids.filter((v) => isDone(l, v)).length, left = part.ids.length - n, shown = course.parts.length === 1 || parts.includes(part.id);
            const near = (i: number) => !brief || (i >= at - 1 && i <= at + 2), paid = full ? -1 : part.ids.findIndex((v, i) => near(i) && !FREE_SESSIONS.has(v)), locked = member ? -1 : part.ids.findIndex((v, i) => near(i) && practice(db, v) === 'join');
            return (
              <details className="module" key={part.id} open={shown}>
                <summary className="module-head" onClick={(e) => { e.preventDefault(); setParts(shown ? parts.filter((x) => x !== part.id) : [...parts, part.id]); }}><h3>{part.title}</h3>
                  {n > 0 && <span className="module-count">{!left ? <Seen /> : left < 4 ? `Only ${left} to go` : 'Started'}</span>}<span className="module-chev" aria-hidden="true" /></summary>
                {shown && <div className="lec-body">
                  <ol className="lec-list">{part.ids.map((v, i) => {
                    if (!near(i)) return null;
                    const lec = lecture(v), cur = at === i, access = practice(db, v), status = sessionStatus(l, v);
                    return [
                      i === paid && <li className="toll" key="toll"><strong>Quizzes from here: Full practice</strong><button type="button" className="btn" onClick={app.askPlan}>See</button></li>,
                      i === locked && <li className="toll" key="lock"><strong>Quizzes and worksheets</strong><button type="button" className="btn" onClick={() => app.askJoin()}>{Icon.lock}Unlock for free</button></li>,
                      <li key={v} className={'lec' + (isDone(l, v) ? ' been' : '') + (i && isDone(l, part.ids[i - 1]) ? ' from' : '')}>
                        <a className="lec-b" href={'#' + watchPath(course, v)}>
                          <Trail i={i} last={i === part.ids.length - 1}><b>{i + 1}</b>{cur && <span className="here"><Ember size="sm" /></span>}</Trail>
                          <span className="lec-t">{lec.title}<small><span>{lec.time}</span>{status === 'Watched' ? <Seen /> : status && <span>{status}</span>}{l.best[v] && <span className="lec-s">Solved</span>}</small></span></a>
                        {access !== 'open' && <span className="lec-lock">{Icon.lock}<span className="sr">Quiz and worksheet locked</span></span>}
                      </li>
                    ];
                  })}</ol>
                  {!brief && <button type="button" className="see" aria-label={'Quiz: ' + part.quizTitle} onClick={() => recap({ kind: 'part', part, from: full ? undefined : part.ids.filter((v) => FREE_SESSIONS.has(v)) })}>{partPractice(db) === 'join' ? Icon.lock : l.best[part.id] ? Icon.check : Icon.quiz}Recap quiz</button>}
                </div>}
              </details>
            );
          })}
        </div></section></div>
        {!whole && <button type="button" className="see" onClick={() => setAll(!all)}>{all ? 'See less' : 'See all'}</button>}
      </div>
      {quiz && <Quiz spec={quiz} after={quiz.kind === 'lecture' ? afterQuiz(course, quiz.vid, meOf(db)?.done[quiz.vid] ? null : () => setPage(quiz.vid), () => go(watchPath(course, quiz.vid))) : undefined} onClose={() => setQuiz(null)} />}
      {page && <Worksheet vid={page} next={null} onClose={() => setPage('')} />}
    </main>
  );
}
