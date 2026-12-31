import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { COUNTING } from '../config';
import type { Course } from '../data/content';
import { finishQuiz, recall, saveResult, told } from '../lib/actions';
import { burst } from '../lib/fx';
import { shorter } from '../lib/learn';
import { pickQuestions, QuizSpec, quizTitle } from '../lib/quiz';
import { Answer, learnOf, meOf, useDB } from '../lib/store';
import { newId } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Diagram, Screen } from '../ui/Diagram';
import { Ember, Mood } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Leap } from './Leap';
import { QuestionCard, resetStreak } from './QuestionCard';

/** What can follow the quiz of a session: its video, its worksheet, a shorter video, or the next session. */
export type AfterQuiz = { course: Course; nextVid?: string; watch: () => void; next: (() => void) | null; sheet: (() => void) | null; short: (vid: string) => void; partDone: string };

export function Quiz({ spec, after, onClose }: { spec: QuizSpec; after?: AfterQuiz; onClose: () => void }) {
  const db = useDB(), me = meOf(db), app = useApp(), title = quizTitle(spec), session = spec.kind === 'lecture' ? spec : null;
  const [items, setItems] = useState(() => pickQuestions(spec)), [run, setRun] = useState(0), [answers, setAnswers] = useState<Answer[]>([]);
  const [step, setStep] = useState(spec.kind !== 'part' && learnOf(db).told ? 0 : -1), [mood, setMood] = useState<[Mood, number]>(['idle', 0]), [saved, setSaved] = useState('');
  const n = items.length, end = step === n, score = answers.filter((a) => a.ok).length, body = useRef<HTMLDivElement>(null), solved = answers.length > step;
  const feel = (m: Mood) => setMood(([, k]) => [m, k + 1]);
  const watch = end && !!session?.skip && run === 0 && score < n;                      // tried the quiz first and missed one: the video is worth watching
  const short = useMemo(() => (end && session && !watch && score < 2 ? shorter(session.vid) : null), [end, session, watch, score]);

  useEffect(resetStreak, []);
  useEffect(() => {                                                                    // each new step starts at its heading
    body.current?.closest('dialog')?.scrollTo(0, 0);
    body.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [step, run]);

  const solve = (a: Answer) => { recall(a); setAnswers((x) => [...x, a]); };
  function finish() {
    const all = answers, s = all.filter((a) => a.ok).length, missed = !!session?.skip && run === 0 && s < n;
    if (spec.kind !== 'review') finishQuiz({ key: spec.kind === 'part' ? spec.part.id : spec.vid, score: s, total: n, lecture: session?.vid, course: session?.course.id, count: !missed, first: run === 0 });
    if (me) setSaved(saveResult(newId(), (session ? 'Lecture: ' : '') + title, all) ? 'Saved on this device.' : 'This result could not be saved in this browser.');
    setStep(n);
    feel(s === n ? 'fire' : 'happy');
    setTimeout(() => burst(body.current?.querySelector('.bit'), 40), 60);
  }
  const again = () => { setItems(pickQuestions(spec)); setAnswers([]); setSaved(''); setRun(run + 1); setStep(0); feel('idle'); };
  const then = (f?: (() => void) | null) => () => { onClose(); if (f) setTimeout(f); };
  const button = (label: ReactNode, act: () => void, solid = false) => <button type="button" className={'btn' + (solid ? ' btn-solid' : '')} onClick={act}>{label}</button>;

  let view: ReactNode;
  if (step < 0) view = (
    <div className="fin"><Ember size="lg" mood="happy" />
      <h2 tabIndex={-1}>{n} small {n === 1 ? 'question' : 'questions'}</h2>
      <p>No timer. If you miss one, you get a hint and another go.</p>
      <p>{!me ? 'Your progress stays on this device.' : COUNTING && me.learn.share ? 'Your result stays on this device. Only anonymous counts are shared.' : 'Your result stays on this device.'}</p>
      <div className="fin-b">{button('Start', () => { told(); setStep(0); }, true)}{!me && button('Add my name first', () => app.askProfile())}</div>
    </div>
  );
  else if (!end) view = (
    <QuestionCard key={run + ':' + step} q={items[step]} keys corner={<Ember size="md" mood={mood[0]} tick={mood[1]} />} onMood={feel} onSolved={solve}
      picture={session && <Screen lit className="qa-p"><Diagram vid={session.vid} course={session.course.id} /></Screen>}
      foot={solved && <button type="button" className="btn btn-solid" ref={(b) => { if (b && document.activeElement !== b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } }} onClick={() => { if (step === n - 1) finish(); else { setStep(step + 1); feel('idle'); } }}>{step === n - 1 ? 'Finish' : 'Next question'}</button>} />
  );
  else {
    const later = after?.next ? button('Next', then(after.next)) : button('Not now', onClose);
    const [first, second] = watch ? [button('Watch the video', then(after?.watch), true), button('Not now', onClose)]
      : short ? [button('Watch the Short', then(() => after?.short(short)), true), later]
      : after?.sheet ? [button(<>{Icon.sheet}Worksheet</>, then(after.sheet), true), later]
      : after?.next ? [button('Next', then(after.next), true), button('Try again', again)]
      : spec.kind === 'review' ? [button('Continue', onClose, true)]
      : session ? [button('Done', onClose, true), button('Try again', again)]
      : [button('Done', onClose, true), button('Try again', again)];
    view = (
      <div className="fin"><Ember size="lg" mood={mood[0]} tick={mood[1]} />
        <h2 tabIndex={-1}>{after?.partDone && !watch ? `You finished ${after.partDone}!` : n === 1 ? 'You solved it!' : `You solved all ${n}!`}</h2>
        <p>{watch ? 'The video fills in the rest.' : score === n ? 'Every one on the first try.' : n - score === 1 ? 'The one you missed comes back tomorrow.' : 'The ones you missed come back tomorrow.'}</p>
        <p className={/could not/.test(saved) ? 'err' : 'sr'} role="status">{saved}</p>
        {after?.nextVid && !watch && <Leap course={after.course} to={after.nextVid} />}
        <div className="fin-b">{first}{second}</div>
      </div>
    );
  }
  return (
    <Modal className="paper-w quiz" label={title} onClose={onClose} backdrop={false}>
      <header className="top"><button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button>
        {step >= 0 ? <div className="pips" role="img" aria-label={end ? 'All questions solved' : `Question ${step + 1} of ${n}`}>{items.map((_, i) => <i key={i} className={i < answers.length ? 'on' : i === step ? 'now' : ''} />)}</div> : <strong>{title}</strong>}<span className="top-e" /></header>
      <div className="quiz-b" ref={body} data-hue={session?.course.cat}>{view}</div>
    </Modal>
  );
}
