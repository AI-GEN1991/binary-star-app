import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { COUNTING } from '../config';
import { CATS, Course, COURSES, isReel, lecture } from '../data/content';
import { ago, many } from '../lib/util';
import { onYouTube, useLive } from '../lib/youtube';
import { Ember } from '../ui/Ember';
import { HuesSheet } from '../ui/Hues';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Columns, Heat, Rows } from './Charts';
import { Denied, leaveMentor, onPerson, Person, readNotes, readPeople, readTotals, setZero, signIn } from './cloud';
import { CLASSES, draft, GROUPS, inClass, isActive, isNew, isQuiet, lastSeen, Note, perDay, perWeek, sheetsOf, Student, studentsCsv, studentsOf, ticks, TIMES, titleOf, whenDone } from './people';
import { ALL_IDS, courses, csv, days, journey, lengths, linkTo, MIN, missing, overall, questions, Row, scope, stops, tips, Totals, videos } from './report';
import '../styles/admin.css';

const VIEWS = { overview: ['Overview', Icon.home], lessons: ['Lessons', Icon.lectures], students: ['Students', Icon.you], messages: ['Messages', Icon.talk], youtube: ['YouTube', Icon.play] } as const;
type View = keyof typeof VIEWS;
type Data = { totals: Totals | null; people: Student[] | null; notes: Note[] | null; at: number };
const READ = 'bs-admin-read', lastRead = () => { try { return +(localStorage.getItem(READ) || 0); } catch { return 0; } };

function save(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' })); a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const Card = ({ title, about, tools, wide, children }: { title: string; about?: string; tools?: ReactNode; wide?: boolean; children: ReactNode }) => <section className={'ad-c' + (wide ? ' wide' : '')}><header><div><h2>{title}</h2>{about && <p>{about}</p>}</div>{tools}</header>{children}</section>;
const Tile = ({ v, label, note, href }: { v: ReactNode; label: string; note?: ReactNode; href: string }) => <a className="ad-t" href={href}><span>{label}</span><strong>{v}</strong>{note && <small>{note}</small>}</a>;
const Empty = ({ children }: { children: ReactNode }) => <p className="ad-e">{children}</p>;
function Pick<K extends string>({ label, on, set, options }: { label: string; on: K; set: (k: K) => void; options: readonly (readonly [K, string])[] }) { return <div className="seg" role="group" aria-label={label}>{options.map(([k, t]) => <button type="button" key={k} aria-pressed={k === on} onClick={() => set(k)}>{t}</button>)}</div>; }
const Chips = ({ label, on, set, options }: { label: string; on: string; set: (k: string) => void; options: (readonly [string, string, number?])[] }) => <div ref={(el) => { const b = el?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (el && b) el.scrollLeft = b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2; }} className="ad-f" role="group" aria-label={label}>{options.map(([k, t, n]) => <button type="button" key={k} aria-pressed={k === on} onClick={() => set(k)}>{t}{n !== undefined && <small>{n}</small>}</button>)}</div>;
const lost = <Empty>This part could not load. Press Refresh to try again.</Empty>;

/** The one admin dashboard, at #/admin. Only the admin's Google account gets in (cloud.ts and the database rules). */
export default function Admin({ parts }: { parts: string[] }) {
  const [who, setWho] = useState<Person | null>(null), [state, setState] = useState<'wait' | 'out' | 'denied' | 'error' | 'in'>('wait'), [d, setD] = useState<Data>({ totals: null, people: null, notes: null, at: 0 }), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [read, setRead] = useState(lastRead);
  const view: View = parts[0] in VIEWS ? (parts[0] as View) : 'overview', main = useRef<HTMLElement>(null), turn = useRef(0), [hues, setHues] = useState(false);
  const run = useCallback(async (p: Person, first?: () => Promise<void>) => {
    const mine = ++turn.current;
    setBusy(true); setNote('');
    try {
      await first?.();
      const [t, s, n] = await Promise.allSettled([readTotals(p), readPeople(p), readNotes(p)]);
      if (mine !== turn.current) return;                                                       // signed out, or refreshed again, meanwhile
      if ([t, s, n].some((x) => x.status === 'rejected' && x.reason instanceof Denied)) { setState('denied'); setD({ totals: null, people: null, notes: null, at: 0 }); leaveMentor(); }
      else if ([t, s, n].every((x) => x.status === 'rejected')) setState((was) => { if (was === 'in') setNote('Could not refresh. Showing the earlier numbers.'); return was === 'in' ? was : 'error'; });
      else { setD({ totals: t.status === 'fulfilled' ? t.value : null, people: s.status === 'fulfilled' ? studentsOf(s.value) : null, notes: n.status === 'fulfilled' ? n.value : null, at: Date.now() }); setState('in'); if (first) setNote('Done.'); }
    } catch { setNote('That did not work. Check your internet and try again.'); }
    if (mine === turn.current) setBusy(false);
  }, []);
  const open = useCallback((p: Person | null, wrong = false) => {
    turn.current++; setBusy(false); setWho(p); setD({ totals: null, people: null, notes: null, at: 0 }); setNote('');      // leave no data behind on the page
    if (p) { setState('wait'); run(p); } else setState((was) => (wrong || was === 'denied' ? 'denied' : 'out'));
  }, [run]);
  useEffect(() => onPerson(open), [open]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); main.current?.focus({ preventScroll: true }); }, [view]);
  const newest = d.notes?.[0]?.at || 0;
  useEffect(() => { if (view === 'messages' && newest) try { localStorage.setItem(READ, String(newest)); } catch { /* the badge stays */ } return () => { if (view === 'messages') setRead(lastRead()); }; }, [view, newest]);
  const enter = () => { setNote(''); setState('out'); signIn().catch((e) => { if (!/closed-by-user|cancelled-popup/.test(e?.code)) setNote(e?.code === 'auth/popup-blocked' ? 'The browser blocked the sign-in window. Allow it and try again.' : 'Sign-in did not work. Please try again.'); }); };

  if (window.top !== window.self) return null;                                                  // never inside another site's frame
  if (state !== 'in') return (
    <main id="main" className="ad-gate"><Ember size="lg" mood="happy" /><h1>Admin</h1>
      <p role="status">{state === 'wait' ? 'Opening…' : state === 'denied' ? 'This account can’t open the dashboard.' : state === 'error' ? 'Could not load. Check your internet and try again.' : 'Only for the admin account.'}</p>
      {(state === 'out' || state === 'denied') && <button type="button" className="btn btn-solid" onClick={enter}>{state === 'denied' ? 'Use another account' : 'Sign in with Google'}</button>}
      {state === 'error' && who && <button type="button" className="btn btn-solid" onClick={() => { setState('wait'); run(who); }}>Try again</button>}
      {state === 'out' && import.meta.env.DEV && <button type="button" className="btn" onClick={() => open({ email: 'practice admin', token: async () => 'mentor' })}>Practice sign-in</button>}
      <p className="ad-n" role="alert">{note}</p><a href="#/">Back to the app</a>
    </main>
  );
  const fresh = d.notes?.filter((n) => n.at > read).length || 0, out = () => { leaveMentor(); open(null); };
  return (
    <div className="ad">
      <nav className="ad-nav" aria-label="Dashboard"><a className="ad-b" href="#/" aria-label="Binary Star, open the app">{Icon.brand}<b>Binary Star</b></a>
        {(Object.keys(VIEWS) as View[]).map((k) => <a key={k} href={'#/admin/' + k} aria-current={k === view ? 'page' : undefined}>{VIEWS[k][1]}<span>{VIEWS[k][0]}</span>{k === 'messages' && fresh > 0 && <i aria-label={fresh + ' new'}>{fresh}</i>}</a>)}</nav>
      <main id="main" ref={main} tabIndex={-1} className="ad-m">
        <header className="ad-h"><div><h1>{VIEWS[view][0]}</h1><p role="status">{note || (busy ? 'Refreshing…' : 'Updated ' + ago(d.at))}</p></div>
          <div><button type="button" className="ico-b" aria-label="Refresh" title="Refresh" disabled={busy} onClick={() => run(who!)}>{Icon.again}</button><button type="button" className="ico-b" aria-label="Change colour" title="Change colour" onClick={() => setHues(true)}>{Icon.colour}</button><button type="button" className="txt" onClick={out}>Sign out</button></div></header>
        {hues && <HuesSheet onClose={() => setHues(false)} />}
        {view === 'overview' && <Overview d={d} fresh={fresh} />}
        {view === 'lessons' && <Lessons t={d.totals} busy={busy} zero={(ids) => run(who!, () => setZero(who!, ids))} />}
        {view === 'students' && <Students all={d.people} />}
        {view === 'messages' && <Messages notes={d.notes} since={read} />}
        {view === 'youtube' && <YouTube />}
      </main>
    </div>
  );
}

/* ---------- overview: what to do, then how it is going ---------- */
function Overview({ d, fresh }: { d: Data; fresh: number }) {
  const [range, setRange] = useState<'7' | '30' | '91'>('30'), t = d.totals || {}, S = d.people || [], at = useMemo(() => ticks(S), [S]), week = S.reduce((a, s) => a + s.week, 0), before = S.reduce((a, s) => a + s.before, 0), quiet = S.filter((s) => isQuiet(s)), all = overall(t), w = days(t);
  const todo: { act: string; text: string; why?: string; href: string; out?: boolean }[] = [
    ...(fresh ? [{ act: 'Read', text: many(fresh, 'new message'), href: '#/admin/messages' }] : []),
    ...tips(t).map((x) => ({ ...x, href: x.href || '#/admin/lessons', out: !!x.href })),
    ...(quiet.length ? [{ act: 'Say hello', text: many(quiet.length, 'student') + ' went quiet', why: 'They started, but were not here this week.', href: '#/admin/students?group=quiet' }] : [])
  ];
  return <div className="ad-g">
    {todo.length > 0 && <section className="ad-c wide ad-do"><h2>Do next</h2><ul>{todo.slice(0, 4).map((x) => <li key={x.act + x.text}><a href={x.href} {...(x.out ? { target: '_blank', rel: 'noopener' } : {})}><strong>{x.act}</strong><span>{x.text}</span>{x.why && <small>{x.why}</small>}</a></li>)}</ul></section>}
    <section className="ad-s wide"><h2>Website students</h2>{!d.people ? lost : <div className="ad-ts">
      <Tile label="Active this week" v={S.filter((s) => isActive(s)).length} note={'of ' + S.length} href="#/admin/students?group=active" />
      <Tile label="New this week" v={S.filter((s) => isNew(s)).length} href="#/admin/students?group=fresh" />
      <Tile label="Worksheets this week" v={week} note={week === before ? 'Same as last week' : `${Math.abs(week - before)} ${week > before ? 'more' : 'fewer'} than last week`} href="#/admin/students" />
      <Tile label="New messages" v={fresh} href="#/admin/messages" /></div>}</section>
    <section className="ad-s wide"><h2>App learners, anonymous</h2>{!d.totals ? lost : <div className="ad-ts two">
      <Tile label="Videos played to the end" v={all.finish ? all.finish.pct + '%' : '–'} note={all.finish ? `of ${all.finish.n} starts` : `Shows after ${MIN} starts`} href="#/admin/lessons" />
      <Tile label="Answers right first time" v={all.right ? all.right.pct + '%' : '–'} note={all.right ? `of ${all.right.n} answers` : `Shows after ${MIN} answers`} href="#/admin/lessons" /></div>}</section>
    {d.people && <Card title="Worksheets finished" about="Website students" tools={<Pick label="Time" on={range} set={setRange} options={[['7', 'Week'], ['30', 'Month'], ['91', '3 months']]} />}>{at.length ? <Columns label="Worksheets finished" unit="finished" data={range === '91' ? perWeek(at, 13) : perDay(at, +range)} /> : <Empty>Shows once a student finishes a worksheet.</Empty>}</Card>}
    {d.totals && <Card title="Busy days" about="App learners, all weeks together">{w.length ? <Columns label="App use by weekday" unit="Videos" second="Questions" data={w} /> : <Empty>Shows after {MIN} counts on one weekday.</Empty>}</Card>}
  </div>;
}

/* ---------- lessons: anonymous totals from the app ---------- */
const SORT = { video: [['low', 'Least finished'], ['high', 'Most finished'], ['many', 'Most played']], question: [['high', 'Most missed'], ['low', 'Easiest'], ['many', 'Most answered']] } as const;
function Lessons({ t, busy, zero }: { t: Totals | null; busy: boolean; zero: (ids: string[]) => void }) {
  const [hue, setHue] = useState(''), [kind, setKind] = useState<'video' | 'question'>('video'), [sort, setSort] = useState<string>('low'), [most, setMost] = useState(8), [open, setOpen] = useState<Course | null>(null);
  const r = useMemo(() => { if (!t) return null; const s = scope(hue), v = new Set(s.videos), q = new Set(s.questions); return { gone: missing(t), all: overall(t, hue), courses: courses(t, hue), lengths: lengths(t, hue), stops: stops(t).filter((x) => !hue || COURSES.find((c) => c.id === x.id)!.cat === hue), video: videos(t).filter((x) => v.has(x.id)), question: questions(t).filter((x) => q.has(x.id)) }; }, [t, hue]);
  if (!t || !r) return lost;
  const empty = r.gone.length === ALL_IDS.length, any = r.video.length + r.question.length + r.courses.length > 0, by = (x: Row, y: Row) => (sort === 'many' ? y.n - x.n : sort === 'low' ? x.pct - y.pct : y.pct - x.pct), rows = r[kind].slice().sort(by);
  return <>
    {r.gone.length > 0 && <Card title={empty ? 'Set up the totals' : 'New lessons to count'} about={empty ? 'One tap puts every total at zero. Counting starts after that.' : 'Add the new videos and questions to the totals.'}><button type="button" className="btn btn-solid" disabled={busy} onClick={() => zero(r.gone)}>{busy ? 'Working…' : empty ? 'Set up' : 'Add them'}</button></Card>}
    <Chips label="Subject" on={hue} set={(k) => { setHue(k); setMost(8); }} options={[['', 'All'], ...CATS.map((c) => [c.id, c.title] as const)]} />
    {!any ? <Card title="Not enough yet"><Empty>{COUNTING ? `A result shows once it has been counted ${MIN} times, from learners who said yes.` : 'Counting is switched off in the app.'}</Empty></Card> : <div className="ad-g">
      <Card title="Courses" about="Tap one to see it session by session." wide><table className="ad-tb"><thead><tr><th scope="col">Course</th><th scope="col">Videos finished</th><th scope="col">Right first time</th></tr></thead><tbody>{r.courses.map((x) => <tr key={x.c.id} data-hue={x.c.cat}><th scope="row"><button type="button" onClick={() => setOpen(x.c)}>{x.c.title}</button></th>{[x.finish, x.right].map((y, i) => <td key={i}>{y ? <><b>{y.pct}%</b><i className="rw-m" aria-hidden="true"><i style={{ width: y.pct + '%' }} /></i></> : <span className="ad-x">Not enough yet</span>}</td>)}</tr>)}</tbody></table></Card>
      {r.lengths.length > 0 && <Card title="Does length matter?" about="Videos played to the end"><Rows rows={r.lengths.map((x) => ({ key: x.name, name: x.name, pct: x.pct, value: x.pct + '%' }))} /></Card>}
      {r.stops.length > 0 && <Card title="Where people stop" about="Do not start the next session"><Rows rows={r.stops.slice(0, 5).map((x) => ({ key: x.id, name: x.text, note: x.note, pct: x.pct, value: x.pct + '%', onPick: () => setOpen(COURSES.find((c) => c.id === x.id)!) }))} /></Card>}
      <Card title={kind === 'video' ? 'Videos' : 'Questions'} about={kind === 'video' ? 'Played to the end' : 'Missed on the first try'} wide tools={<div className="ad-tl"><Pick label="Show" on={kind} set={(k) => { setKind(k); setSort(SORT[k][0][0]); setMost(8); }} options={[['video', 'Videos'], ['question', 'Questions']]} /><label><span className="sr">Order</span><select value={sort} onChange={(e) => setSort(e.target.value)}>{SORT[kind].map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select></label></div>}>
        {rows.length ? <Rows rows={rows.slice(0, most).map((x) => ({ key: x.id, name: x.text, note: `${x.note} · counted ${x.n} times`, pct: x.pct, value: x.pct + '%', href: x.href }))} /> : <Empty>Shows after {MIN} counts.</Empty>}
        {rows.length > most && <button type="button" className="btn ad-more" onClick={() => setMost(most + 20)}>Show more</button>}</Card>
    </div>}
    {any && <p className="ad-n">Small differences can be chance. Trust a result more as its count grows.</p>}
    {!empty && <p className="ad-foot">{any && <button type="button" className="txt" onClick={() => save('lessons', csv(t))}>Download</button>}<button type="button" className="txt" disabled={busy} onClick={() => { if (confirm('Put every total back to zero? The counts so far are lost.')) zero(ALL_IDS); }}>Start a fresh count</button></p>}
    {open && <Journey t={t} c={open} onClose={() => setOpen(null)} />}
  </>;
}
function Journey({ t, c, onClose }: { t: Totals; c: Course; onClose: () => void }) {
  const J = journey(t, c), worst = J.reduce((a, x, i) => (x.lost > (J[a]?.lost || 0) ? i : a), -1), [at, setAt] = useState(Math.max(0, worst)), s = J[at], pct = (n: number | null) => (n === null ? '–' : n + '%');
  return <Modal className="ad-sh" label={c.title} onClose={onClose}><div data-hue={c.cat}><header><h2>{c.title}</h2><button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button></header>
    <p className="ad-n">Who starts each session, against the busiest one.</p>
    <Columns label={'Sessions of ' + c.title} unit="%" max={100} onPick={setAt} data={J.map((x, i) => ({ name: String(i + 1), full: `${i + 1}. ${x.title}`, n: x.start ?? 0, none: x.start === null, mark: i === at }))} />
    <label className="ad-se"><span className="sr">Session</span><select value={at} onChange={(e) => setAt(+e.target.value)}>{J.map((x, i) => <option key={x.id} value={i}>{i + 1}. {x.title}</option>)}</select></label>
    <div className="ad-ts three"><Tile label="Finish the video" v={pct(s.finish)} href={linkTo(s.id) || '#/admin/lessons'} /><Tile label="Right first time" v={pct(s.right)} href={linkTo(s.id) || '#/admin/lessons'} /><Tile label="Stop after it" v={s.start === null ? '–' : s.lost + '%'} href={linkTo(s.id) || '#/admin/lessons'} /></div>
    <a className="btn btn-solid" href={linkTo(s.id)} target="_blank" rel="noopener">{Icon.play}Open this session</a></div></Modal>;
}

/* ---------- students: people with an account on the website ---------- */
const ORDER: Record<string, [string, (a: Student, b: Student) => number]> = { seen: ['Last here', (a, b) => b.seen - a.seen], most: ['Most done', (a, b) => b.n - a.n], least: ['Least done', (a, b) => a.n - b.n], name: ['Name', (a, b) => a.name.localeCompare(b.name)] };
function Students({ all }: { all: Student[] | null }) {
  const want = new URLSearchParams(location.hash.split('?')[1]).get('group') || '', [group, setGroup] = useState(want in GROUPS ? want : 'all'), [q, setQ] = useState(''), [order, setOrder] = useState('seen'), [most, setMost] = useState(20), [uid, setUid] = useState(''), [k, setK] = useState(CLASSES[0].key), list = useRef<HTMLDivElement>(null);
  const S = all || [], joined = useMemo(() => perWeek(S.map((s) => s.joined), 12), [S]), when = useMemo(() => whenDone(S), [S]), c = CLASSES.find((x) => x.key === k)!, sheets = sheetsOf(S, c);
  useEffect(() => { if (want) list.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); }, [want]);
  if (!all) return lost;
  if (!S.length) return <Card title="No students yet"><Empty>People who sign in on the website show here.</Empty></Card>;
  const seek = q.trim().toLowerCase(), rows = S.filter((s) => GROUPS[group][1](s) && (!seek || (s.name + ' ' + s.email).toLowerCase().includes(seek))).sort(ORDER[order][1]), one = S.find((s) => s.uid === uid), seen = lastSeen(S), total = CLASSES.reduce((a, x) => a + x.sheets.length, 0);
  return <><div className="ad-g">
    <Card title="Last here"><Rows rows={seen.map((x) => ({ key: x.name, name: x.name, pct: (100 * x.n) / S.length, value: String(x.n) }))} /></Card>
    <Card title="Joined" about="New accounts by week"><Columns label="New accounts by week" unit="joined" data={joined} /></Card>
    <Card title="When they practice" about="Worksheets by weekday and time">{when.flat().some(Boolean) ? <Heat days={when} times={TIMES} unit="finished" /> : <Empty>Shows once a worksheet is finished.</Empty>}</Card>
    <Card title="How far they get" about="Who finished each worksheet, in course order" tools={<Pick label="Class" on={k} set={setK} options={CLASSES.map((x) => [x.key, x.key === 'cv' ? 'Vision' : x.name] as const)} />}>{sheets.all ? <Columns label={'Worksheets in ' + c.name} unit={'of ' + sheets.all} data={sheets.rows.map((x, i) => ({ name: String(i + 1), full: `${i + 1}. ${x.title}`, n: x.n }))} max={sheets.all} /> : <Empty>Nobody has started this class yet.</Empty>}</Card>
    </div>
    <div ref={list} className="ad-l"><Card title="Everyone" tools={<button type="button" className="ico-b" aria-label="Download the list" title="Download the list" onClick={() => save('students', studentsCsv(S))}>{Icon.download}</button>}>
      <div className="ad-tl"><input type="search" aria-label="Search students" placeholder="Search" value={q} onChange={(e) => { setQ(e.target.value); setMost(20); }} /><label><span className="sr">Order</span><select value={order} onChange={(e) => setOrder(e.target.value)}>{Object.entries(ORDER).map(([x, [name]]) => <option key={x} value={x}>{name}</option>)}</select></label></div>
      <Chips label="Group" on={group} set={(x) => { setGroup(x); setMost(20); }} options={Object.entries(GROUPS).map(([x, [name, is]]) => [x, name, S.filter(is).length] as const)} />
      {rows.length ? <Rows rows={rows.slice(0, most).map((s) => ({ key: s.uid, name: s.name, note: s.seen ? 'Here ' + ago(s.seen) : 'Not seen yet', pct: (100 * s.n) / total, value: String(s.n), onPick: () => setUid(s.uid) }))} /> : <Empty>Nobody matches.</Empty>}
      {rows.length > most && <button type="button" className="btn ad-more" onClick={() => setMost(most + 40)}>Show more</button>}</Card></div>
    {one && <Modal className="ad-sh" label={one.name} onClose={() => setUid('')}><header><div><h2>{one.name}</h2><p className="ad-n">{one.email || 'No email'}</p></div><button type="button" className="ico-b" aria-label="Close" onClick={() => setUid('')}>{Icon.close}</button></header>
      <dl className="ad-dl"><div><dt>Joined</dt><dd>{ago(one.joined)}</dd></div><div><dt>Last here</dt><dd>{ago(one.seen)}</dd></div><div><dt>This week</dt><dd>{one.week}</dd></div><div><dt>Likes</dt><dd>{one.likes}</dd></div></dl>
      <Rows rows={CLASSES.map((x) => { const n = inClass(one, x); return { key: x.key, name: x.name, pct: (100 * n) / x.sheets.length, value: `${n} of ${x.sheets.length}` }; })} />
      {one.n > 0 && <><h3>Worksheets by week</h3><Columns label={'Worksheets by week, ' + one.name} unit="finished" data={perWeek(Object.values(one.done), 12)} /><h3>Latest</h3><ul className="ad-la">{Object.entries(one.done).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, t]) => <li key={id}><span>{titleOf(id)}</span><small>{ago(t)}</small></li>)}</ul></>}
      {one.email && <a className="btn btn-solid" href={draft(one)}>{one.week ? 'Write a cheer' : 'Write a nudge'}</a>}</Modal>}
  </>;
}

/* ---------- messages and comments from the website ---------- */
function Messages({ notes, since }: { notes: Note[] | null; since: number }) {
  const [topic, setTopic] = useState(''), [most, setMost] = useState(20);
  if (!notes) return lost;
  const names = [...new Set(notes.map((n) => n.topic).filter(Boolean))], rows = notes.filter((n) => !topic || n.topic === topic);
  if (!notes.length) return <Card title="Nothing yet"><Empty>Messages and comments from the website show here.</Empty></Card>;
  return <><Chips label="Topic" on={topic} set={setTopic} options={[['', 'All', notes.length], ...names.map((n) => [n, n === 'Comment' ? 'Comments' : n, notes.filter((x) => x.topic === n).length] as const)]} />
    <div className="ad-ms">{rows.slice(0, most).map((n) => <article key={n.topic + n.id} className="ad-c"><header><div><h2>{n.name || 'No name'}</h2><p>{n.topic}{n.vid && lectureName(n.vid)} · {ago(n.at)}</p></div>{n.at > since && <b className="ad-new">New</b>}</header><p className="ad-tx">{n.text}</p>{n.email && <a className="btn" href={`mailto:${encodeURIComponent(n.email)}?subject=${encodeURIComponent(`Re: your ${n.topic.toLowerCase()} on Binary Star`)}`}>Reply</a>}</article>)}</div>
    {rows.length > most && <button type="button" className="btn ad-more" onClick={() => setMost(most + 20)}>Show more</button>}</>;
}
const lectureName = (v: string) => { try { return ' on ' + lecture(v).title; } catch { return ''; } };

/* ---------- YouTube's own public numbers, always on their own ---------- */
function YouTube() {
  const live = useLive(), [kind, setKind] = useState<'likes' | 'count'>('likes');
  if (!live) return <Card title="Not connected yet"><Empty>Likes and comments show here once the YouTube key is saved on your Mac.</Empty></Card>;
  const rows = Object.entries(live[kind]).filter(([v, n]) => n > 0 && lectureTitle(v)).sort((a, b) => b[1] - a[1]).slice(0, 10), top = rows[0]?.[1] || 1, said = Object.entries(live.comments).flatMap(([v, list]) => list.map((c) => ({ v, c }))).sort((a, b) => b.c[3] - a.c[3]).slice(0, 10);
  return <><div className="ad-g">
    <Card title="Top videos" about="On YouTube" tools={<Pick label="Show" on={kind} set={setKind} options={[['likes', 'Likes'], ['count', 'Comments']]} />}>{rows.length ? <Rows rows={rows.map(([v, n]) => ({ key: v, name: lectureTitle(v), note: isReel(v) ? 'Short' : 'Lecture', pct: (100 * n) / top, value: n.toLocaleString('en-IN'), href: onYouTube(v) }))} /> : <Empty>None yet.</Empty>}</Card>
    <Card title="Latest comments" about="On YouTube">{said.length ? <ul className="ad-la cm">{said.map(({ v, c }) => <li key={c[0]}><a href={onYouTube(v, c[0])} target="_blank" rel="noopener"><strong>{c[1]}</strong><span>{c[2]}</span><small>{lectureTitle(v)} · {ago(c[3])}</small></a></li>)}</ul> : <Empty>None yet.</Empty>}</Card>
  </div><p className="ad-n">Public numbers from YouTube, {ago(live.at)}.</p></>;
}
const lectureTitle = (v: string) => { try { return lecture(v).title; } catch { return ''; } };
