import { useEffect, useState } from 'react';
import { courseById, isLecture, isReel, lecture, question, questionsOf, sessionOf } from '../data/content';
import { met, recall, saveResult, visit } from '../lib/actions';
import { practice } from '../lib/access';
import { reelGroups } from '../lib/learn';
import { Answer, getDB, learnOf, meOf, useDB } from '../lib/store';
import { newId, shuffle } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Clip } from '../ui/Clip';
import { Ember, Mood } from '../ui/Ember';
import { useFeed } from '../ui/feed';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Subscribe } from '../ui/Social';
import { QuestionCard, resetStreak } from './QuestionCard';
import { Worksheet } from './Worksheet';

type Plan = { title: string; ids: string[] };
export function plan(want: string): Plan | null {
  const l = learnOf(getDB()), mine = courseById(l.goal), subs = reelGroups(l).flatMap((g) => g.subs), sub = [...(mine ? reelGroups(l, [mine]).flatMap((g) => g.subs) : []), ...subs].find((x) => x.id === want);
  const make = (title: string, ids: string[], been: string[]): Plan => ({ title, ids: [...ids.filter((v) => !been.includes(v)), ...ids.filter((v) => been.includes(v))] });
  if (sub) return make(sub.title, sub.ids, sub.been);
  const v = want.replace(/^one-/, '');
  if (v !== want && isLecture(v) && isReel(v)) return make('Short', [v], []);
  if (want === 'mix') return make('Surprise me', shuffle(subs.flatMap((x) => x.ids)).slice(0, 20), subs.flatMap((x) => x.been));
  return null;
}
/** Shorts on the full screen, each followed by one question. Swipe on the icons or the question, or use the arrow. */
export function Reels({ want, onClose }: { want: string; onClose: () => void }) {
  const [feed] = useState(() => plan(want)), db = useDB(), app = useApp(), [run] = useState(newId), [seen, setSeen] = useState<number[]>([]), [sheet, setSheet] = useState('');
  const cards = (feed?.ids || []).flatMap((v) => [{ v, ask: false }, { v, ask: true }]), end = cards.length - 1, { box, at, to } = useFeed(cards.length, 0, !!sheet, onClose);
  useEffect(() => { if (!feed) onClose(); /* an old or mistyped address */ else { met(); resetStreak(); } }, []);   // eslint-disable-line
  useEffect(() => { if (cards[at]?.ask) setSeen((s) => (s.includes(at) ? s : [...s, at])); }, [at]);   // eslint-disable-line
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
