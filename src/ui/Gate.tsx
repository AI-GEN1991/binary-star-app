import { FormEvent, useState } from 'react';
import { addProfile, enter } from '../lib/actions';
import { useDB } from '../lib/store';
import { Ember } from './Ember';
import { Icon } from './icons';
import { Modal } from './Modal';

/** Who is learning? Profiles live on this device; there is no password. It opens on top, so whatever asked for a name is still there afterwards. */
export function Gate({ onDone, onClose }: { onDone: () => void; onClose?: () => void }) {
  const db = useDB(), known = Object.values(db.users).filter((u) => u.role === 'student' && !u.sample).sort((a, b) => b.seen - a.seen);
  const [adding, setAdding] = useState(!known.length), [name, setName] = useState(''), [err, setErr] = useState(''), title = adding ? 'What’s your name?' : 'Who is learning?';
  const done = (ok: boolean) => { if (ok) onDone(); else setErr('This browser did not save that. Check that storage is allowed and not full.'); };
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setErr('Type your name to start.'); return; }
    if (known.some((u) => u.name.toLowerCase() === name.trim().toLowerCase())) { setErr('That name is already here. Add a last initial, or go back and pick it.'); return; }
    done(addProfile(name));
  }
  return (
    <Modal className="gate" label={title} onClose={onClose} backdrop={false}>
      <div className="gate-t">{Icon.brand}{onClose && <button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button>}</div>
      <div className="gate-m">
        <Ember size="lg" mood="happy" />
        <h1 id="gate-title" tabIndex={-1} data-focus={adding ? undefined : ''}>{title}</h1>
        {adding ? (
          <form onSubmit={submit} noValidate>
            <input data-focus="" autoFocus value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} maxLength={60} autoComplete="given-name" aria-labelledby="gate-title" aria-invalid={!!err} aria-describedby="gate-err" />
            <p className="err" role="alert" id="gate-err">{err}</p>
            <button className="btn btn-solid" type="submit">Start</button>
          </form>
        ) : (
          <div className="who">
            {known.map((u) => <button type="button" key={u.uid} onClick={() => done(enter(u.uid))}><span className="face" aria-hidden="true">{(u.name.trim()[0] || '?').toUpperCase()}</span>{u.name}{Icon.next}</button>)}
            <p className="err" role="alert">{err}</p>
          </div>
        )}
        {known.length > 0 && <button type="button" className="txt" onClick={() => { setAdding(!adding); setErr(''); }}>{adding ? 'Pick a name instead' : 'Add someone'}</button>}
        <p className="note">Saved on this device only. <a href="#/privacy" target="_blank" rel="noopener">Privacy<span className="sr"> (opens a new tab)</span></a></p>
        {!onClose && <p className="note"><a href="#/posts">Came from a post? Watch its video</a></p>}
      </div>
    </Modal>
  );
}
