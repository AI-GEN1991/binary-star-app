import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { courseById, sheetById } from './data/content';
import { touch } from './lib/actions';
import { forgetKept, go, keep, parse, usePath } from './lib/router';
import { sheetAccess } from './lib/access';
import { useDB, meOf } from './lib/store';
import { Catalogue } from './lectures/Catalogue';
import { CourseView } from './lectures/CourseView';
import { Reels } from './lectures/Reels';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { Privacy } from './pages/Privacy';
import { Viewer } from './pages/Viewer';
import { Worksheets } from './pages/Worksheets';
import { You } from './pages/You';
import { AppContext, AppTools } from './ui/app-context';
import { ColourPicker } from './ui/ColourPicker';
import { Ember, Mood } from './ui/Ember';
import { Gate } from './ui/Gate';
import { JoinSheet, PlanSheet } from './ui/Offers';
import { Place, Shell } from './ui/Shell';

const Dashboard = lazy(() => import('./dash/Dashboard'));
const TITLES: Record<string, string> = { '': 'Home', worksheets: 'Worksheets', lectures: 'Lectures', course: 'Lectures', you: 'You', contact: 'Contact us', privacy: 'Privacy', class: 'Class dashboard' };

/* Addresses: / · /worksheets · /you · /lectures · /lectures/all?… · /course/<id>[/<video>] · /contact · /privacy · /class/<course>/<view>
   Two open on top of the page you were on, so Back and Close return to it: /view/<worksheet> and /reels[/<series>]. */
export default function App() {
  const path = usePath(), db = useDB(), me = meOf(db), { parts } = parse(path), over = parts[0] === 'view' || parts[0] === 'reels';
  const under = useRef(parts[0] === 'reels' ? '/lectures' : '/worksheets');
  if (!over) under.current = path;
  const base = parse(under.current), page = base.parts[0] || '';
  const [asking, setAsking] = useState(false), [colour, setColour] = useState(false), [offer, setOffer] = useState<{ kind: 'join' | 'plan'; then?: () => void } | null>(null), [buddy, setBuddy] = useState<{ text: string; mood: Mood; n: number } | null>(null), hush = useRef(0), spots = useRef<Record<string, number>>({});
  const tools = useMemo<AppTools>(() => ({
    askProfile: () => setAsking(true), pickColour: () => setColour(true), askJoin: (then) => setOffer({ kind: 'join', then }), askPlan: () => setOffer({ kind: 'plan' }),
    say: (text, mood = 'idle') => { setBuddy((b) => ({ text, mood, n: (b?.n || 0) + 1 })); clearTimeout(hush.current); hush.current = window.setTimeout(() => setBuddy(null), 3600); }
  }), []);
  const back = useCallback(() => go(under.current, true), []);

  // each person starts clean, and "last seen" is kept for the dashboard
  useEffect(() => { forgetKept(); spots.current = {}; if (me) touch(); }, [me?.uid]);   // eslint-disable-line

  // every page keeps its own scroll position; a course always starts at the top
  const screen = page === 'lectures' ? '/lectures/' + (base.parts[1] || '') : page === 'course' || page === 'class' ? '' : '/' + page, shown = useRef(screen), key = page === 'course' ? base.parts[1] : screen;
  useEffect(() => { const f = () => { if (!document.body.classList.contains('viewing')) spots.current[shown.current] = scrollY; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useLayoutEffect(() => { shown.current = screen; window.scrollTo({ top: (screen && spots.current[screen]) || 0, behavior: 'instant' }); }, [screen, key]);
  useEffect(() => { if (page === 'lectures') keep('lec-list', under.current); });

  const browse = page === 'lectures' && base.parts[1] === 'all', course = page === 'course' ? courseById(base.parts[1]) : undefined, sheet = parts[0] === 'view' && (parts[1] === 'practice' || sheetById(parts[1])) ? parts[1] : '', may = sheet && me ? sheetAccess(db, sheet) : 'open';
  const dash = page === 'class';
  useLayoutEffect(() => {
    document.body.className = [!dash && 'has-tabs', browse && 'browse', course && 'in-course', sheet && may === 'open' && 'viewing'].filter(Boolean).join(' ');
    document.title = (course ? course.title : TITLES[page] || 'Home') + ' | Binary Star';
  }, [dash, browse, course, sheet, may, page]);
  // a link to a worksheet that is not open yet shows the missing step on top of the list
  useEffect(() => { if (sheet && me && may !== 'open') { back(); if (may === 'plan') tools.askPlan(); else tools.askJoin(() => go('/view/' + sheet)); } }, [sheet, may, me, back, tools]);

  // Lectures, Reels and Privacy open without a profile; everything else belongs to someone
  const free = ['lectures', 'course', 'privacy'].includes(page) && !sheet, gate = !me && (!free || asking);
  const at: Place = page === 'lectures' || page === 'course' ? 'lectures' : page === 'worksheets' ? 'worksheets' : ['you', 'contact', 'privacy'].includes(page) ? 'you' : 'home';
  let body;
  if (course) body = <CourseView key={course.id} course={course} vid={base.parts[2]} />;
  else if (page === 'lectures' || page === 'course') body = <Catalogue key={browse ? 'all' : 'you'} browse={browse} query={base.query} />;
  else if (page === 'privacy') body = <Privacy />;
  else if (!me) body = null;
  else if (page === 'worksheets') body = <Worksheets key={me.uid} me={me} quiet={!!sheet} />;
  else if (page === 'you') body = <You key={me.uid} me={me} />;
  else if (page === 'contact') body = <Contact me={me} />;
  else body = <Home me={me} />;

  return (
    <AppContext value={tools}>
      {gate && <Gate onDone={() => setAsking(false)} onClose={free ? () => setAsking(false) : undefined} />}
      {dash && me ? <Suspense fallback={null}><Dashboard me={me} parts={base.parts.slice(1)} /></Suspense> : !(gate && !free) && <Shell at={at} inert={(!!sheet && may === 'open') || gate}>{body}</Shell>}
      {sheet && me && may === 'open' && <Viewer key={sheet} id={sheet} me={me} onClose={back} />}
      {parts[0] === 'reels' && !gate && <Reels want={parts[1] || ''} onClose={back} />}
      {offer && !gate && (offer.kind === 'join' ? <JoinSheet then={offer.then} onClose={() => setOffer(null)} /> : <PlanSheet onClose={() => setOffer(null)} />)}
      {colour && <ColourPicker onClose={() => setColour(false)} />}
      {buddy && <div className="buddy in" key={buddy.n}><p className="px-bubble" role="status">{buddy.text}</p><Ember size="md" mood={buddy.mood} tick={buddy.n} /></div>}
    </AppContext>
  );
}
