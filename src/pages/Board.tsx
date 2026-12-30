import { FormEvent, useState } from 'react';
import { leaveBoard, removeNick, takeNick } from '../lib/actions';
import { freeNicks, ranking, Row } from '../lib/board';
import { useKept } from '../lib/router';
import { getDB, useDB, User } from '../lib/store';
import { useApp } from '../ui/app-context';

/** A small symmetric pixel creature drawn from the nickname. */
export function Critter({ id }: { id: string }) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const color = ['#e2917b', '#8fcaa4', '#ecc277', '#8fb4d9', '#d79bb8', '#b9a5e0'][h % 6];
  let d = '';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    if (h >>> 31 || (x === 2 && y > 0 && y < 4)) d += `M${x} ${y}h1v1h-1z` + (x < 2 ? `M${4 - x} ${y}h1v1h-1z` : '');
  }
  return <svg viewBox="0 0 5 5" shapeRendering="crispEdges" style={{ fill: color }} aria-hidden="true"><path d={d} /><path fill="#1a1714" d="M1.25 1.5h.6v.6h-.6zM3.15 1.5h.6v.6h-.6z" /></svg>;
}
export function Board({ me }: { me: User }) {
  const db = useDB(), app = useApp(), [by, setBy] = useKept<'week' | 'all'>('board-by', 'week'), [all, setAll] = useState(false), [form, setForm] = useState(false);
  const nick = db.nicks[me.uid], rows = ranking(db, by), mine = rows.find((r) => r.uid === me.uid), shown = rows.slice(0, all ? 50 : 10), ahead = mine && rows.filter((r) => r.s > mine.s).pop();
  const [names, setNames] = useState(() => freeNicks(db)), [picked, setPicked] = useState(''), [err, setErr] = useState('');
  const others = () => { setNames(freeNicks(getDB())); setPicked(''); setErr(''); };
  function join(e: FormEvent) {
    e.preventDefault();
    if (!picked) { setErr('Tap a name to choose it.'); return; }
    if (!takeNick(picked)) { others(); setErr('Someone just took that name. Here are some new ones.'); return; }
    if (!nick) app.say(`Welcome to the board, ${picked}!`, 'fire');
    setForm(false); others();
  }
  const line = (r: Row) => (
    <li key={r.uid} className={'bl' + (r.rank <= 3 ? ' top' : '') + (r === mine ? ' me-row' : '')}>
      <span className="bl-r"><span className="sr">Place </span>{r.rank}</span><span className="bl-a"><Critter id={r.nick} /></span><span className="bl-n">{r.nick}{r === mine && <small>You</small>}</span>
      {me.role === 'mentor' && r !== mine && <button type="button" className="txt" aria-label={'Remove ' + r.nick} onClick={() => { if (confirm(`Remove the nickname ${r.nick} from the leaderboard?`)) removeNick(r.uid); }}>Remove</button>}
      <span className="bl-s">{r.s}<span className="sr"> worksheets</span></span>
    </li>
  );
  return (
    <section className="board" aria-labelledby="board-title">
      <div className="sec-h"><h2 id="board-title">Leaderboard</h2><div className="seg" role="group" aria-label="Leaderboard period"><button type="button" aria-pressed={by === 'week'} onClick={() => setBy('week')}>This week</button><button type="button" aria-pressed={by === 'all'} onClick={() => setBy('all')}>All time</button></div></div>
      {shown.length > 0 && <ol className="board-list">{shown.map(line)}{mine && !shown.includes(mine) && line(mine)}</ol>}
      <p className="board-note">{!rows.length ? (by === 'week' ? 'Nobody has scored this week yet. Finish one worksheet to take first place.' : 'No scores yet.') : !nick ? '' : !mine ? 'Finish one worksheet to get on the board' + (by === 'week' ? ' this week.' : '.') : ahead ? `${ahead.s - mine.s + 1} more to pass ${ahead.nick}.` : 'You are in first place!'}</p>
      {me.role !== 'mentor' && (!nick || form) && (
        <form className="board-join" onSubmit={join}>
          {!nick && <p>Join with a nickname. Others see only your nickname and score, never your name or email.</p>}
          <fieldset className="nicks"><legend>Pick a nickname</legend>{names.map((n) => <label key={n}><input type="radio" name="nick" checked={picked === n} onChange={() => { setPicked(n); setErr(''); }} /><span><Critter id={n} />{n}</span></label>)}</fieldset>
          <p className="board-err" role="alert">{err}</p>
          <div className="board-row"><button type="submit" className="btn btn-solid">{nick ? 'Save' : 'Join'}</button><button type="button" className="btn" onClick={others}>Show other names</button></div>
          {nick && <div className="board-foot"><button type="button" className="txt" onClick={() => setForm(false)}>Cancel</button><button type="button" className="txt" onClick={() => { if (confirm('Leave the leaderboard? Your nickname is given back. Your ticks stay saved.')) { leaveBoard(); setForm(false); } }}>Leave the leaderboard</button></div>}
        </form>
      )}
      <div className="board-foot">{rows.length > 10 && <button type="button" className="txt" onClick={() => setAll(!all)}>{all ? 'Show top 10' : 'Show top 50'}</button>}{nick && !form && <button type="button" className="txt" onClick={() => { others(); setForm(true); }}>Change nickname</button>}</div>
    </section>
  );
}
