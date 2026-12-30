import { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTING, MENTOR_ENTRY } from '../config';
import { Course, Part, Question, lecture, question, questionsOf, topicQuestions } from '../data/content';
import { finishQuiz, recall, saveResult, told } from '../lib/actions';
import { burst } from '../lib/fx';
import { Answer, learnOf, meOf, useDB } from '../lib/store';
import { shorter } from '../lib/learn';
import { newId, shuffle } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Ember, Mood } from '../ui/Ember';
import { Modal } from '../ui/Modal';
import { pauseVideos } from '../ui/YouTube';
import { QuestionCard, resetStreak } from './QuestionCard';

export type QuizSpec = { kind: 'review'; ids: string[] } | { kind: 'part'; part: Part; from?: string[] } | { kind: 'lecture'; vid: string; part: Part; course: Course; skip?: boolean };
export type AfterQuiz = { watch: () => void; next: (() => void) | null; sheet: (() => void) | null; short: (vid: string) => void; partDone: string };

export function pickQuestions(spec: QuizSpec): Question[] {
  if (spec.kind === 'review') return spec.ids.map((id) => question(id)!);
  if (spec.kind === 'lecture') return questionsOf(spec.vid).map((id) => question(id)!);
  const { part } = spec;
  if (spec.from) { const pool = [...new Set(spec.from.flatMap(questionsOf))]; return shuffle(pool).slice(0, part.count).map((id) => question(id)!); }      // the free half only
  if (part.pool) return shuffle(part.pool).slice(0, part.count).map((id) => question(id)!);
  // take turns between topics, so a mixed quiz covers all of them
  const groups = part.topics!.map((t) => shuffle(topicQuestions(t))), out: string[] = [];
  for (let i = 0; out.length < part.count && groups.some((g) => g[i]); i++) for (const g of groups) if (g[i] && out.length < part.count) out.push(g[i]);
  return shuffle(out).map((id) => question(id)!);
}
const nameOf = (s: QuizSpec) => (s.kind === 'review' ? 'Quick recall' : s.kind === 'part' ? s.part.quizTitle : lecture(s.vid).title);

export function Quiz({ spec, after, onClose }: { spec: QuizSpec; after?: AfterQuiz; onClose: () => void }) {
  const db = useDB(), me = meOf(db), app = useApp(), title = nameOf(spec);
  const [items, setItems] = useState(() => pickQuestions(spec)), [run, setRun] = useState(0), [answers, setAnswers] = useState<Answer[]>([]);
  const [step, setStep] = useState(spec.kind !== 'part' && learnOf(db).told ? 0 : -1), [mood, setMood] = useState<[Mood, number]>(['idle', 0]), [saved, setSaved] = useState('');
  const n = items.length, end = step === n, score = answers.filter((a) => a.ok).length, body = useRef<HTMLDivElement>(null), solved = answers.length > step;
  const feel = (m: Mood) => setMood(([, k]) => [m, k + 1]);
  // tried the quiz first and missed one: the lecture is worth watching
  const watch = end && spec.kind === 'lecture' && !!spec.skip && run === 0 && score < n;
  const short = useMemo(() => (end && spec.kind === 'lecture' && !watch && score < 2 ? shorter(spec.vid) : null), [end, spec, watch, score]);

  useEffect(() => { pauseVideos(); resetStreak(); }, []);
  useEffect(() => {                                     // each new step starts at its heading
    body.current?.closest('dialog')?.scrollTo(0, 0);
    body.current?.querySelector<HTMLElement>('h2')?.focus();
  }, [step, run]);

  function solve(a: Answer) { recall(a); setAnswers((x) => [...x, a]); }
  function finish() {
    const all = answers, s = all.filter((a) => a.ok).length, missed = spec.kind === 'lecture' && !!spec.skip && run === 0 && s < n;
    if (spec.kind !== 'review') finishQuiz({ key: spec.kind === 'part' ? spec.part.id : spec.vid, score: s, total: n, lecture: spec.kind === 'lecture' ? spec.vid : undefined, course: spec.kind === 'lecture' ? spec.course.id : undefined, count: !missed, first: run === 0 });
    if (me) setSaved(saveResult(newId(), (spec.kind === 'lecture' ? 'Lecture: ' : '') + title, all) ? (MENTOR_ENTRY ? 'Saved. Your mentor can see this result.' : 'Saved on this device.') : 'This result could not be saved in this browser.');
    setStep(n);
    feel(s === n ? 'fire' : 'happy');
    setTimeout(() => burst(body.current?.querySelector('.bit') ?? null, 'right', 40), 60);
  }
  const again = () => { setItems(pickQuestions(spec)); setAnswers([]); setSaved(''); setRun(run + 1); setStep(0); feel('idle'); };
  const then = (f?: (() => void) | null) => () => { onClose(); if (f) setTimeout(f); };
  const button = (label: string, act: () => void, solid = false) => <button type="button" key={label} className={'btn' + (solid ? ' btn-solid' : '')} onClick={act}>{label}</button>;

  let view;
  if (step < 0) view = (
    <div className="qz-in" ref={body}>
      <div className="qz-ember"><Ember size="lg" mood="happy" /></div>
      <h2 tabIndex={-1}>{n} small {n === 1 ? 'question' : 'questions'}</h2>
      <p className="qz-p">No timer. If you miss one, you get a hint and another go.</p>
      <p className="qz-p">{!me ? 'Without a profile, your result is not saved.' : MENTOR_ENTRY ? 'Your mentor will see your name, score and first answers.' : COUNTING && me.learn.share ? 'Your result stays on this device. Only anonymous counts are shared.' : 'Your result stays on this device.'}</p>
      <button type="button" className="btn btn-solid" onClick={() => { if (me) told(); setStep(0); }}>Start</button>
      {!me && <button type="button" className="btn" onClick={then(app.askProfile)}>Choose a profile first</button>}
    </div>
  );
  else if (!end) view = (
    <div className="qz-in" ref={body}>
      <div className="qz-head"><div><p className="qz-n">Question {step + 1} of {n}</p><ol className="pips" aria-hidden="true">{items.map((_, i) => <li key={i} className={i < answers.length ? 'ok' : i === step ? 'now' : ''} />)}</ol></div><Ember size="md" mood={mood[0]} tick={mood[1]} /></div>
      <QuestionCard key={run + ':' + step} q={items[step]} keys onMood={feel} onSolved={solve} />
      {solved && <button type="button" className="btn btn-solid" ref={(b) => { b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: 'nearest' }); }} onClick={() => { if (step === n - 1) finish(); else { setStep(step + 1); feel('idle'); } }}>{step === n - 1 ? 'Finish' : 'Next question'}</button>}
    </div>
  );
  else {
    const nextLabel = 'Next lecture', acts = [];
    if (watch) acts.push(button('Watch the lecture', then(after?.watch), true), button('Not now', onClose));
    else if (short) acts.push(button('Watch the Short', then(() => after?.short(short)), true), after?.next ? button(nextLabel, then(after.next)) : button('Not now', onClose));
    else if (after?.sheet) acts.push(button('Do the worksheet', then(after.sheet), true), after.next ? button(nextLabel, then(after.next)) : button('Not now', onClose));
    else if (after?.next) acts.push(button(nextLabel, then(after.next), true), button('Try again', again));
    else if (spec.kind === 'review') acts.push(button('Continue', onClose, true));
    else if (spec.kind === 'lecture') acts.push(button('Done', onClose, true), button('Try again', again));
    else acts.push(button('Try again', again, true), button('Back to lectures', onClose));
    view = (
      <div className="qz-in" ref={body}>
        <div className="qz-ember"><Ember size="lg" mood={mood[0]} tick={mood[1]} /></div>
        <h2 tabIndex={-1}>{after?.partDone && !watch ? `You finished ${after.partDone}!` : n === 1 ? 'You solved it!' : `You solved all ${n}!`}</h2>
        <p className="qz-p">{watch ? 'The lecture fills in the rest.' : score === n ? 'Every one on the first try.' : (short ? 'This one is tricky. A short second look helps.' : 'Mistakes are how it sticks.') + (n - score === 1 ? ' The one you missed comes back tomorrow.' : ' The ones you missed come back tomorrow.')}</p>
        <p className="qz-p" role="status">{saved}</p>
        <div className="qz-end">{acts}</div>
      </div>
    );
  }
  return (
    <Modal className="quiz" label={title} onClose={onClose} backdrop={false}>
      <div className="qz-top"><strong>{title}</strong><button type="button" className="txt" onClick={onClose}>Close</button></div>
      <div className="qz-bar" style={{ '--pct': (100 * Math.min(answers.length, n)) / n + '%' } as React.CSSProperties} />
      {view}
    </Modal>
  );
}
