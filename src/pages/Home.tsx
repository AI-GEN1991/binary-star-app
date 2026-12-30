import { useState } from 'react';
import { COURSES, lecture } from '../data/content';
import { due, progressMap, reelGroups, resume, upNext } from '../lib/learn';
import { User } from '../lib/store';
import { dayNo } from '../lib/util';
import { CourseTile } from '../lectures/Catalogue';
import { Quiz } from '../lectures/Quiz';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { Icon } from '../ui/icons';
import { ShareCard } from '../ui/Share';
import { nextShorts, ShortTile } from '../ui/Tiles';

/** One big next step that plays with a tap, then a row of Shorts and a row of courses. */
export function Home({ me }: { me: User }) {
  const l = me.learn, map = progressMap(l), begun = resume(l, map), course = begun || COURSES.find((c) => map[c.id].next), p = course && map[course.id], first = me.role === 'mentor' ? '' : ', ' + me.name.split(/\s+/)[0];
  const today = !!l.day && l.day[0] === dayNo() && l.day[1] > 0, again = due(l), shorts = nextShorts(reelGroups(l)), more = upNext(l, map).filter((c) => c !== course), [review, setReview] = useState<string[] | null>(null);
  return (
    <main id="main" tabIndex={-1} className="home"><div className="wrap home-in">
      <div className="home-t"><h1>{!course ? 'All done' : today ? 'Nice work' : COURSES.some((c) => map[c.id].done) ? 'Keep going' : 'Welcome'}{first}</h1><img className="hero-ember" src="./ember.svg" width="72" height="72" alt="" /></div>
      {course && p?.next && (
        <a className="hero" data-hue={course.cat} href={`#/course/${course.id}/${p.next.vid}`} aria-label={`${begun ? 'Continue' : 'Start'}: ${lecture(p.next.vid).title}`} style={{ '--pct': (100 * p.done) / p.all + '%' } as React.CSSProperties}>
          <Cover art={artOf(course.id)} hue={course.cat} /><i className="go-i" aria-hidden="true">{Icon.play}</i><b>{lecture(p.next.vid).title}</b>{p.done > 0 && <i className="bar" aria-hidden="true" />}
        </a>
      )}
      {again.length > 0 && <button type="button" className="recall" onClick={() => setReview(again)}>{Icon.again}<b>Quick recall</b>{Icon.next}</button>}
      {shorts.length > 0 && <section aria-labelledby="h-s"><div className="row-h"><h2 id="h-s">Shorts</h2><a href="#/reels">See all</a></div><div className="row">{shorts.map((x) => <ShortTile key={x.sub.id} {...x} />)}</div></section>}
      {more.length > 0 && <section aria-labelledby="h-c"><div className="row-h"><h2 id="h-c">Up next</h2><a href="#/lectures">See all</a></div><ul className="row wide-r">{more.map((c) => <CourseTile key={c.id} c={c} map={map} />)}</ul></section>}
      <ShareCard me={me} />
    </div>
    {review && <Quiz spec={{ kind: 'review', ids: review }} onClose={() => setReview(null)} />}
    </main>
  );
}
