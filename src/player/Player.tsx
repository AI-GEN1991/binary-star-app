import { useEffect, useState } from 'react';
import { Course, isReel, nameOf, readOf, sessionOf, versions } from '../data/content';
import { practice } from '../lib/access';
import { opened, visit } from '../lib/actions';
import { videoStatus } from '../lib/learn';
import { nextIn, partOf, stopsOf, watchPath } from '../lib/path';
import { go, useKept } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { AfterQuiz, Quiz } from '../practice/Quiz';
import { Worksheet } from '../practice/Worksheet';
import { useApp } from '../ui/app-context';
import { Diagram, Screen } from '../ui/Diagram';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { partsText, Ring, threeOf } from '../ui/Ring';
import { Subscribe } from '../ui/Social';
import { Comments } from './Comments';
import { useFeed } from './feed';
import { Like, OnYouTube, Talk } from './Social';
import { Video } from './Video';

/** What the end of a session's quiz offers. `onward`: how to move on inside a player that is already open. */
export function afterSession(course: Course, vid: string, sheet: (() => void) | null, watch: () => void, onward?: () => void): AfterQuiz {
  const part = partOf(course, vid)!, nx = nextIn(course, vid);
  return { watch, sheet, course, nextVid: nx, next: nx ? onward || (() => go(watchPath(course, nx))) : null, short: (v) => go('/reels/one-' + v, !!onward), partDone: part.ids[part.ids.length - 1] === vid ? part.title : '' };
}

/** A course on the full screen: one session per page, swiped like Shorts. A session plays its full lecture, or its Short if there is no lecture;
    its quiz and worksheet are right under it. The address follows along. */
export function Player({ course, vid: want, onClose, onMap }: { course: Course; vid: string; onClose: () => void; onMap: () => void }) {
  const db = useDB(), app = useApp(), l = learnOf(db), me = meOf(db), vid = sessionOf(want), stops = stopsOf(course);
  const [pick, setPick] = useState<Record<string, number>>({}), [open, setOpen] = useState<{ what: 'quiz' | 'sheet'; vid: string } | null>(null), [talk, setTalk] = useState(false), [over, setOver] = useState<Record<string, boolean>>({}), [speed, setSpeed] = useKept('speed', 1);
  const { box, at, to } = useFeed(stops.length, Math.max(0, stops.indexOf(vid)), onClose), now = stops[at], vs = versions(now), shown = pick[now] || 0;
  useEffect(() => { opened(course.id); }, [course]);
  useEffect(() => { setTalk(false); if (now !== vid) go(watchPath(course, now), true); }, [now]);                    // eslint-disable-line
  useEffect(() => { if (now !== vid) to(stops.indexOf(vid), 'instant'); }, [vid]);                                    // eslint-disable-line -- the address was changed by hand
  const access = practice(db, now), lock = access !== 'open', jump = () => to(stops.indexOf(open?.vid || now) + 1, 'instant');      // jump: a closing pop-up would stop a slide
  const ask = (what: 'quiz' | 'sheet') => { const it = { what, vid: now }; if (access === 'plan') app.askPlan(); else if (lock) app.askJoin(() => setOpen(it)); else setOpen(it); };      // it keeps its session, also when the page is still sliding on

  return (
    <Modal className="player" label={nameOf(now)} onClose={onClose} backdrop={false} address>
      <header className="top">
        <button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button>
        {vs.length > 1 && <div className="seg" role="group" aria-label="Versions">{vs.map((x, k) => <button type="button" key={x.id} aria-pressed={k === shown} onClick={() => setPick({ ...pick, [now]: k })}>{x.label === 'Music only' ? 'Music' : x.label}{videoStatus(l, x.id) === 'Watched' && <span className="sr">, watched</span>}</button>)}</div>}
        <span className="top-e"><Subscribe /><button type="button" className="ico-b" aria-label="All sessions" onClick={onMap}>{Icon.map}</button></span>
      </header>
      <div className="feed" ref={box} tabIndex={-1}>
        {stops.map((v, i) => {
          if (Math.abs(i - at) > 1) return <section key={v} data-i={i} />;                                             // far away: only its place
          const all = versions(v), video = all[pick[v] || 0], tall = isReel(video.id), here = i === at, read = readOf(v), three = threeOf(l, me, v), nx = stops[i + 1], ended = over[v], said = partsText(three, v);
          return (
            <section key={v} data-i={i} className={'stage' + (tall ? ' is-tall' : '') + (talk && here ? ' talking' : '')} aria-label={nameOf(v)} inert={!here} data-hue={course.cat}>
              <Video key={video.id} v={video} tall={tall} live={here} keys speed={speed} onSpeed={setSpeed} onEnd={() => { visit(v); setOver((o) => ({ ...o, [v]: true })); }} />
              {talk && here ? <Comments key={video.id} vid={video.id} onClose={() => setTalk(false)} /> : (
                <div className="info">
                  <div className="info-t"><h1 tabIndex={-1}>{nameOf(v)}</h1><Ring on={three} className="ring-l">{three.video && three.quiz && three.sheet && Icon.check}</Ring><span className="sr">{said ? said + ' done' : 'Not started'}</span></div>
                  <p className="info-p">{ended && read?.why ? read.why : read?.idea}</p>
                  <p className="sr" role="status">{here && ended ? 'Video finished. Now the quiz.' : ''}</p>
                  <div className={'todo' + (ended ? ' ready' : '')}>
                    <button type="button" className={'btn' + (three.quiz ? ' is-done' : ' btn-solid')} onClick={() => ask('quiz')}>{lock ? Icon.lock : three.quiz ? Icon.check : Icon.quiz}Quiz{lock && <span className="sr">, locked</span>}{three.quiz && <span className="sr">, done</span>}</button>
                    <button type="button" className={'btn' + (three.sheet ? ' is-done' : three.quiz ? ' btn-solid' : '')} onClick={() => ask('sheet')}>{lock ? Icon.lock : three.sheet ? Icon.check : Icon.sheet}Worksheet{lock && <span className="sr">, locked</span>}{three.sheet && <span className="sr">, done</span>}</button>
                  </div>
                  <Screen className="info-d"><Diagram vid={v} course={course.id} /></Screen>
                </div>
              )}
              <div className="acts"><Like vid={video.id} /><Talk vid={video.id} open={talk && here} onOpen={setTalk} /><OnYouTube vid={video.id} /></div>
              <button type="button" className={'next' + (three.quiz && three.sheet ? ' go' : '')} onClick={() => to(i + 1)}>
                {nx ? <><Screen className="thumb"><Diagram vid={nx} course={course.id} small /></Screen><span><small>Next</small>{nameOf(nx)}</span>{Icon.down}</> : <><span>Finish</span>{Icon.next}</>}
              </button>
            </section>
          );
        })}
      </div>
      {open?.what === 'quiz' && <Quiz spec={{ kind: 'lecture', vid: open.vid, part: partOf(course, open.vid)!, course }} after={afterSession(course, open.vid, me?.done[open.vid] ? null : () => setOpen({ what: 'sheet', vid: open.vid }), () => {}, jump)} onClose={() => setOpen(null)} />}
      {open?.what === 'sheet' && <Worksheet vid={open.vid} course={course} next={nextIn(course, open.vid)} onNext={jump} onClose={() => setOpen(null)} />}
    </Modal>
  );
}
