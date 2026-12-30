import { COURSES, lecture } from '../data/content';
import { progressMap, resume } from '../lib/learn';
import { User } from '../lib/store';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { ShareCard } from '../ui/Share';

export function Home({ me }: { me: User }) {
  const map = progressMap(me.learn), begun = resume(me.learn, map), course = begun || COURSES.find((c) => map[c.id].next), first = me.role === 'mentor' ? '' : me.name.split(/\s+/)[0];
  const p = course && map[course.id], left = p ? p.all - p.done : 0, any = COURSES.some((c) => map[c.id].done);
  return (
    <main id="main" tabIndex={-1} className="home"><div className="wrap home-in">
      <div className="home-t">
        <h1>{!course ? 'All done' : any ? 'Keep going' : 'Welcome'}{first && ', ' + first}{!course && '!'}</h1>
        <p className="progress-text">{!course ? 'You finished every course.' : !any ? 'Start with one small session.' : left < 4 ? `Only ${left} to go in this course.` : 'One small session is enough for today.'}</p>
        <img className="hero-ember" src="./ember.svg" width="96" height="96" alt="" />
      </div>
      {course && p?.next && (
        <section className="next" aria-label="Your next session">
          <Cover art={artOf(course.id)} hue={course.cat} />
          <div className="next-b">
            <div className="next-h">
              <div><span>{course.title}</span><strong>{lecture(p.next.vid).title}</strong></div>
              <div className="ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle className="ring-bg" cx="20" cy="20" r="16" /><circle className="ring-fg" cx="20" cy="20" r="16" style={{ strokeDashoffset: 100.53 * (1 - p.done / p.all) }} /></svg></div>
            </div>
            <a className="btn btn-solid" href={`#/course/${course.id}/${p.next.vid}`}>{begun ? 'Continue' : 'Start'}</a>
          </div>
        </section>
      )}
      <div className="also">
        <a className="pick" href="#/reels"><Cover art="film" hue="computer-vision" /><b><small>Only a minute?</small><span>Watch a Short</span></b></a>
        <a className="pick" href="#/lectures/all"><Cover art="net" hue="deep-learning" /><b><small>Something else</small><span>See all courses</span></b></a>
      </div>
      <ShareCard me={me} />
    </div></main>
  );
}
