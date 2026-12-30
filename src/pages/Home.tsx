import { SHEETS, lecture, moduleOf } from '../data/content';
import { progressMap, resume } from '../lib/learn';
import { FREE_SHEETS, hasPlan } from '../lib/access';
import { useDB, User } from '../lib/store';
import { useApp } from '../ui/app-context';
import { artOf } from '../ui/art';
import { Cover } from '../ui/Cover';
import { SocialLinks } from '../ui/Social';
import { jumpTo } from './jump';

export function Home({ me }: { me: User }) {
  const app = useApp(), db = useDB(), full = hasPlan(db), mine = full ? SHEETS : SHEETS.filter((s) => FREE_SHEETS.has(s.id)), n = mine.filter((s) => me.done[s.id]).length, next = mine.find((s) => !me.done[s.id]), mod = next && moduleOf(next.id), first = me.role === 'mentor' ? '' : me.name.split(/\s+/)[0];
  const left = mod ? mine.filter((s) => mod.sheets.includes(s) && !me.done[s.id]).length : 0;
  const map = progressMap(me.learn), course = resume(me.learn, map), vid = course && map[course.id].next!.vid;
  const hello = !n ? 'Welcome' : !next ? 'All done' : 'Keep going';
  return (
    <main id="main" tabIndex={-1} className="home"><div className="wrap home-in">
      <div className="home-t">
        <h1>{hello}{first && ', ' + first}{!next && '!'}</h1>
        <p className="progress-text">{!next ? full ? 'Every worksheet is done.' : 'Every free worksheet is done.' : !n ? 'Start with one. It takes ten minutes.' : left < 4 ? `Only ${left} to go in this topic.` : 'Ten minutes is enough for today.'}</p>
        <img className="hero-ember" src="./ember.svg" width="96" height="96" alt="" />
      </div>
      {next && mod && (
        <section className="next" aria-label="Your next worksheet">
          <Cover art={mod.art} hue={mod.hue} />
          <div className="next-b">
            <div className="next-h">
              <div><span>{mod.title}</span><strong>{next.title}</strong></div>
              <div className="ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle className="ring-bg" cx="20" cy="20" r="16" /><circle className="ring-fg" cx="20" cy="20" r="16" style={{ strokeDashoffset: 100.53 * (1 - n / mine.length) }} /></svg></div>
            </div>
            <button type="button" className="btn btn-solid" onClick={() => jumpTo(next.id)}>{n ? 'Continue' : 'Start'}</button>
          </div>
        </section>
      )}
      {!next && !full && <section className="pbook"><div><h2>Ready for more?</h2><p>Full practice opens the rest of the worksheets.</p></div><button type="button" className="btn btn-solid" onClick={app.askPlan}>See Full practice</button></section>}
      <div className="also">
        <a className="pick" href="#/reels"><Cover art="film" hue="computer-vision" /><b><small>First, a Short</small><span>A minute to get the idea</span></b></a>
        <a className="pick" href={course ? `#/course/${course.id}/${vid}` : '#/lectures'}><Cover art={course ? artOf(course.id) : 'net'} hue={course ? course.cat : 'deep-learning'} /><b><small>Then a lecture</small><span>{vid ? lecture(vid).title : 'Pick your first lecture'}</span></b></a>
      </div>
      <SocialLinks />
    </div></main>
  );
}
