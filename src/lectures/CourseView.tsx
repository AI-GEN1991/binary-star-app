import { useEffect, useRef, useState } from 'react';
import { Course, lecture, sessionOf, versions } from '../data/content';
import { FREE_SESSIONS, hasPlan, joined, partPractice, practice } from '../lib/access';
import { opened, visit } from '../lib/actions';
import { eachTakes, isDone, pace, progress, sessionStatus } from '../lib/learn';
import { go, kept } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { smooth } from '../lib/util';
import { useApp } from '../ui/app-context';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Ember } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Player, useSay } from '../ui/Player';
import { Seen } from '../ui/Seen';
import { Before } from './Before';
import { AfterQuiz, Quiz, QuizSpec } from './Quiz';
import { Trail } from './signs';
import { Worksheet } from './Worksheet';

type At = { part: string; vid: string; go: boolean };      // go: past the short read, so the video plays
export function CourseView({ course, vid }: { course: Course; vid?: string }) {
  const db = useDB(), app = useApp(), l = learnOf(db), ticks = meOf(db)?.done || {}, full = hasPlan(db), member = joined(db), p = progress(course, l), whole = p.done === p.all;
  const [all, setAll] = useState(false), [playing, setPlaying] = useState<At | null>(null), [ready, setReady] = useState(false), [parts, setParts] = useState<string[]>([(p.next || { part: course.parts[0] }).part.id]);
  const [quiz, setQuiz] = useState<QuizSpec | null>(null), [page, setPage] = useState<At | null>(null), [line, say] = useSay(), title = useRef<HTMLHeadingElement>(null), root = useRef<HTMLDivElement>(null);
  const brief = !all && !whole;                         // one stop behind and two ahead; "See all stops" opens the whole map

  function play(part: string, id: string, toggle = false, start = false) {
    if (toggle && playing?.part === part && playing.vid === id) { setPlaying(null); return; }
    setPlaying({ part, vid: id, go: start || !!sessionStatus(l, id) }); setReady(false);      // the read comes before a session that is new
    setParts((o) => [...new Set([...o, part])]);
    opened(course.id);
    setTimeout(() => root.current?.querySelector('.player, .before')?.closest('.lec')?.scrollIntoView({ behavior: smooth() }), 60);
  }
  useEffect(() => {
    opened(course.id); setQuiz(null); setPage(null);
    const want = vid && sessionOf(vid), part = want && course.parts.find((x) => x.ids.includes(want));
    if (part) play(part.id, want); else title.current?.focus({ preventScroll: true });
  }, [course, vid]);   // eslint-disable-line

  const stops = course.parts.flatMap((x) => x.ids.map((v) => ({ part: x.id, vid: v })));
  const after = (part: string, v: string) => stops[stops.findIndex((x) => x.part === part && x.vid === v) + 1];
  /** What the end of a lecture quiz offers next. */
  function then(s: QuizSpec): AfterQuiz | undefined {
    if (s.kind !== 'lecture') return;
    const nx = after(s.part.id, s.vid);
    return { watch: () => play(s.part.id, s.vid, false, true), next: nx ? () => play(nx.part, nx.vid) : null, sheet: ticks[s.vid] ? null : () => setPage({ part: s.part.id, vid: s.vid, go: true }), short: (v) => go('/reels/one-' + v), partDone: !nx || nx.part !== s.part.id ? s.part.title : '' };
  }
  /** Practice opens the quiz, or the step that is still missing. */
  function ask(s: QuizSpec) {
    const a = s.kind === 'lecture' ? practice(db, s.vid) : s.kind === 'part' ? (s.from && !s.from.length ? 'plan' : partPractice(db)) : 'open';
    if (a === 'plan') app.askPlan(); else if (a === 'join') app.askJoin(() => setQuiz(s)); else setQuiz(s);
  }

  return (
    <main id="main" tabIndex={-1} className="wrap" ref={root}>
      <section className="chead" aria-label="Course" data-hue={course.cat} style={{ '--pct': (100 * p.done) / p.all + '%' } as React.CSSProperties}>
        <Cover art={artOf(course.id)} hue={course.cat} />
        <div className="ch-b"><a className="back" href={'#' + kept('lec-list', '/lectures')}>Courses</a>
          <h1 ref={title} tabIndex={-1}>{course.title}</h1><p className="ch-d">{course.about}</p><div className="ch-bar" aria-hidden="true" />
          {p.next ? <button type="button" className="btn btn-solid ch-go" onClick={() => play(p.next!.part.id, p.next!.vid)}>{p.done ? 'Continue' : 'Start'}</button> : <p className="ch-done">You finished this course. Well done!</p>}
          {p.next && <p className="ch-n">{lecture(p.next.vid).title}</p>}
          <div className="ch-l">
            {p.next && pace(l, course.id) === 'fast' && practice(db, p.next.vid) === 'open' && <button type="button" className="txt" onClick={() => setQuiz({ kind: 'lecture', vid: p.next!.vid, part: p.next!.part, course, skip: true })}>Know this already? Try the quiz first</button>}
            {course.reels.length > 0 && <a href={'#/reels' + (course.reels.length === 1 ? '/' + course.reels[0] : '')}>Watch it as Reels</a>}
            {/^PL/.test(course.id) && <a href={'https://www.youtube.com/playlist?list=' + course.id} target="_blank" rel="noopener">See it on YouTube</a>}
          </div></div>
      </section>
      <div className="path">
        <div id="lists" className={brief ? 'brief' : ''}><section className="track" data-hue={course.cat}><div className={'series' + (course.parts.length === 1 ? ' solo' : '')}>
          {course.parts.map((part) => {
            const mine = playing?.part === part.id, at = p.next?.part.id === part.id ? p.next.index : -9;
            if (brief && at < 0 && !mine) return null;
            const n = part.ids.filter((v) => isDone(l, v)).length, left = part.ids.length - n, shown = course.parts.length === 1 || parts.includes(part.id), best = l.best[part.id];
            const near = (i: number) => !brief || (i >= at - 1 && i <= at + 2) || (mine && playing.vid === part.ids[i]), paid = full ? -1 : part.ids.findIndex((v, i) => near(i) && !FREE_SESSIONS.has(v)), locked = member ? -1 : part.ids.findIndex((v, i) => near(i) && practice(db, v) === 'join');
            return (
              <details className="module" key={part.id} open={shown}>
                <summary className="module-head" onClick={(e) => { e.preventDefault(); setParts(shown ? parts.filter((x) => x !== part.id) : [...parts, part.id]); }}><h3>{part.title}</h3>
                  <span className="module-count"><span className="reached">{!n ? eachTakes(part) : !left ? 'All done' : left < 4 ? `Only ${left} to go` : n + ' done'}</span>{best && <span className="best"> · Quiz solved</span>}</span><span className="module-chev" aria-hidden="true" /></summary>
                {shown && <div className="lec-body">
                  <ol className="lec-list">{part.ids.map((v, i) => {
                    if (!near(i)) return null;
                    const lec = lecture(v), on = mine && playing.vid === v, cur = p.next?.part.id === part.id && p.next.index === i, access = practice(db, v), nx = after(part.id, v), status = sessionStatus(l, v);
                    return [
                      i === paid && <li className="toll" key="toll"><div><strong>Videos stay free</strong><span>{part.ids.slice(i).some((x) => FREE_SESSIONS.has(x)) ? 'Some quizzes below' : 'The quizzes from here on'} are part of Full practice.</span></div><button type="button" className="btn" onClick={app.askPlan}>See Full practice</button></li>,
                      i === locked && <li className="toll" key="lock"><div><strong>Subscribe to unlock the rest</strong><span>It’s free and opens every quiz and worksheet. Videos and Shorts always play.</span></div><button type="button" className="btn" onClick={() => app.askJoin()}>Subscribe for free</button></li>,
                      <li key={v} className={'lec' + (isDone(l, v) ? ' been' : '') + (i && isDone(l, part.ids[i - 1]) ? ' from' : '')}>
                        <button type="button" className="lec-b" aria-expanded={on} onClick={() => play(part.id, v, true)}>
                          <Trail i={i} last={i === part.ids.length - 1}><b>{i + 1}</b>{cur && !on && <span className="here"><Ember size="sm" /></span>}</Trail>
                          <span className="lec-t">{lec.title}<small><span>{lec.time}</span>{status === 'Watched' ? <Seen /> : status && <span>{status}</span>}{l.best[v] && <span className="lec-s full">Solved</span>}{ticks[v] && <span className="lec-s full">Worksheet done</span>}{access === 'plan' && <span>Free video</span>}{access === 'join' && <span className="lec-lock">{Icon.lock}Practice locked</span>}</small></span></button>
                        {on && !playing.go && <Before vid={v} quiz={access === 'open'} onStart={() => play(part.id, v, false, true)} />}
                        {on && playing.go && <Player videos={versions(v)} autoplay line={line} say={say} onStart={() => setReady(false)} onEnd={() => { visit(v); setReady(true); say(access === 'open' ? 'Well done! Ready for 3 questions?' : 'Well done! On to the next one?', 'fire', 15000); }}>
                          <div className={'lec-quiz after' + (ready ? ' ready' : '')}>
                            <div><strong>{access === 'open' ? 'Quick quiz' : 'Quiz and worksheet'}</strong><span>{access === 'plan' ? 'Part of Full practice' : access === 'join' ? 'Subscribe for free to unlock them' : '3 questions on this session'}</span></div>
                            <button type="button" className="btn btn-solid" onClick={() => ask({ kind: 'lecture', vid: v, part, course })}>{access === 'join' ? 'Subscribe' : access === 'plan' ? 'See Full practice' : 'Take the quiz'}</button>
                            {access !== 'open' && <button type="button" className="txt lec-on" onClick={() => { visit(v); if (nx) play(nx.part, nx.vid); else setPlaying(null); }}>{nx ? 'Go on without them' : 'Finish without them'}</button>}
                          </div>
                          {access === 'open' && <div className="lec-quiz sheet-in"><div><strong>Worksheet</strong><span>{ticks[v] ? 'Done. Open it any time' : 'One page, one idea'}</span></div><button type="button" className="btn" onClick={() => setPage({ part: part.id, vid: v, go: true })}>{Icon.sheet}Open</button></div>}</Player>}
                      </li>
                    ];
                  })}</ol>
                  <div className="lec-quiz"><div><strong>Quiz</strong><span>A short recap, no timer</span></div><button type="button" className="btn btn-solid" aria-label={'Start quiz: ' + part.quizTitle} onClick={() => ask({ kind: 'part', part, from: full ? undefined : part.ids.filter((v) => FREE_SESSIONS.has(v)) })}>{partPractice(db) === 'join' ? <>{Icon.lock}Unlock</> : 'Start quiz'}</button></div>
                </div>}
              </details>
            );
          })}
        </div></section></div>
        {!whole && <button type="button" className="see" onClick={() => setAll(!all)}>{all ? 'Show only my next stops' : 'See all stops'}</button>}
      </div>
      {quiz && <Quiz key={JSON.stringify([quiz.kind, 'vid' in quiz && quiz.vid])} spec={quiz} after={then(quiz)} onClose={() => setQuiz(null)} />}
      {page && <Worksheet key={page.vid} vid={page.vid} next={(() => { const nx = after(page.part, page.vid); return nx ? () => play(nx.part, nx.vid) : null; })()} onClose={() => setPage(null)} />}
    </main>
  );
}
