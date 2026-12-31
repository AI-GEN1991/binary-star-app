import { useState } from 'react';
import { CATS, COURSES } from '../data/content';
import { pick } from '../lib/actions';
import { chosen, progressMap } from '../lib/learn';
import { back } from '../lib/router';
import { learnOf, useDB } from '../lib/store';
import { CourseTile } from '../ui/CourseTile';
import { Ember } from '../ui/Ember';
import { Icon } from '../ui/icons';

/** One course or more: the first thing a new learner sees, and again when all of them are finished. Finished courses are not offered. */
export function Choose() {
  const l = learnOf(useDB()), map = progressMap(l), had = chosen(l), left = had.filter((c) => map[c.id].next), over = had.length > 0 && !left.length;
  const [sel, setSel] = useState(() => left.map((c) => c.id)), open = COURSES.filter((c) => map[c.id].next);
  const flip = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const start = () => { pick(sel); back('/'); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const button = <button type="button" className="btn btn-solid" disabled={!sel.length} onClick={start}>{left.length ? 'Save' : 'Start'}</button>;
  return (
    <main id="main" tabIndex={-1} className="choose">
      <header className="choose-h">
        <div className="choose-l">{Icon.brand}{left.length > 0 && <button type="button" className="ico-b" aria-label="Close without changing" onClick={() => back('/')}>{Icon.close}</button>}</div>
        <Ember size="md" mood={over ? 'fire' : 'happy'} />
        <div><h1>{!open.length ? 'You finished every course!' : over ? 'Well done! What’s next?' : left.length ? 'Your courses' : 'What do you want to learn?'}</h1><p>{open.length ? 'Pick one or more.' : 'Come back to any of them in the library.'}</p></div>
        {open.length > 0 ? button : <a className="btn btn-solid" href="#/lectures">Open the library</a>}
      </header>
      <div className="choose-g">
        {CATS.map((s) => { const cs = open.filter((c) => c.cat === s.id); return cs.length > 0 && (
          <section key={s.id} aria-labelledby={'c-' + s.id}><h2 id={'c-' + s.id}>{s.title}</h2><div className="tiles">{cs.map((c) => <CourseTile key={c.id} c={c} p={map[c.id]} lit={sel.includes(c.id)} pick={() => flip(c.id)} />)}</div></section>
        ); })}
      </div>
      {open.length > 0 && <div className="choose-b">{button}</div>}
    </main>
  );
}
