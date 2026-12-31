import { ReactNode, useEffect, useRef, useState } from 'react';
import type { Question } from '../data/content';
import { burst } from '../lib/fx';
import type { Answer } from '../lib/store';
import { shuffle } from '../lib/util';
import type { Mood } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { useCover } from '../ui/Modal';

let streak = 0;
export const resetStreak = () => { streak = 0; };
type Props = { q: Question; keys: boolean; corner?: ReactNode; picture?: ReactNode; foot: ReactNode; onMood: (m: Mood) => void; onSolved: (first: Answer) => void };
/** One question. Everyone solves it: a wrong pick gives a hint and another go. The first pick is what counts. Keys 1 to 4 or A to D answer while focus is in the question.
    The picture of the idea appears only once it is solved: remembering comes first. */
export function QuestionCard({ q, keys, corner, picture, foot, onMood, onSolved }: Props) {
  const [order] = useState(() => shuffle([0, 1, 2, 3])), [tried, setTried] = useState<number[]>([]), [solved, setSolved] = useState(''), first = useRef<Answer | null>(null), box = useRef<HTMLDivElement>(null), under = useCover();
  function pick(o: number) {
    if (solved || tried.includes(o)) return;
    const ok = o === 0;
    if (!first.current) { first.current = { id: q.id, ok, q: q.text, a: q.options[o] }; streak = ok ? streak + 1 : 0; }
    if (!ok) { setTried([...tried, o]); onMood('wow'); return; }
    const hot = first.current.ok && streak > 2;
    setSolved(!first.current.ok ? 'You got there.' : hot ? streak + ' in a row!' : 'Correct.');
    burst(box.current?.querySelector('[data-o="0"]'));
    onMood(hot ? 'fire' : 'happy');
    onSolved(first.current);
  }
  const act = useRef(pick);
  act.current = pick;
  useEffect(() => {
    if (!keys || under) return;
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || !box.current?.contains(e.target as Node)) return;
      const i = '1234'.includes(e.key) ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (i > -1) act.current(order[i]);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [keys, under, order]);
  return (
    <div className="qa" ref={box}>
      <div className="qa-q">{corner}<h2 tabIndex={-1}>{q.text}</h2>{solved && picture}</div>
      <div className="qa-a">
        <div className="opts" role="group" aria-label="Answers">
          {order.map((o, i) => {
            const wrong = tried.includes(o), right = !!solved && o === 0;
            return <button type="button" key={o} data-o={o} className={right ? 'ok' : wrong ? 'no' : solved ? 'rest' : ''} aria-disabled={solved || wrong ? true : undefined} onClick={() => pick(o)}><i aria-hidden="true">{right ? Icon.check : wrong ? Icon.close : 'ABCD'[i]}</i><span>{q.options[o]}{right && <span className="sr">, correct</span>}{wrong && <span className="sr">, not this one</span>}</span></button>;
          })}
        </div>
        <div className="why" role="status">{solved ? <p><strong>{solved}</strong> {q.why}</p> : tried.length > 0 && <p><strong>Good try. Here’s a hint:</strong> {q.why} Have another go.</p>}</div>
        <div className="foot-b">{foot}</div>
      </div>
    </div>
  );
}
