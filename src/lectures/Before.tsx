import { readOf, seconds, lecture, versions } from '../data/content';

/** A short read before a session starts: the idea, why it is worth it, and what to do. */
export function Before({ vid, quiz, onStart }: { vid: string; quiz: boolean; onStart: () => void }) {
  const r = readOf(vid), watch = versions(vid).filter((v) => v.label !== 'Music only'), min = Math.max(1, Math.round(watch.reduce((n, v) => n + seconds(lecture(v.id).time), 0) / 60));
  const steps = [...watch.map((v, i) => (i ? 'Then the ' : 'Watch the ') + (v.label === 'Short' ? 'Short' : 'lecture')), ...(quiz ? ['Try 3 small questions', 'Fill in the one-page worksheet'] : [])];
  return (
    <div className="before">
      {r && <><p className="before-i">{r.idea}</p><p className="before-w">{r.why}</p></>}
      <ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <button type="button" className="btn btn-solid" onClick={onStart}>Start</button>
      <p className="before-t">About {min} {min === 1 ? 'minute' : 'minutes'} to watch. Pause whenever you like.</p>
    </div>
  );
}
