import { FormEvent, useState } from 'react';
import { leaveBoard, takeNick } from '../lib/actions';
import { freeNicks, ranking, Row } from '../lib/board';
import { useKept } from '../lib/router';
import { getDB, useDB, User } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Critter } from '../ui/Critter';
import { Sheet } from '../ui/Modal';

/** The leaderboard: the first ten, and your own place. Only nicknames and scores are ever shown. */
export function Board({ me }: { me: User }) {
  const db = useDB(), [by, setBy] = useKept<'week' | 'all'>('board-by', 'week'), [form, setForm] = useState(false);
  const nick = db.nicks[me.uid], rows = ranking(db, by), mine = rows.find((r) => r.uid === me.uid), shown = rows.slice(0, 10), ahead = mine && rows.filter((r) => r.s > mine.s).pop();
  const line = (r: Row) => (
    <li key={r.uid} className={r === mine ? 'mine' : ''}>
      <span className="b-r"><span className="sr">Place </span>{r.rank}</span><Critter id={r.nick} /><span className="b-n">{r.nick}{r === mine && <small>You</small>}</span>
      <span className="b-s">{r.s}<span className="sr"> worksheets</span></span>
    </li>
  );
  const note = !rows.length ? (by === 'week' ? 'First place is open. One worksheet takes it.' : 'No scores yet.') : !nick ? '' : !mine ? 'Finish one worksheet to get on the board' + (by === 'week' ? ' this week.' : '.') : ahead ? `${ahead.s - mine.s + 1} more to pass ${ahead.nick}.` : 'You are in first place!';
  return (
    <section className="board" aria-labelledby="board">
      <div className="board-h"><h2 id="board">Leaderboard</h2>
        <div className="seg" role="group" aria-label="Leaderboard period"><button type="button" aria-pressed={by === 'week'} onClick={() => setBy('week')}>This week</button><button type="button" aria-pressed={by === 'all'} onClick={() => setBy('all')}>All time</button></div></div>
      {shown.length > 0 && <ol className="card">{shown.map(line)}{mine && !shown.includes(mine) && line(mine)}</ol>}
      {note && <p className="note">{note}</p>}
      <div className="board-f">
        <button type="button" className={nick ? 'txt' : 'btn'} onClick={() => setForm(true)}>{nick ? 'Change nickname' : 'Join with a nickname'}</button>
      </div>
      {form && <Nickname nick={nick} onClose={() => setForm(false)} />}
    </section>
  );
}

/** Nicknames come from a list, so nobody types one and no two people share one. */
function Nickname({ nick, onClose }: { nick?: string; onClose: () => void }) {
  const app = useApp(), [names, setNames] = useState(() => freeNicks(getDB())), [picked, setPicked] = useState(''), [err, setErr] = useState('');
  const others = () => { setNames(freeNicks(getDB())); setPicked(''); setErr(''); };
  function save(e: FormEvent) {
    e.preventDefault();
    if (!picked) { setErr('Tap a name to choose it.'); return; }
    if (!takeNick(picked)) { others(); setErr('Someone just took that name. Here are some new ones.'); return; }
    onClose();
    if (!nick) app.say(`Welcome to the board, ${picked}!`, 'fire');
  }
  return (
    <Sheet label="Pick a nickname" title="Pick a nickname" onClose={onClose}>
      <p className="note">Others see only your nickname and score, never your name or email.</p>
      <form className="nicks" onSubmit={save}>
        <fieldset><legend className="sr">Nickname</legend>{names.map((n) => <label key={n}><input type="radio" name="nick" checked={picked === n} onChange={() => { setPicked(n); setErr(''); }} /><span><Critter id={n} />{n}</span></label>)}</fieldset>
        <p className="err" role="alert">{err}</p>
        <button type="submit" className="btn btn-solid">{nick ? 'Save' : 'Join'}</button>
        <button type="button" className="btn" onClick={others}>Show other names</button>
        {nick && <button type="button" className="txt quiet" onClick={() => { if (confirm('Leave the leaderboard? Your nickname is given back. Your worksheets stay saved.')) { leaveBoard(); onClose(); } }}>Leave the leaderboard</button>}
      </form>
    </Sheet>
  );
}
