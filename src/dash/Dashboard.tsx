import { PAID_PRACTICE } from '../config';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { ClassSheet } from '../data/content';
import { leave, setPlan } from '../lib/actions';
import { go, useKept } from '../lib/router';
import { DB, update, useDB, User } from '../lib/store';
import { ago, many } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Modal } from '../ui/Modal';
import { Icon as AppIcon } from '../ui/icons';
import { activity, axis, byModule, Class, classOf, courseByKey, csvText, Day, draft, FILTERS, finishers, isActive, isQuiet, percent, Student } from './data';
import { addSample, hasSample, removeSample } from './sample';

const VIEWS = ['home', 'students', 'worksheets', 'lectures', 'messages'] as const;
type View = (typeof VIEWS)[number];
const DRAW: Record<string, ReactNode> = {
  home: AppIcon.home.props.children, lectures: AppIcon.lectures.props.children, worksheets: AppIcon.worksheets.props.children,
  students: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 19.5c.6-3.6 3.200-5.500 6.500-5.500s5.900 1.900 6.500 5.500M16 5a3.300 3.300 0 0 1 0 6.200M18 14.500c1.900.7 3.100 2.300 3.500 5" /></>,
  messages: <path d="M12 4c5 0 8.800 3.300 8.800 7.600S17 19.200 12 19.200c-1 0-2-.1-2.900-.4L5 20.800l.6-3.700c-1.500-1.400-2.400-3.300-2.400-5.500C3.200 7.300 7 4 12 4z" />,
  search: <><circle cx="11" cy="11" r="6.500" /><path d="m16 16 4.500 4.500" /></>, download: <path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M5 19.500h14" />, close: <path d="m6 6 12 12M18 6 6 18" />, chev: <path d="m9.500 6 6 6-6 6" />
};
const I = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" aria-hidden="true">{DRAW[n]}</svg>;
const Av = ({ name }: { name: string }) => <span className="d-av" aria-hidden="true">{(name.trim()[0] || '?').toUpperCase()}</span>;
const Meter = ({ p }: { p: number }) => <span className="d-meter" aria-hidden="true"><i style={{ width: p + '%' }} /></span>;
const Mail = ({ s, c, kind }: { s: Student; c: Class; kind: 'cheer' | 'nudge' }) => (s.email ? <a className={'d-btn d-btn-' + kind} href={draft(s, c, kind)} aria-label={(kind === 'cheer' ? 'Write a cheer to ' : 'Write a nudge to ') + s.name}>{kind === 'cheer' ? 'Cheer' : 'Nudge'}</a> : null);

export default function Dashboard({ me, parts }: { me: User; parts: string[] }) {
  const db = useDB(), app = useApp(), course = courseByKey(parts[0]), view: View = VIEWS.find((v) => v === parts[1]) || 'home', c = classOf(db, course), main = useRef<HTMLElement>(null);
  const [menu, setMenu] = useState(false), [sheet, setSheet] = useState<{ student?: string; ws?: string } | null>(null), [toast, setToast] = useState('');
  const [filter, setFilter] = useKept('d-filter', 'all'), [q, setQ] = useKept('d-q', '');
  const uids = new Set(c.students.map((s) => s.uid)), msgs = db.messages.filter((m) => uids.has(m.uid)).sort((a, b) => b.at - a.at), read = db.read[course.key] || 0, unread = view === 'messages' ? 0 : msgs.filter((m) => m.at > read).length;
  const open = (v: View, f?: string) => { if (f) { setFilter(f); setQ(''); } go(`/class/${course.key}/${v}`); };
  useEffect(() => { window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); setSheet(null); }, [view, course.key]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest('.d-auth')) setMenu(false); };
    addEventListener('click', f); addEventListener('keydown', f);
    return () => { removeEventListener('click', f); removeEventListener('keydown', f); };
  }, [menu]);

  if (me.role !== 'mentor') return <div className="gate"><main className="gate-card"><h1 className="gate-title">For the mentor</h1><p className="gate-lede">You are here as {me.name}. The class dashboard opens from the mentor’s profile.</p><p><a className="btn btn-solid" href="#/">Back to Home</a></p></main></div>;
  const show = { student: (uid: string) => setSheet({ student: uid }), ws: (id: string) => setSheet({ ws: id }) };
  const sample = hasSample(db);
  function exportCsv() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csvText(c)], { type: 'text/csv;charset=utf-8' }));
    a.download = `class-progress-${course.key}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setToast('Saved as a CSV file');
  }
  return (
    <div className="dash">
      <div className="d-app">
        <button type="button" className="d-skip" onClick={() => main.current?.focus()}>Skip to content</button>
        <header className="d-top">
          <a className="d-brand" href="#/" aria-label="Binary Star, open the course site"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="13" r="6" /><circle cx="22.500" cy="21" r="4" opacity=".7" /></svg><span>Binary Star</span></a>
          <div className="d-seg" role="group" aria-label="Course">{(['cv', 'aiml'] as const).map((k) => <button type="button" key={k} aria-pressed={course.key === k} aria-label={courseByKey(k).name} onClick={() => { setQ(''); setFilter('all'); go(`/class/${k}/${view}`, true); }}>{courseByKey(k).short}</button>)}</div>
          <div className="d-top-r"><button type="button" className="d-ico-b" aria-label="Change colour" onClick={app.pickColour}>{AppIcon.colour}</button>
            <div className="d-auth"><button type="button" className="d-me" aria-label="Account" aria-expanded={menu} onClick={() => setMenu(!menu)}><Av name={me.name} /></button>
              {menu && <div className="d-menu"><p>{me.name}<br /><small>Everything is saved in this browser</small></p>
                <button type="button" className="d-btn d-btn-wide" onClick={() => { (sample ? removeSample : addSample)(); setMenu(false); setToast(sample ? 'Sample class removed' : 'Sample class added'); }}>{sample ? 'Remove sample class' : 'Add a sample class'}</button>
                <button type="button" className="d-btn d-btn-plain d-btn-wide" onClick={() => { leave(); go('/'); }}>Switch person</button></div>}</div></div>
        </header>
        <nav className="d-nav" aria-label="Dashboard">{VIEWS.map((v) => <a key={v} href={`#/class/${course.key}/${v}`} aria-current={v === view ? 'page' : undefined}><I n={v} /><span>{v[0].toUpperCase() + v.slice(1)}</span>{v === 'messages' && unread > 0 && <b className="d-badge" aria-label={unread + ' new'}>{unread > 99 ? '99+' : unread}</b>}</a>)}</nav>
        <main id="main" ref={main} tabIndex={-1} className={'d-main' + (view === 'home' ? ' d-two' : '')} key={course.key + view}>
          {sample && <p className="d-card d-note d-full"><span>Showing a made-up sample class.</span><button type="button" className="d-link" onClick={() => { removeSample(); setToast('Sample class removed'); }}>Remove it</button></p>}
          {view === 'home' && <Home c={c} open={open} show={show} />}
          {view === 'students' && <Students c={c} filter={filter} setFilter={setFilter} q={q} setQ={setQ} show={show} onCsv={exportCsv} />}
          {view === 'worksheets' && <Sheets c={c} show={show} />}
          {view === 'lectures' && <LectureStats c={c} db={db} />}
          {view === 'messages' && <Messages key={course.key} msgs={msgs} read={read} course={course.key} />}
        </main>
      </div>
      {sheet && <Modal className="d-sheet" label="Details" onClose={() => setSheet(null)}>{sheet.student ? <StudentSheet key={sheet.student} c={c} db={db} uid={sheet.student} onClose={() => setSheet(null)} /> : <WorksheetSheet c={c} id={sheet.ws!} show={show} onClose={() => setSheet(null)} />}</Modal>}
      <div className={'d-toast' + (toast ? ' d-on' : '')} role="status">{toast}</div>
    </div>
  );
}
type Show = { student: (uid: string) => void; ws: (id: string) => void };

/* ---------- home ---------- */
function Home({ c, open, show }: { c: Class; open: (v: View, f?: string) => void; show: Show }) {
  const S = c.students, week = S.reduce((a, s) => a + s.week, 0), ticks = S.reduce((a, s) => a + s.n, 0);
  const stars = S.filter((s) => s.week > 0).sort((a, b) => b.week - a.week || b.lastDone - a.lastDone), calm = S.filter((s) => isQuiet(s, c.total)).sort((a, b) => b.seen - a.seen);
  const kpi = (v: ReactNode, label: string, to: View, f?: string) => <button type="button" className="d-kpi" onClick={() => open(to, f)}><strong>{v}</strong><span>{label}</span></button>;
  const row = (s: Student, sub: string, kind: 'cheer' | 'nudge') => <li className="d-row" key={s.uid}><button type="button" className="d-person" onClick={() => show.student(s.uid)}><Av name={s.name} /><span><strong className="d-nm">{s.name}</strong><small>{sub}</small></span></button><Mail s={s} c={c} kind={kind} /></li>;
  return (
    <>
      <section className="d-hello d-full"><div><h1>{!S.length ? `No ${c.course.name} students yet` : week ? <><b>{week}</b> {week === 1 ? 'worksheet' : 'worksheets'} smashed this week</> : 'A quiet week so far'}</h1>
        <p className="d-muted">{S.length ? c.course.name : 'Students who use this browser show up here.'}</p>
        {!S.length && <p style={{ marginTop: 14 }}><button type="button" className="d-btn d-btn-primary" onClick={addSample}>Try it with a sample class</button></p>}</div><img src="./ember.svg" width="104" height="104" alt="" /></section>
      <section className="d-kpis d-full" aria-label="Summary">{kpi(S.length, 'Students', 'students', 'all')}{kpi(S.filter(isActive).length, 'Active this week', 'students', 'active')}{kpi(S.filter((s) => s.n >= c.total).length, 'Finished all ' + c.total, 'students', 'finished')}{kpi(S.length ? (ticks / S.length).toFixed(1) : 0, 'Average done', 'worksheets')}</section>
      {PAID_PRACTICE && S.some((s) => s.u.asked) && <section className="d-card d-full"><div className="d-card-h"><h2>Asked for Full practice</h2></div><ul className="d-rows">{S.filter((s) => s.u.asked).map((s) => <li className="d-row" key={s.uid}><button type="button" className="d-person" onClick={() => show.student(s.uid)}><Av name={s.name} /><span><strong className="d-nm">{s.name}</strong><small>{ago(s.u.asked)}</small></span></button><button type="button" className="d-btn d-btn-cheer" aria-label={'Open Full practice for ' + s.name} onClick={() => setPlan(s.uid, true)}>Open</button></li>)}</ul></section>}
      <Chart c={c} />
      <section className="d-card"><div className="d-card-h"><h2>Celebrate</h2>{stars.length > 3 && <button type="button" className="d-link" onClick={() => open('students', 'done7')}>See all</button>}</div>
        {stars.length ? <ul className="d-rows">{stars.slice(0, 3).map((s) => row(s, s.week + ' this week', 'cheer'))}</ul> : <p className="d-empty">Wins will show up here as students finish worksheets.</p>}</section>
      <section className="d-card"><div className="d-card-h"><h2>Nudge</h2>{calm.length > 3 && <button type="button" className="d-link" onClick={() => open('students', 'quiet')}>See all</button>}</div>
        {calm.length ? <ul className="d-rows">{calm.slice(0, 3).map((s) => row(s, 'Last here ' + ago(s.seen), 'nudge'))}</ul> : <p className="d-empty">{S.length ? 'Everyone has been here this week.' : 'Nobody here yet.'}</p>}</section>
    </>
  );
}
const dayName = (d: Date, long?: boolean) => d.toLocaleDateString(undefined, long ? { weekday: 'long', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });
const dayText = (o: Day) => `${dayName(o.date, true)}: ${o.n ? many(o.n, 'worksheet') + ' by ' + many(o.who, 'student') : 'nothing finished'}`;
function Chart({ c }: { c: Class }) {
  const [range, setRange] = useKept('d-range', 7), [bar, setBar] = useState(-1), [over, setOver] = useState(-1), days = activity(c, range), { top, lines } = axis(Math.max(...days.map((d) => d.n))), at = days[over >= 0 ? over : bar];
  return (
    <section className="d-card d-full"><div className="d-card-h"><h2>Activity</h2><div className="d-seg" role="group" aria-label="Time range">{([[7, 'Week'], [30, 'Month']] as const).map(([n, t]) => <button type="button" key={n} aria-pressed={range === n} onClick={() => { setRange(n); setBar(-1); setOver(-1); }}>{t}</button>)}</div></div>
      <div id="chart"><div className="d-plot" role="group" aria-label="Worksheets finished per day">
        {lines.map((v) => <div className="d-grid" key={v} style={{ bottom: (100 * v) / top + '%' }}><span>{v}</span></div>)}
        {days.map((o, i) => <button type="button" className="d-bar" key={i} aria-pressed={bar === i} aria-label={dayText(o)} onClick={() => setBar(bar === i ? -1 : i)} onMouseEnter={() => setOver(i)} onMouseLeave={() => setOver(-1)} onFocus={() => setOver(i)} onBlur={() => setOver(-1)}><i style={{ height: (100 * o.n) / top + '%' }} /></button>)}
      </div><div className="d-xaxis" aria-hidden="true"><span>{dayName(days[0].date)}</span><span>{dayName(days[days.length >> 1].date)}</span><span>Today</span></div>
        <p className="d-readout">{at ? dayText(at) : `${many(days.reduce((a, o) => a + o.n, 0), 'worksheet')} in ${range} days`}</p></div></section>
  );
}

/* ---------- students ---------- */
const SORTS: Record<string, [string, (a: Student, b: Student) => number]> = { done: ['Most done', () => 0], least: ['Least done', (a, b) => a.n - b.n], recent: ['Recently active', (a, b) => b.seen - a.seen], name: ['Name A to Z', (a, b) => a.name.localeCompare(b.name)] };
function Students({ c, filter, setFilter, q, setQ, show, onCsv }: { c: Class; filter: string; setFilter: (f: string) => void; q: string; setQ: (q: string) => void; show: Show; onCsv: () => void }) {
  const [sort, setSort] = useKept('d-sort', 'done'), [limit, setLimit] = useState(40), chips = useRef<HTMLDivElement>(null), t = q.toLowerCase().trim();
  const list = c.students.filter((s) => FILTERS[filter][1](s, c.total) && (!t || `${s.name} ${s.email}`.toLowerCase().includes(t))).sort(SORTS[sort][1]);
  useEffect(() => { const el = chips.current, on = el?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (el && on) el.scrollLeft = on.offsetLeft - el.offsetLeft - 12; }, [filter]);
  return (
    <>
      <div className="d-page-h"><h1>Students</h1><button type="button" className="d-ico" aria-label="Export CSV" onClick={onCsv}><I n="download" /></button></div>
      <section className="d-card"><div className="d-tools"><label className="d-search"><span className="sr">Search students</span><I n="search" /><input type="search" placeholder="Search" autoComplete="off" enterKeyHint="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(40); }} /></label>
        <label><span className="sr">Sort by</span><select className="d-select" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(SORTS).map(([k, [name]]) => <option key={k} value={k}>{name}</option>)}</select></label></div>
        <div className="d-chips" role="group" aria-label="Filter students" ref={chips}>{Object.entries(FILTERS).map(([k, [name, test]]) => <button type="button" className="d-chip" key={k} aria-pressed={filter === k} onClick={() => { setFilter(k); setLimit(40); }}>{name} {c.students.filter((s) => test(s, c.total)).length}</button>)}</div>
        <div style={{ marginTop: 10 }}>
          {list.length ? <ul className="d-rows">{list.slice(0, limit).map((s) => <li key={s.uid}><button type="button" className="d-row" onClick={() => show.student(s.uid)}><Av name={s.name} /><span className="d-grow"><strong className="d-nm">{s.name}</strong><small>{s.n >= c.total ? 'Finished everything' : 'Active ' + ago(s.seen)}</small><Meter p={percent(s.n, c.total)} /></span><span className="d-num">{s.n}/{c.total}</span></button></li>)}</ul>
            : <p className="d-empty">{c.students.length ? 'No students match. Try another filter or name.' : 'No students yet.'}</p>}
          {list.length > limit && <button type="button" className="d-btn d-btn-wide" onClick={() => setLimit(limit + 40)}>Show more ({list.length - limit})</button>}
        </div></section>
    </>
  );
}

/* ---------- worksheets ---------- */
function Sheets({ c, show }: { c: Class; show: Show }) {
  const [sort, setSort] = useKept('d-ws-sort', 'course'), [open, setOpen] = useKept<number[]>('d-mods-' + c.course.key, [1]), S = c.students.length, count = (w: ClassSheet) => finishers(c, w).length;
  const row = (w: ClassSheet) => <li key={w.id}><button type="button" className="d-row" onClick={() => show.ws(w.id)}><span className="d-no">{w.no}</span><span className="d-grow"><strong>{w.title}</strong><Meter p={percent(count(w), S)} /></span><span className="d-num">{count(w)}/{S}</span></button></li>;
  return (
    <>
      <div className="d-page-h"><h1>Worksheets</h1><label><span className="sr">Order</span><select className="d-select" value={sort} onChange={(e) => setSort(e.target.value)}><option value="course">Course order</option><option value="most">Most done</option><option value="least">Least done</option></select></label></div>
      {sort !== 'course' ? <section className="d-card"><ul className="d-rows">{c.course.sheets.slice().sort((a, b) => (sort === 'most' ? -1 : 1) * (count(a) - count(b))).map(row)}</ul></section>
        : byModule(c.course).map((m) => { const on = open.includes(m.no); return (
          <details className="d-card d-mod" key={m.no} open={on}><summary onClick={(e) => { e.preventDefault(); setOpen(on ? open.filter((x) => x !== m.no) : [...open, m.no]); }}><div><h2>{m.title}</h2><small>{many(m.sheets.length, 'worksheet')} · {percent(m.sheets.reduce((a, w) => a + count(w), 0), S * m.sheets.length)}% done</small></div><I n="chev" /></summary>{on && <ul className="d-rows">{m.sheets.map(row)}</ul>}</details>
        ); })}
    </>
  );
}

/* ---------- lectures: likes and quiz results ---------- */
function LectureStats({ c, db }: { c: Class; db: DB }) {
  const [tab, setTab] = useKept<'quizzes' | 'likes'>('d-lec', 'quizzes'), uids = new Set(c.students.map((s) => s.uid)), likes = new Map<string, number>(), quizzes = new Map<string, { n: number; ok: number; all: number }>(), missed = new Map<string, { q: string; n: number }>();
  c.students.forEach((s) => Object.keys(s.u.reacts).forEach((k) => { const id = k.slice(2); if (k.startsWith('v_') && c.videoTitle(id)) likes.set(id, (likes.get(id) || 0) + 1); }));
  db.results.filter((r) => uids.has(r.uid)).forEach((r) => {
    const x = quizzes.get(r.quiz) || { n: 0, ok: 0, all: 0 };
    quizzes.set(r.quiz, { n: x.n + 1, ok: x.ok + r.answers.filter((a) => a.ok).length, all: x.all + r.answers.length });
    r.answers.filter((a) => !a.ok).forEach((a) => missed.set(a.id, { q: a.q, n: (missed.get(a.id)?.n || 0) + 1 }));
  });
  const liked = [...likes].sort((a, b) => b[1] - a[1]), taken = [...quizzes].sort((a, b) => b[1].n - a[1].n), hard = [...missed.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  return (
    <>
      <div className="d-page-h"><h1>Lectures</h1><div className="d-seg" role="group" aria-label="Show">{([['quizzes', 'Quizzes'], ['likes', 'Likes']] as const).map(([k, t]) => <button type="button" key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div></div>
      {tab === 'likes' ? (
        <section className="d-card"><div className="d-card-h"><p className="d-muted">{many(liked.reduce((a, x) => a + x[1], 0), 'like')} · {c.students.filter((s) => s.sub).length} subscribed</p></div>
          {liked.length ? <ol className="d-rows">{liked.map(([id, n]) => <li key={id}><a className="d-row" style={{ color: 'inherit', textDecoration: 'none' }} target="_blank" rel="noopener" href={'https://youtu.be/' + encodeURIComponent(id)}><span className="d-grow"><strong>{c.videoTitle(id)}</strong><Meter p={percent(n, liked[0][1])} /></span><span className="d-num"><span className="sr">Likes: </span>{n}</span></a></li>)}</ol> : <p className="d-empty">No likes yet.</p>}</section>
      ) : !taken.length ? <p className="d-card d-empty">No quiz results yet. They land here when a student finishes a quiz.</p> : (
        <>
          {hard.length > 0 && <section className="d-card"><div className="d-card-h"><h2>Worth another look</h2></div><p className="d-muted">Questions missed most on the first try.</p><ul className="d-rows">{hard.map((x) => <li className="d-row" key={x.q}><span className="d-grow"><strong>{x.q}</strong></span><span className="d-num"><span className="sr">Missed: </span>{x.n}</span></li>)}</ul></section>}
          <section className="d-card"><div className="d-card-h"><h2>Right on the first try</h2></div><ul className="d-rows">{taken.map(([name, x]) => <li className="d-row" key={name}><span className="d-grow"><strong>{name}</strong><small>Taken {many(x.n, 'time')}</small><Meter p={percent(x.ok, x.all)} /></span><span className="d-num">{percent(x.ok, x.all)}%</span></li>)}</ul></section>
        </>
      )}
    </>
  );
}

/* ---------- messages: opening the page marks them as read ---------- */
function Messages({ msgs, read, course }: { msgs: DB['messages']; read: number; course: string }) {
  const [since] = useState(read), newest = msgs[0]?.at || 0;
  useEffect(() => { if (newest > read) update((d) => { d.read[course] = Date.now(); }); }, [newest, read, course]);
  return (
    <>
      <div className="d-page-h"><h1>Messages</h1></div>
      {msgs.length ? msgs.map((m) => (
        <article className="d-card d-msg" key={m.id}><div className="d-msg-h"><Av name={m.name} /><div><strong>{m.name}</strong><small>{m.email && m.email + ' · '}{ago(m.at)}</small></div>{m.at > since && <span className="d-tag d-new">New</span>}</div><p>{m.text}</p>
          <div className="d-msg-f"><span className="d-tag">{m.topic}</span>{m.email && <a className="d-btn d-btn-soft" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: your ${m.topic.toLowerCase()} on 10-Minute Worksheets`)}`}>Reply</a>}</div></article>
      )) : <p className="d-card d-empty">No messages yet. Notes from the Contact page land here.</p>}
    </>
  );
}

/* ---------- details ---------- */
const Close = ({ onClick }: { onClick: () => void }) => <button type="button" className="d-ico" aria-label="Close" onClick={onClick}><I n="close" /></button>;
function StudentSheet({ c, db, uid, onClose }: { c: Class; db: DB; uid: string; onClose: () => void }) {
  const s = c.students.find((x) => x.uid === uid), [cell, setCell] = useState<ClassSheet | null>(null);
  if (!s) return null;
  const quizzes = db.results.filter((r) => r.uid === uid).sort((a, b) => b.at - a.at).slice(0, 5);
  return (
    <>
      <div className="d-sheet-h"><Av name={s.name} /><div><h2>{s.name}</h2><small>{s.email || 'No email'}</small></div><Close onClick={onClose} /></div>
      <div className="d-facts"><div><strong>{s.n}/{c.total}</strong><small>done</small></div><div><strong>{s.week}</strong><small>this week</small></div><div><strong>{s.likes}</strong><small>{s.sub ? 'likes, subscribed' : 'likes'}</small></div></div>
      <p className="d-muted">Last active {ago(s.seen)}{s.lastDone > 0 && ` · last finished a worksheet ${ago(s.lastDone)}`}</p>
      {s.email && <p style={{ marginTop: 12 }}><a className="d-btn d-btn-primary d-btn-wide" href={draft(s, c, s.week ? 'cheer' : 'nudge')}>{s.week ? 'Write a Cheer' : 'Write a Nudge'}</a></p>}
      {PAID_PRACTICE && <p className="d-plan"><span><strong>Full practice</strong><small>{s.u.plan ? 'Open since ' + new Date(s.u.plan).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : s.u.asked ? 'Asked ' + ago(s.u.asked) : 'Free half only'}</small></span><button type="button" className="d-btn" onClick={() => setPlan(s.uid, !s.u.plan)}>{s.u.plan ? 'Close it' : 'Open it'}</button></p>}
      <p className="d-readout" role="status">{cell && `${cell.no} ${cell.title}: ${s.u.done[cell.id] ? 'done ' + ago(s.u.done[cell.id]) : 'not done yet'}`}</p>
      {byModule(c.course).map((m) => <div key={m.no}><h3>{m.title}</h3><div className="d-cells">{m.sheets.map((w) => <button type="button" key={w.id} className={'d-cell' + (s.u.done[w.id] ? ' d-on' : '')} aria-pressed={cell?.id === w.id} aria-label={`${w.no} ${w.title}${s.u.done[w.id] ? ', done' : ', not done'}`} onClick={() => setCell(w)}>{w.no}</button>)}</div></div>)}
      <h3>Latest quizzes</h3>
      {quizzes.length ? quizzes.map((r) => <details className="d-qa" key={r.id}><summary>{r.quiz} · {r.answers.filter((a) => a.ok).length} of {r.answers.length} first try <small>{ago(r.at)}</small></summary><ul>{r.answers.map((a, i) => <li key={i}><strong>{a.ok ? 'Right' : 'Missed'}:</strong> {a.q} <small>Answered: {a.a}</small></li>)}</ul></details>) : <p className="d-muted">None yet.</p>}
    </>
  );
}
function WorksheetSheet({ c, id, show, onClose }: { c: Class; id: string; show: Show; onClose: () => void }) {
  const w = c.course.sheets.find((x) => x.id === id);
  if (!w) return null;
  const yes = finishers(c, w).sort((a, b) => b.u.done[id] - a.u.done[id]), no = c.students.filter((s) => !s.u.done[id]);
  const list = (a: Student[], sub: (s: Student) => string) => <ul className="d-rows">{a.map((s) => <li key={s.uid}><button type="button" className="d-row" onClick={() => show.student(s.uid)}><Av name={s.name} /><span className="d-grow"><strong className="d-nm">{s.name}</strong><small>{sub(s)}</small></span><I n="chev" /></button></li>)}</ul>;
  return (
    <>
      <div className="d-sheet-h"><div><h2>{w.no} {w.title}</h2><small>{yes.length} of {many(c.students.length, 'student')} finished</small></div><Close onClick={onClose} /></div>
      <h3>Finished ({yes.length})</h3>{yes.length ? list(yes, (s) => ago(s.u.done[id])) : <p className="d-muted">Nobody yet.</p>}
      <h3>Not yet ({no.length})</h3>{no.length ? list(no, (s) => `${s.n} of ${c.total} done`) : <p className="d-muted">{c.students.length ? 'Everyone has finished this one!' : 'No students yet.'}</p>}
    </>
  );
}
