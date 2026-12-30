import { useEffect, useState } from 'react';
import { Course, lecture, readOf, sessionOf, versions } from '../data/content';
import { practice } from '../lib/access';
import { opened, visit } from '../lib/actions';
import { videoStatus } from '../lib/learn';
import { go } from '../lib/router';
import { learnOf, meOf, useDB } from '../lib/store';
import { useApp } from '../ui/app-context';
import { artOf } from '../ui/art';
import { Clip } from '../ui/Clip';
import { Cover } from '../ui/Cover';
import { Ember } from '../ui/Ember';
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
export function afterQuiz(course: Course, vid: string, sheet: (() => void) | null, watch: () => void, replace = false): AfterQuiz {
  const part = partOf(course, vid)!, nx = nextIn(course, vid);
  return { watch, next: nx ? () => go(watchPath(course, nx), replace) : null, sheet, short: (v) => go('/reels/one-' + v, replace), partDone: part.ids[part.ids.length - 1] === vid ? part.title : '' };
}

/** A session on the full screen, on top of the page it was opened from: its Short, then its lecture, then what to do next. */
export function Watch({ course, vid, onClose }: { course: Course; vid: string; onClose: () => void }) {
  return <Modal className="watch" label={lecture(vid).title} onClose={onClose} backdrop={false}><Session key={vid} course={course} vid={sessionOf(vid)} onClose={onClose} /></Modal>;
}
function Session({ course, vid, onClose }: { course: Course; vid: string; onClose: () => void }) {
  const db = useDB(), app = useApp(), l = learnOf(db), vs = versions(vid), [i, setI] = useState(0), [over, setOver] = useState(false), [open, setOpen] = useState<'' | 'quiz' | 'sheet'>('');
  const access = practice(db, vid), lock = access !== 'open', nx = nextIn(course, vid), done = !!meOf(db)?.done[vid], why = readOf(vid)?.why;
  useEffect(() => { opened(course.id); }, [course]);
  const ask = (what: 'quiz' | 'sheet') => () => { if (access === 'plan') app.askPlan(); else if (lock) app.askJoin(() => setOpen(what)); else setOpen(what); };
  const on = nx ? () => go(watchPath(course, nx), true) : onClose;
  return (
    <>
      <div className="w-top">
        <button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button>
        {vs.length > 1 ? <div className="seg" role="group" aria-label="Versions">{vs.map((x, k) => <button type="button" key={x.id} aria-pressed={k === i} onClick={() => { setI(k); setOver(false); }}>{x.label === 'Music only' ? 'Music' : x.label}{videoStatus(l, x.id) === 'Watched' && <Seen mark />}</button>)}</div> : <strong>{lecture(vid).title}</strong>}
        <span className="yt-links"><Subscribe /></span>
      </div>
      {over ? (
        <div className="fin">
          <Ember size="xl" mood="fire" /><h2>Well done!</h2>{why && <p>{why}</p>}
          <div className="fin-b">
            {lock ? <button type="button" className="btn btn-solid" onClick={ask('quiz')}>{Icon.lock}{access === 'plan' ? 'See Full practice' : 'Unlock for free'}</button>
              : <><button type="button" className="btn btn-solid" onClick={ask('quiz')}>{Icon.quiz}Quiz</button><button type="button" className="btn" onClick={ask('sheet')}>{done ? Icon.check : Icon.sheet}Worksheet</button></>}
            <button type="button" className="btn" onClick={on}>{nx ? <>Next{Icon.next}</> : 'Finish'}</button>
          </div>
          <button type="button" className="ico-b" aria-label="Watch again" title="Watch again" onClick={() => setOver(false)}>{Icon.again}</button>
        </div>
      ) : (
        <Clip v={vs[i]} tall={vs[i].label === 'Short'} quiz={{ act: ask('quiz'), lock }} sheet={{ act: ask('sheet'), lock, done }} next={{ act: on, name: nx ? 'Next: ' + lecture(nx).title : 'Finish' }}
          onEnd={() => { if (vs[i].label === 'Short' && vs[i + 1]?.label === 'Lecture') setI(i + 1); else { visit(vid); setOver(true); } }}>
          {nx && <button type="button" className="nx" onClick={on}><Cover art={artOf(course.id)} hue={course.cat} /><b><small>Next</small>{lecture(nx).title}</b></button>}
        </Clip>
      )}
      {open === 'quiz' && <Quiz spec={{ kind: 'lecture', vid, part: partOf(course, vid)!, course }} after={afterQuiz(course, vid, done ? null : () => setOpen('sheet'), () => setOver(false), true)} onClose={() => setOpen('')} />}
      {open === 'sheet' && <Worksheet vid={vid} next={nx ? on : null} onClose={() => setOpen('')} />}
    </>
  );
}
