import { useEffect, useRef, useState } from 'react';
import { isLecture, isReel, lecture, question, questionsOf, sessionOf } from '../data/content';
import { met, recall, saveResult, visit } from '../lib/actions';
import { practice } from '../lib/access';
import { reelGroups } from '../lib/learn';
import { Answer, getDB, learnOf, meOf, useDB } from '../lib/store';
import { newId, shuffle, smooth } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Clip } from '../ui/Clip';
import { Ember, Mood } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Subscribe } from '../ui/Social';
import { QuestionCard, resetStreak } from './QuestionCard';
import { Worksheet } from './Worksheet';

type Plan = { title: string; ids: string[] };
export function plan(want: string): Plan | null {
  const subs = reelGroups(learnOf(getDB())).flatMap((g) => g.subs), sub = subs.find((x) => x.id === want);
  const make = (title: string, ids: string[], been: string[]): Plan => ({ title, ids: [...ids.filter((v) => !been.includes(v)), ...ids.filter((v) => been.includes(v))] });
  if (sub) return make(sub.title, sub.ids, sub.been);
  const v = want.replace(/^one-/, '');
  if (v !== want && isLecture(v) && isReel(v)) return make('Short', [v], []);
  if (want === 'mix') return make('Surprise me', shuffle(subs.flatMap((x) => x.ids)).slice(0, 20), subs.flatMap((x) => x.been));
  return null;
}
/** Shorts on the full screen, each followed by one question. Swipe on the icons or the question, or use the arrow. */
export function Reels({ want, onClose }: { want: string; onClose: () => void }) {
  const [feed] = useState(() => plan(want)), db = useDB(), app = useApp(), [run] = useState(newId), [at, setAt] = useState(0), [seen, setSeen] = useState<number[]>([]), [sheet, setSheet] = useState(''), box = useRef<HTMLDivElement>(null);
  const cards = (feed?.ids || []).flatMap((v) => [{ v, ask: false }, { v, ask: true }]), end = cards.length - 1;
  const to = (i: number) => (i <= end ? box.current?.children[i]?.scrollIntoView({ behavior: smooth() }) : onClose());
  useEffect(() => {
    if (!feed) { onClose(); return; }                   // an old or mistyped address
    met(); resetStreak();
    const el = box.current!;
    el.focus();
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(+(e.target as HTMLElement).dataset.i!); }), { root: el, threshold: 0.6 });
    [...el.children].forEach((c) => o.observe(c));
    return () => o.disconnect();
  }, []);   // eslint-disable-line
  useEffect(() => { if (cards[at]?.ask) setSeen((s) => (s.includes(at) ? s : [...s, at])); }, [at]);   // eslint-disable-line
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (sheet || !['ArrowDown', 'ArrowUp'].includes(e.key) || (e.target as Element).matches?.('textarea, input')) return;
      e.preventDefault();
      const i = at + (e.key === 'ArrowDown' ? 1 : -1);
      if (i >= 0 && i <= end) to(i);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [at, sheet]);   // eslint-disable-line
  if (!feed) return null;
  return (
    <Modal className="watch reels" label={'Shorts: ' + feed.title} onClose={onClose} backdrop={false}>
      <div className="w-top"><button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button><strong>{feed.title}</strong><span className="yt-links"><Subscribe /></span></div>
      <div className="reels-feed" ref={box} tabIndex={-1}>
        {cards.map(({ v, ask }, i) => {
          const title = lecture(v).title.replace(/ #Shorts$/i, ''), s = sessionOf(v), access = practice(db, v), lock = access !== 'open', last = i >= end - 1;
          const unlock = (then: () => void) => (access === 'plan' ? app.askPlan() : lock ? app.askJoin(then) : then());
          if (!ask) return (
            <section className="reel" key={i} data-i={i} aria-label={title}>
              <Clip v={{ id: v, title }} tall live={at === i && !sheet} quiz={{ act: () => to(i + 1), lock }} sheet={{ act: () => unlock(() => setSheet(s)), lock, done: !!meOf(db)?.done[s] }} next={{ act: () => to(i + 2), name: last ? 'Finish' : undefined }} onEnd={() => { visit(v); to(i + 1); }} />
            </section>
          );
          const next = (solved: boolean) => <button type="button" className={'btn' + (solved ? ' btn-solid' : '')} onClick={() => to(i + 1)}>{i === end ? 'Finish' : <>Next{Icon.down}</>}</button>;
          return (
            <section className="reel reel-q" key={i} data-i={i} aria-label="Question">
              {lock ? <div className="fin"><Ember size="xl" mood="happy" /><h2>Well done!</h2><div className="fin-b"><button type="button" className="btn btn-solid" onClick={() => unlock(() => {})}>{Icon.lock}{access === 'plan' ? 'See Full practice' : 'Unlock for free'}</button>{next(false)}</div></div>
                : seen.includes(i) && <Ask vid={v} keys={at === i && !sheet} onSolved={(a) => { recall(a); visit(v); saveResult(run, 'Reels', [a]); }} next={next} />}
            </section>
          );
        })}
      </div>
      {sheet && <Worksheet vid={sheet} next={null} onClose={() => setSheet('')} />}
    </Modal>
  );
}
function Ask({ vid, keys, onSolved, next }: { vid: string; keys: boolean; onSolved: (a: Answer) => void; next: (solved: boolean) => React.ReactNode }) {
  const [q] = useState(() => { const ids = questionsOf(vid); return question(ids[Math.floor(Math.random() * ids.length)])!; }), [mood, setMood] = useState<[Mood, number]>(['idle', 0]), [solved, setSolved] = useState(false);
  return (
    <div className="qz-in"><div className="qz-head"><Ember size="md" mood={mood[0]} tick={mood[1]} /></div>
      <QuestionCard q={q} keys={keys} onMood={(m) => setMood(([, k]) => [m, k + 1])} onSolved={(a) => { setSolved(true); onSolved(a); }} /><div className="reel-n">{next(solved)}</div></div>
  );
}
