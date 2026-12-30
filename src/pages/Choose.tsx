import { useState } from 'react';
import { COURSES, courseById } from '../data/content';
import { focus } from '../lib/actions';
import { progressMap, resume, upNext } from '../lib/learn';
import { go } from '../lib/router';
import { User } from '../lib/store';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Icon } from '../ui/icons';
import { Subjects } from '../ui/Tiles';

/** One course at a time: the first thing a new learner picks, and again when a course is finished. Finished courses are not offered. */
export function Choose({ me }: { me: User }) {
  const l = me.learn, map = progressMap(l), open = COURSES.filter((c) => map[c.id].next), goal = courseById(l.goal), active = goal && map[goal.id].next ? goal : undefined;
  const [on, setOn] = useState((active || resume(l, map) || (goal && upNext(l, map).find((c) => c.cat === goal.cat)) || open[0]).cat), cat = open.some((c) => c.cat === on) ? on : open[0].cat;
  const done = (id: string) => { const cs = COURSES.filter((c) => c.cat === id); return (100 * cs.reduce((a, c) => a + map[c.id].done, 0)) / cs.reduce((a, c) => a + map[c.id].all, 0); };
  return (
    <main id="main" tabIndex={-1} className="wrap view choose">
      <div className="home-t"><div><h1 className="view-t">{goal && !active ? 'Course finished!' : 'Choose your course'}</h1><p>{goal && !active ? 'Choose your next one.' : 'One at a time. You can change it later.'}</p></div>
        {active ? <button type="button" className="ico-b" aria-label="Keep my course" onClick={() => go('/', true)}>{Icon.close}</button> : <img className="hero-ember" src="./ember.svg" width="72" height="72" alt="" />}</div>
      <Subjects label="Subjects" only={open.map((c) => c.cat)} on={[cat]} done={done} onPick={setOn} />
      <div className="cts" role="group" aria-label="Courses">{open.filter((c) => c.cat === cat).map((c) => (
        <button type="button" className="tall-t" key={c.id} data-hue={c.cat} aria-pressed={c === active} style={{ '--pct': (100 * map[c.id].done) / map[c.id].all + '%' } as React.CSSProperties} onClick={() => { focus(c.id); go('/', true); window.scrollTo({ top: 0, behavior: 'instant' }); }}>
          <Cover art={artOf(c.id)} hue={c.cat} />{c === active && <i className="go-i" aria-hidden="true">{Icon.check}</i>}<b>{c.title}</b>{map[c.id].done > 0 && <i className="bar" role="img" aria-label="Started" />}</button>
      ))}</div>
    </main>
  );
}
