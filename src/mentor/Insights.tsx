import { ReactNode, useCallback, useEffect, useState } from 'react';
import { COUNTING } from '../config';
import { Ember } from '../ui/Ember';
import { Denied, leaveMentor, onPerson, Person, readTotals, setZero, signIn } from './cloud';
import { ALL_IDS, csv, days, MIN, missing, questions, Row, stops, tips, Totals, videos } from './report';

type State = 'wait' | 'out' | 'denied' | 'error' | 'in';
const Meter = ({ pct }: { pct: number }) => <span className="in-m" aria-hidden="true"><i style={{ width: pct + '%' }} /></span>;

function List({ title, about, rows, unit }: { title: string; about: string; rows: Row[]; unit: string }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return null;
  return (
    <section className="in-c"><h2>{title}</h2><p>{about}</p>
      <ul>{rows.slice(0, all ? 50 : 5).map((r) => <li key={r.id}><div>{r.href ? <a href={r.href}>{r.text}</a> : <strong>{r.text}</strong>}<small>{r.note}</small></div><b>{r.pct}%<span className="sr"> {unit}</span></b><Meter pct={r.pct} /></li>)}</ul>
      {rows.length > 5 && <button type="button" className="txt" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : 'Show more'}</button>}
    </section>
  );
}

/** What to improve, from anonymous totals. Opens at #/insights; only the mentor's Google account can read them. */
export default function Insights() {
  const [who, setWho] = useState<Person | null>(null), [state, setState] = useState<State>('wait'), [t, setT] = useState<Totals>({}), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const run = useCallback(async (p: Person, first?: () => Promise<void>) => {
    setBusy(true); setNote('');
    try { await first?.(); setT(await readTotals(p)); setState('in'); if (first) setNote('Done.'); }
    catch (e) { if (e instanceof Denied) setState('denied'); else setState((s) => { if (s === 'in') setNote('That did not work. Check your internet and try again.'); return s === 'in' ? s : 'error'; }); }
    setBusy(false);
  }, []);
  const open = useCallback((p: Person | null) => { setWho(p); setT({}); setNote(''); if (p) { setState('wait'); run(p); } else setState('out'); }, [run]);
  useEffect(() => onPerson(open), [open]);
  const enter = () => { setNote(''); signIn().catch((e) => { if (!/closed-by-user|cancelled-popup/.test(e?.code)) setNote(e?.code === 'auth/popup-blocked' ? 'The browser blocked the sign-in window. Allow it and try again.' : 'Sign-in did not work. Please try again.'); }); };
  const out = () => { leaveMentor(); open(null); };
  function save() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(t)], { type: 'text/csv;charset=utf-8' })); a.download = `lesson-insights-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  let body: ReactNode;
  if (state !== 'in') body = (
    <div className="in-gate"><Ember size="lg" mood="happy" />
      <p role="status">{state === 'wait' ? 'Opening…' : state === 'out' ? 'For the mentor. Sign in to see what to improve.' : state === 'denied' ? `${who?.email} cannot open this page.` : 'Could not load. Check your internet and try again.'}</p>
      {state === 'out' && <button type="button" className="btn btn-solid" onClick={enter}>Sign in with Google</button>}
      {state === 'out' && import.meta.env.DEV && <button type="button" className="btn" onClick={() => open({ email: 'practice mentor', token: async () => 'mentor' })}>Practice sign-in</button>}
      {state === 'error' && who && <button type="button" className="btn btn-solid" onClick={() => run(who)}>Try again</button>}
      {(state === 'denied' || state === 'error') && <button type="button" className="txt" onClick={out}>Use another account</button>}
    </div>
  );
  else {
    const gone = missing(t), fresh = gone.length === ALL_IDS.length, does = tips(t), v = videos(t), q = questions(t), s = stops(t), d = days(t), any = v.length + q.length + d.length > 0;
    body = <>
      {gone.length > 0 && <section className="in-c in-set"><h2>{fresh ? 'Set up the totals' : 'New lessons to count'}</h2><p>{fresh ? 'One tap puts every total at zero. Counting can start after that.' : 'Add the new videos and questions to the totals.'}</p><button type="button" className="btn btn-solid" disabled={busy} onClick={() => run(who!, () => setZero(who!, gone))}>{busy ? 'Working…' : fresh ? 'Set up' : 'Add them'}</button></section>}
      {!fresh && !any && <section className="in-c"><h2>Not enough yet</h2><p>{COUNTING ? `A result appears once it has been counted ${MIN} times.` : 'Counting is still switched off in the app.'}</p></section>}
      {does.length > 0 && <section className="in-c in-do"><h2>Do next</h2><ol>{does.map((x) => <li key={x.act}><strong>{x.act}</strong>{x.href ? <a href={x.href}>{x.text}</a> : <span>{x.text}</span>}<small>{x.why}</small></li>)}</ol></section>}
      <List title="Videos" about="How many people play it to the end. Lowest first." rows={v} unit="finish it" />
      <List title="Questions" about="How many people miss it on the first try. Highest first." rows={q} unit="miss it" />
      <List title="Where people stop" about="The biggest drop in each course." rows={s} unit="stop here" />
      {d.length > 0 && <section className="in-c"><h2>Busy days</h2><p>Compared with the busiest day.</p><ul className="in-d">{d.map((x) => <li key={x.name}><span>{x.name}</span><Meter pct={x.pct} /><b>{x.pct ? x.pct + '%' : '–'}</b></li>)}</ul></section>}
      {any && <p className="in-n">Small differences can be chance. Trust a result more as it is counted more often.</p>}
      <div className="links">
        <button type="button" disabled={busy} onClick={() => run(who!)}>Refresh</button>
        {any && <button type="button" onClick={save}>Download as CSV</button>}
        {!fresh && <button type="button" disabled={busy} onClick={() => { if (confirm('Put every total back to zero? The counts so far are lost.')) run(who!, () => setZero(who!, ALL_IDS)); }}>Start a fresh count</button>}
        <button type="button" onClick={out}>Sign out</button>
      </div>
    </>;
  }
  return <main id="main" tabIndex={-1} className="wrap view insights"><h1 className="view-t">Lesson insights</h1><p className="in-lead">Anonymous totals from learners who said yes.</p>{body}<p className="in-n" role="status">{note}</p></main>;
}
