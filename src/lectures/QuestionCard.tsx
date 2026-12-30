import { useEffect, useRef, useState } from 'react';
import type { Question } from '../data/content';
import { burst } from '../lib/fx';
import type { Answer } from '../lib/store';
import { shuffle } from '../lib/util';
import type { Mood } from '../ui/Ember';

let streak = 0;
export const resetStreak = () => { streak = 0; };
/** One question. Everyone solves it: a wrong pick gives a hint and another go. The first pick is what counts. */
export function QuestionCard({ q, keys, onMood, onSolved }: { q: Question; keys: boolean; onMood: (m: Mood) => void; onSolved: (first: Answer) => void }) {
  const [order] = useState(() => shuffle([0, 1, 2, 3])), [tried, setTried] = useState<number[]>([]), [solved, setSolved] = useState(''), first = useRef<Answer | null>(null), box = useRef<HTMLDivElement>(null);
  function pick(o: number) {
    if (solved || tried.includes(o)) return;
    const ok = o === 0;
    if (!first.current) { first.current = { id: q.id, ok, q: q.text, a: q.options[o] }; streak = ok ? streak + 1 : 0; }
    if (!ok) { setTried([...tried, o]); onMood('wow'); return; }
    const hot = first.current.ok && streak > 2;
    setSolved(!first.current.ok ? 'You got there.' : hot ? streak + ' in a row!' : 'Correct.');
    burst(box.current?.querySelector('[data-o="0"]') ?? null, 'right');
    onMood(hot ? 'fire' : 'happy');
    onSolved(first.current);
  }
  const act = useRef(pick);
  act.current = pick;
  useEffect(() => {
    if (!keys) return;
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = '1234'.includes(e.key) ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && i > -1) act.current(order[i]);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [keys, order]);
  return (
    <div ref={box}>
      <h2 className="qz-q" tabIndex={-1}>{q.text}</h2>
      <div className="qz-opts" role="group" aria-label="Answers">
        {order.map((o, i) => {
          const wrong = tried.includes(o), right = !!solved && o === 0;
          return <button type="button" key={o} data-o={o} className={'qz-o' + (right ? ' right' : wrong ? ' tried' : solved ? ' rest' : '')} aria-disabled={solved || wrong ? true : undefined} onClick={() => pick(o)}><i aria-hidden="true">{right ? '✓' : 'ABCD'[i]}</i><span>{q.options[o]}</span></button>;
        })}
      </div>
      <div className="qz-why" role="status">{solved ? <p><strong>{solved}</strong> {q.why}</p> : tried.length > 0 && <p><strong>Good try. Here’s a hint:</strong> {q.why} Have another go.</p>}</div>
    </div>
  );
}
