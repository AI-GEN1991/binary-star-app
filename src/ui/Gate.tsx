import { FormEvent, useState } from 'react';
import { addProfile, enter, openMentor } from '../lib/actions';
import { MENTOR_ENTRY } from '../config';
import { useDB } from '../lib/store';
import { Ember } from './Ember';
import { Face } from './Face';

/** Who is learning? Profiles live on this device; there is no password. */
export function Gate({ onDone, onClose }: { onDone: () => void; onClose?: () => void }) {
  const db = useDB(), known = Object.values(db.users).filter((u) => u.role === 'student' && !u.sample).sort((a, b) => b.seen - a.seen);
  const [adding, setAdding] = useState(!known.length), [name, setName] = useState(''), [email, setEmail] = useState(''), [err, setErr] = useState('');
  const done = (ok: boolean) => { if (ok) onDone(); else setErr('This browser did not save that. Check that storage is allowed and not full.'); };
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setErr('Type your name to start.'); return; }
    if (known.some((u) => u.name.toLowerCase() === name.trim().toLowerCase())) { setErr('That name is already here. Add a last initial, or go back and pick it.'); return; }
    done(addProfile(name, email));
  }
  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      {onClose && <button type="button" className="txt gate-x" onClick={onClose}>Close</button>}
      <main className="gate-card">
        <div className="gate-hero">
          <p className="px-bubble">{adding ? 'Hi! I’m Ember.' : 'Welcome back!'}</p>
          <div className="gate-stage">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={'spark s' + n} />)}<Ember size="xl" /></div>
        </div>
        <h1 className="gate-title" id="gate-title">{adding ? 'Short Practice Sprints' : 'Who is learning?'}</h1>
        {adding ? (
          <form className="join" onSubmit={submit} noValidate>
            <label>Your name<input value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} maxLength={60} autoComplete="name" autoFocus /></label>
            <label><span>Email <small>optional, so your mentor can write to you</small></span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} autoComplete="email" /></label>
            <p className="err" role="alert">{err}</p>
            <button className="btn btn-solid" type="submit">Start</button>
          </form>
        ) : (
          <div className="who">
            {known.map((u) => <button type="button" key={u.uid} onClick={() => done(enter(u.uid))}><Face name={u.name} /><span>{u.name}</span></button>)}
            <p className="err" role="alert">{err}</p>
          </div>
        )}
        {(known.length > 0 || MENTOR_ENTRY) && <div className="gate-foot">
          {known.length > 0 && <button type="button" className="txt" onClick={() => { setAdding(!adding); setErr(''); }}>{adding ? 'Pick a name instead' : 'Add someone'}</button>}
          {MENTOR_ENTRY && <button type="button" className="txt" onClick={() => done(openMentor())}>I am the mentor</button>}
        </div>}
        <p className="gate-note gate-post"><a href="#/posts" onClick={onClose}>Came from a post? Watch its video</a></p>
        <p className="gate-note">Saved on this device only. <a href="#/privacy" onClick={onClose}>Privacy</a></p>
      </main>
    </div>
  );
}
