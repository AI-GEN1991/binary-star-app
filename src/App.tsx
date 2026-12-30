import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { COURSES, courseById, sessionOf } from './data/content';
import { touch } from './lib/actions';
import { current, progress } from './lib/learn';
import { back as closeTo, forgetKept, go, keep, parse, usePath } from './lib/router';
import { useDB, learnOf, meOf } from './lib/store';
import { Catalogue } from './lectures/Catalogue';
import { CourseView } from './lectures/CourseView';
import { Reels } from './lectures/Reels';
import { Watch } from './lectures/Watch';
import { Choose } from './pages/Choose';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { Posts } from './pages/Posts';
import { Privacy } from './pages/Privacy';
import { Shorts } from './pages/Shorts';
import { You } from './pages/You';
import { AppContext, AppTools } from './ui/app-context';
import { ColourPicker } from './ui/ColourPicker';
import { Ember, Mood } from './ui/Ember';
import { Gate } from './ui/Gate';
import { JoinSheet, PlanSheet } from './ui/Offers';
import { Place, Shell } from './ui/Shell';

const Admin = lazy(() => import('./admin/Admin'));
const TITLES: Record<string, string> = { '': 'Home', choose: 'Choose your courses', reels: 'Shorts', lectures: 'Lectures', course: 'Lectures', you: 'You', contact: 'Contact us', privacy: 'Privacy', posts: 'From our posts', admin: 'Admin' };

/* Addresses: / (the chosen courses) · /choose · /you · /reels and /lectures (the chosen courses; ?all=1 or a search shows everything) · /course/<id> · /contact · /privacy · /posts (the videos behind the posters) · /admin/<view> (the dashboard; one Google account only)
   /course/<id>/<video> and /reels/<series> play on the full screen, on top of the page you were on, so Back and Close return to it. */
export default function App() {
  const path = usePath(), db = useDB(), me = meOf(db), { parts } = parse(path);
  const clip = parts[0] === 'course' ? courseById(parts[1]) : undefined, playing = clip && parts[2] && clip.ids.includes(sessionOf(parts[2])) ? clip : undefined, over = !!playing || (parts[0] === 'reels' && !!parts[1]);
  const under = useRef('');
  if (!over) under.current = path; else if (!under.current) under.current = playing ? '/course/' + playing.id : '/reels';      // opened straight from a link
  const base = parse(under.current), page = base.parts[0] || '';
  const [asking, setAsking] = useState(false), [colour, setColour] = useState(false), [offer, setOffer] = useState<{ kind: 'join' | 'plan'; then?: () => void } | null>(null), [buddy, setBuddy] = useState<{ text: string; mood: Mood; n: number } | null>(null), hush = useRef(0), spots = useRef<Record<string, number>>({});
  const tools = useMemo<AppTools>(() => ({
    askProfile: () => setAsking(true), pickColour: () => setColour(true), askJoin: (then) => setOffer({ kind: 'join', then }), askPlan: () => setOffer({ kind: 'plan' }),
    say: (text, mood = 'idle') => { setBuddy((b) => ({ text, mood, n: (b?.n || 0) + 1 })); clearTimeout(hush.current); hush.current = window.setTimeout(() => setBuddy(null), 3600); }
  }), []);
  const back = useCallback(() => closeTo(under.current), []);

  // each person starts clean, and "last seen" is kept for the dashboard
  useEffect(() => { forgetKept(); spots.current = {}; if (me) touch(); }, [me?.uid]);   // eslint-disable-line

  // every page keeps its own scroll position; a course always starts at the top
  const mine = page === 'lectures' && !base.query.toString() ? current(learnOf(db)) : undefined;
  const screen = page === 'course' || page === 'admin' ? '' : '/' + page + (base.query.get('all') ? '?all' : ''), shown = useRef(screen), key = page === 'course' ? base.parts[1] : screen;
  useEffect(() => { const f = () => { if (!document.body.classList.contains('viewing')) spots.current[shown.current] = scrollY; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useLayoutEffect(() => { shown.current = screen; window.scrollTo({ top: (screen && spots.current[screen]) || 0, behavior: 'instant' }); }, [screen, key]);
  useEffect(() => { if (page === 'lectures' && !mine) keep('lec-list', under.current); });

  const browse = page === 'lectures' && !mine || page === 'course' && !courseById(base.parts[1]), course = page === 'course' ? courseById(base.parts[1]) : mine;
  const dash = page === 'admin';
  useLayoutEffect(() => {
    document.body.className = [!dash && 'has-tabs', browse && 'browse', course && 'in-course'].filter(Boolean).join(' ');
    document.title = (course ? course.title : TITLES[page] || 'Home') + ' | Binary Star';
  }, [dash, browse, course, page]);
  // worksheets used to have their own pages; now each one is part of its session
  useEffect(() => { if (page === 'worksheets' || page === 'view') go('/lectures', true); else if (page === 'insights' || page === 'class') go('/admin', true); }, [page]);

  // Lectures, Shorts and Privacy open without a profile; everything else belongs to someone
  const free = ['reels', 'lectures', 'course', 'privacy', 'posts', 'admin'].includes(page), gate = !me && (!free || asking);
  const at: Place = page === 'reels' ? 'shorts' : page === 'lectures' || page === 'course' ? 'lectures' : ['you', 'contact', 'privacy'].includes(page) ? 'you' : 'home';
  let body;
  if (course) body = <CourseView key={course.id} course={course} />;
  else if (browse) body = <Catalogue query={base.query} />;
  else if (page === 'reels') body = <Shorts all={!!base.query.get('all')} />;
  else if (page === 'privacy') body = <Privacy />;
  else if (page === 'posts') body = <Posts />;
  else if (!me) body = null;
  else if (page === 'you') body = <You key={me.uid} me={me} />;
  else if (page === 'contact') body = <Contact me={me} />;
  else if (page === 'choose' && COURSES.some((c) => progress(c, me.learn).next)) body = <Choose me={me} />;
  else body = <Home me={me} />;

  return (
    <AppContext value={tools}>
      {gate && <Gate onDone={() => setAsking(false)} onClose={free ? () => setAsking(false) : undefined} />}
      {dash ? <Suspense fallback={null}><Admin parts={base.parts.slice(1)} /></Suspense> : !(gate && !free) && <Shell at={at} inert={gate}>{body}</Shell>}
      {playing && !gate && <Watch key={playing.id} course={playing} vid={parts[2]} onClose={back} />}
      {over && !playing && !gate && <Reels key={parts[1]} want={parts[1]} onClose={back} />}
      {offer && !gate && (offer.kind === 'join' ? <JoinSheet then={offer.then} onClose={() => setOffer(null)} /> : <PlanSheet onClose={() => setOffer(null)} />)}
      {colour && <ColourPicker onClose={() => setColour(false)} />}
      {buddy && <div className="buddy in" key={buddy.n}><p className="px-bubble" role="status">{buddy.text}</p><Ember size="md" mood={buddy.mood} tick={buddy.n} /></div>}
    </AppContext>
  );
}
