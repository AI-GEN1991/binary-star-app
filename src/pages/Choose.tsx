import { useState } from 'react';
import { COURSES, courseById } from '../data/content';
import { pick } from '../lib/actions';
import { chosen, progressMap, resume, upNext } from '../lib/learn';
import { go } from '../lib/router';
import { User } from '../lib/store';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Icon } from '../ui/icons';
import { Subjects } from '../ui/Tiles';

/** One course or more: the first thing a new learner picks, and again when all of them are finished. Finished courses are not offered. */
export function Choose({ me }: { me: User }) {
  const l = me.learn, map = progressMap(l), open = COURSES.filter((c) => map[c.id].next), had = chosen(l), left = had.filter((c) => map[c.id].next), over = had.length > 0 && !left.length;
  const [sel, setSel] = useState(() => left.map((c) => c.id)), [on, setOn] = useState((left[0] || resume(l, map) || (over && upNext(l, map).find((c) => c.cat === had[0].cat)) || open[0]).cat), cat = open.some((c) => c.cat === on) ? on : open[0].cat;
  const done = (id: string) => { const cs = COURSES.filter((c) => c.cat === id); return (100 * cs.reduce((a, c) => a + map[c.id].done, 0)) / cs.reduce((a, c) => a + map[c.id].all, 0); };
  const flip = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <main id="main" tabIndex={-1} className="wrap view choose">
      <div className="home-t"><div><h1 className="view-t">{over ? 'Well done!' : 'Choose your courses'}</h1><p>{over ? 'Choose what comes next.' : 'One or more. You can change them later.'}</p></div>
        {left.length > 0 ? <button type="button" className="ico-b" aria-label="Close without changing" onClick={() => go('/', true)}>{Icon.close}</button> : <img className="hero-ember" src="./ember.svg" width="72" height="72" alt="" />}</div>
      <Subjects label="Subjects" only={open.map((c) => c.cat)} on={[cat]} done={done} onPick={setOn} />
      <div className="cts" role="group" aria-label="Courses">{open.filter((c) => c.cat === cat).map((c) => (
        <button type="button" className="tall-t" key={c.id} data-hue={c.cat} aria-pressed={sel.includes(c.id)} style={{ '--pct': (100 * map[c.id].done) / map[c.id].all + '%' } as React.CSSProperties} onClick={() => flip(c.id)}>
          <Cover art={artOf(c.id)} hue={c.cat} />{sel.includes(c.id) && <i className="go-i" aria-hidden="true">{Icon.check}</i>}<b>{c.title}</b>{map[c.id].done > 0 && <i className="bar" role="img" aria-label="Started" />}</button>
      ))}</div>
      {sel.length > 0 && <div className="choose-b">
        <div className="pills" role="group" aria-label="Your choice">{sel.map((id) => <button type="button" className="chip" key={id} aria-label={'Remove ' + courseById(id)!.title} onClick={() => flip(id)}><span>{courseById(id)!.title}</span><i aria-hidden="true" /></button>)}</div>
        <button type="button" className="btn btn-solid" onClick={() => { pick(sel); go('/', true); window.scrollTo({ top: 0, behavior: 'instant' }); }}>{left.length ? 'Save' : 'Start'}</button>
      </div>}
    </main>
  );
}
