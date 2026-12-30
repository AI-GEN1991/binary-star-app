import { useState } from 'react';
import { COURSES, isReel, lecture } from '../data/content';
import { focus } from '../lib/actions';
import { chosen, current, due, isDone, progressMap, reelGroups } from '../lib/learn';
import { User } from '../lib/store';
import { dayNo } from '../lib/util';
import { Quiz } from '../lectures/Quiz';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Icon } from '../ui/icons';
import { ShareCard } from '../ui/Share';
import { Mine, ShortTile } from '../ui/Tiles';
import { Choose } from './Choose';

/** The chosen courses and nothing else, one on screen at a time: one big next step that plays with a tap, the few after it, and the course's Shorts. */
export function Home({ me }: { me: User }) {
  const l = me.learn, map = progressMap(l), course = current(l, map), p = course && map[course.id], [review, setReview] = useState<string[] | null>(null);
  if (!p?.next && COURSES.some((c) => map[c.id].next)) return <Choose key={l.goals.join()} me={me} />;
  const first = me.role === 'mentor' ? '' : ', ' + me.name.split(/\s+/)[0], today = !!l.day && l.day[0] === dayNo() && l.day[1] > 0, again = due(l);
  const after = course ? course.parts.flatMap((x) => x.ids).filter((v) => v !== p?.next?.vid && !isDone(l, v)).slice(0, 3) : [];
  const shorts = course && !course.ids.every(isReel) ? reelGroups(l, [course]).flatMap((g) => g.subs).filter((x) => x.been.length < x.ids.length) : [];      // a course made of Shorts already shows them as its sessions
  return (
    <main id="main" tabIndex={-1} className="home"><div className="wrap home-in">
      <div className="home-t"><h1>{!p?.next ? 'All done' : today ? 'Nice work' : COURSES.some((c) => map[c.id].done) ? 'Keep going' : 'Welcome'}{first}</h1><img className="hero-ember" src="./ember.svg" width="72" height="72" alt="" /></div>
      {course && p?.next && <>
        <Mine list={chosen(l).filter((c) => map[c.id].next)} at={course} onPick={focus} />
        <a className="hero" data-hue={course.cat} href={`#/course/${course.id}/${p.next.vid}`} aria-label={`${p.done ? 'Continue' : 'Start'}: ${lecture(p.next.vid).title}`} style={{ '--pct': (100 * p.done) / p.all + '%' } as React.CSSProperties}>
          <Cover art={artOf(course.id)} hue={course.cat} /><i className="go-i" aria-hidden="true">{Icon.play}</i><b>{lecture(p.next.vid).title}</b>{p.done > 0 && <i className="bar" aria-hidden="true" />}
        </a>
        {again.length > 0 && <button type="button" className="recall" onClick={() => setReview(again)}>{Icon.again}<b>Quick recall</b>{Icon.next}</button>}
        <section aria-labelledby="h-c"><div className="row-h"><h2 id="h-c">{course.title}</h2><a href="#/choose">Change<span className="sr"> courses</span></a></div>
          {after.length > 0 && <div className="clips">{after.map((v) => <a className="nx" key={v} data-hue={course.cat} href={`#/course/${course.id}/${v}`}><i className="go-i" aria-hidden="true">{Icon.play}</i><b>{lecture(v).title}</b></a>)}</div>}</section>
      </>}
      {shorts.length > 0 && <section aria-labelledby="h-s"><div className="row-h"><h2 id="h-s">Shorts</h2></div><div className="row">{shorts.map((x) => <ShortTile key={x.id} sub={x} hue={course!.cat} />)}</div></section>}
      <ShareCard me={me} />
    </div>
    {review && <Quiz spec={{ kind: 'review', ids: review }} onClose={() => setReview(null)} />}
    </main>
  );
}
