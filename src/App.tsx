import { lazy, ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { courseById, isLecture, sessionOf } from './data/content';
import { touch } from './lib/actions';
import { current, progressMap } from './lib/learn';
import { coursePath } from './lib/path';
import { back, forgetKept, go, parse, usePath } from './lib/router';
import { learnOf, meOf, useDB } from './lib/store';
import { Choose } from './pages/Choose';
import { Contact } from './pages/Contact';
import { CoursePage } from './pages/CoursePage';
import { Library } from './pages/Library';
import { Privacy } from './pages/Privacy';
import { Shorts } from './pages/Shorts';
import { You } from './pages/You';
import { Player } from './player/Player';
import { ShortsPlayer } from './player/ShortsPlayer';
import { JoinSheet, PlanSheet } from './practice/Unlock';
import { AppContext, AppTools } from './ui/app-context';
import { Ember, Mood } from './ui/Ember';
import { Gate } from './ui/Gate';
import { Late } from './ui/Late';
import { Place, Shell } from './ui/Shell';

const Admin = lazy(() => import('./admin/Admin')), Posts = lazy(() => import('./pages/Posts').then((m) => ({ default: m.Posts })));

/* Addresses
   /                      the chosen course on screen, or choosing when there is none
   /choose                pick one or more courses
   /reels                 Shorts                    /reels/<topic>          a line of Shorts, on the full screen
   /lectures?q=&subject=  the library               /course/<id>            one course
   /you                   week, board, settings     /course/<id>/<video>    a session, on the full screen
   /contact  /privacy  /posts (the videos behind the posters)  /admin/<view> (one Google account only)
   A full-screen player lies on top of the page it was opened from, so Back and Close return there. */
const MOVED: Record<string, string> = { worksheets: '/lectures', view: '/lectures', insights: '/admin', class: '/admin' };
const PLACE: Record<string, Place> = { '': 'home', choose: 'home', reels: 'shorts', lectures: 'library', course: 'library' };
const TITLE: Record<string, string> = { '': 'Home', choose: 'Choose your courses', reels: 'Shorts', lectures: 'Library', course: 'Library', you: 'You', contact: 'Contact us', privacy: 'Privacy', posts: 'From our posts', admin: 'Admin' };

export default function App() {
  const path = usePath(), db = useDB(), me = meOf(db), l = learnOf(db), { parts } = parse(path);

  /* ---------- the player on top, and the page under it ---------- */
  const course = parts[0] === 'course' ? courseById(parts[1]) : undefined;
  const playing = course && parts[2] && isLecture(parts[2]) && course.ids.includes(sessionOf(parts[2])) ? course : undefined;
  const shorts = parts[0] === 'reels' ? parts[1] : undefined;
  const under = useRef('');
  if (!playing && !shorts) under.current = path;
  else if (!under.current) under.current = playing ? coursePath(playing) : '/reels';                 // opened straight from a link
  const base = parse(under.current), asked = base.parts[0] || '', page = Object.hasOwn(TITLE, asked) || Object.hasOwn(MOVED, asked) ? asked : '', close = useCallback(() => back(under.current), []);

  /* ---------- things any screen can ask for ---------- */
  const [asking, setAsking] = useState<{ then?: () => void } | null>(null), [offer, setOffer] = useState<{ kind: 'join' | 'plan'; then?: () => void } | null>(null);
  const [buddy, setBuddy] = useState<{ text: string; mood: Mood; n: number } | null>(null), hush = useRef(0);
  const tools = useMemo<AppTools>(() => ({
    askProfile: (then) => setAsking({ then }),
    askJoin: (then) => setOffer({ kind: 'join', then }),
    askPlan: () => setOffer({ kind: 'plan' }),
    say: (text, mood = 'idle') => { setBuddy((b) => ({ text, mood, n: (b?.n || 0) + 1 })); clearTimeout(hush.current); hush.current = window.setTimeout(() => setBuddy(null), 3600); }
  }), []);

  /* ---------- moving between pages ---------- */
  const who = useRef(me?.uid);
  useEffect(() => { if (who.current && who.current !== me?.uid) { forgetKept(); spots.current = {}; } who.current = me?.uid; if (me) { touch(); setAsking(null); /* also when the name came from another tab */ } }, [me?.uid]);      // eslint-disable-line -- each person starts clean; somebody who only adds a name goes on
  useEffect(() => { if (MOVED[page]) go(MOVED[page], true); else if (asked !== page) go('/', true); }, [asked, page]);                                             // an old or mistyped address
  const opened = page === 'course' ? courseById(base.parts[1]) : undefined;
  const [held, setHeld] = useState(''), home = page === '' ? courseById(held) || current(l, progressMap(l)) : undefined;      // held: a course stays on screen until the quiz that finished it is closed
  const screen = page === 'course' ? 'course/' + base.parts[1] : page, spots = useRef<Record<string, number>>({}), shown = useRef(screen), first = useRef(true);
  useEffect(() => {
    const keep = () => { if (!document.querySelector('dialog[open]')) spots.current[shown.current] = scrollY; };
    addEventListener('scroll', keep, { passive: true });
    return () => removeEventListener('scroll', keep);
  }, []);
  useLayoutEffect(() => {                                                                            // every page keeps its place; a course opens at its top
    shown.current = screen;
    window.scrollTo({ top: (page !== 'course' && page !== 'admin' && spots.current[screen]) || 0, behavior: 'instant' });
    if (!first.current) document.getElementById('main')?.focus({ preventScroll: true });
    first.current = false;
  }, [screen]);                                                                                      // eslint-disable-line
  const last = useRef('');
  useEffect(() => {                                                                                  // another course on Home is a new page too, also after choosing
    if (page !== '' || !home) return;
    if (last.current && last.current !== home.id && !document.querySelector('dialog[open]')) { window.scrollTo({ top: 0, behavior: 'instant' }); document.getElementById('main')?.focus({ preventScroll: true }); }
    last.current = home.id;
  }, [page, home?.id]);                                                                              // eslint-disable-line
  useEffect(() => { document.title = (opened?.title || TITLE[page] || 'Home') + ' | Binary Star'; }, [page, opened]);

  /* ---------- who is here ---------- */
  // Nobody has to give a name to start. On a device with saved names, the first question is who it is.
  const names = Object.values(db.users).some((u) => u.role === 'student' && !u.sample);
  const personal = ['', 'choose', 'you', 'contact'].includes(page), must = !me && names && personal;

  let body: ReactNode;
  if (page === 'admin') return <AppContext value={tools}><Late><Admin parts={base.parts.slice(1)} /></Late></AppContext>;
  if (opened) body = <CoursePage key={opened.id} course={opened} />;
  else if (page === 'lectures' || page === 'course') body = <Library query={base.query} />;
  else if (page === 'reels') body = <Shorts />;
  else if (page === 'you') body = <You />;
  else if (page === 'contact') body = <Contact />;
  else if (page === 'privacy') body = <Privacy />;
  else if (page === 'posts') body = <Late><Posts /></Late>;
  else if (page === 'choose' || !home) body = <Choose key={l.goals.join()} />;
  else body = <CoursePage key={home.id} course={home} home hold={setHeld} />;

  return (
    <AppContext value={tools}>
      {!must && <Shell at={PLACE[page] || 'you'} bare={page === 'choose' || (page === '' && !home)}>{body}</Shell>}
      {playing && <Player key={playing.id} course={playing} vid={parts[2]} onClose={close} onMap={() => (under.current === coursePath(playing) ? close() : go(coursePath(playing), true))} />}
      {shorts && <ShortsPlayer key={shorts} want={shorts} onClose={close} />}
      {offer && (offer.kind === 'join' ? <JoinSheet watching={!!(playing || shorts)} then={offer.then} onClose={() => setOffer(null)} /> : <PlanSheet onClose={() => setOffer(null)} />)}
      {!me && (must || asking) && <Gate onDone={() => { setAsking(null); if (asking?.then) setTimeout(asking.then); }} onClose={must ? undefined : () => setAsking(null)} />}
      {buddy && <div className="buddy" key={buddy.n}><p className="bubble" role="status">{buddy.text}</p><Ember size="md" mood={buddy.mood} tick={buddy.n} /></div>}
    </AppContext>
  );
}
