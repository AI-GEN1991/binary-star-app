import { ReactNode, useEffect, useState } from 'react';
import { lecture, nameOf, question, questionsOf, readOf, sessionOf } from '../data/content';
import { practice } from '../lib/access';
import { met, recall, saveResult, visit } from '../lib/actions';
import { plan } from '../lib/shorts';
import { Answer, getDB, learnOf, meOf, useDB } from '../lib/store';
import { newId } from '../lib/util';
import { QuestionCard, resetStreak } from '../practice/QuestionCard';
import { Worksheet } from '../practice/Worksheet';
import { useApp } from '../ui/app-context';
import { Ember, Mood } from '../ui/Ember';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Subscribe } from '../ui/Social';
import { Comments } from './Comments';
import { useFeed } from './feed';
import { Like, OnYouTube, Talk } from './Social';
import { Video } from './Video';

/** Shorts on the full screen, each followed by one question. Swipe beside or below the video, use the arrow keys, or the button. */
export function ShortsPlayer({ want, onClose }: { want: string; onClose: () => void }) {
  const [line] = useState(() => plan(want, learnOf(getDB()))), db = useDB(), app = useApp(), [run] = useState(newId), [seen, setSeen] = useState<number[]>([]), [sheet, setSheet] = useState(''), [talk, setTalk] = useState(false);
  const cards = (line?.ids || []).flatMap((v) => [{ v, ask: false }, { v, ask: true }]), end = cards.length - 1, { box, at, to } = useFeed(cards.length, 0, onClose);
  useEffect(() => { if (!line) onClose(); /* an old or mistyped address */ else { met(); resetStreak(); } }, []);    // eslint-disable-line
  useEffect(() => { setTalk(false); if (cards[at]?.ask) setSeen((s) => (s.includes(at) ? s : [...s, at])); }, [at]);  // eslint-disable-line
  if (!line) return null;
  return (
    <Modal className="player shorts-p" label={'Shorts: ' + line.title} onClose={onClose} backdrop={false} address>
      <header className="top"><button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button><strong>{line.title}</strong><span className="top-e"><Subscribe /></span></header>
      <div className="feed" ref={box} tabIndex={-1}>
        {cards.map(({ v, ask }, i) => {
          if (Math.abs(i - at) > 1 && !seen.includes(i)) return <section key={i} data-i={i} />;
          const s = sessionOf(v), access = practice(db, v), lock = access !== 'open', here = i === at, nx = cards[i + 2], done = !!meOf(db)?.done[s];
          const unlock = (then: () => void) => (access === 'plan' ? app.askPlan() : lock ? app.askJoin(then) : then());
          if (!ask) return (
            <section key={i} data-i={i} className={'stage is-tall' + (talk && here ? ' talking' : '')} aria-label={nameOf(v)} inert={!here}>
              <Video key={v} v={{ id: v, title: lecture(v).title }} tall live={here} onEnd={() => { visit(v); if (!talk) to(i + 1); }} />
              {talk && here ? <Comments key={v} vid={v} onClose={() => setTalk(false)} /> : <div className="info"><div className="info-t"><h1 tabIndex={-1}>{nameOf(v)}</h1></div><p className="info-p">{readOf(v)?.idea}</p>
                <div className="todo"><button type="button" className="btn btn-solid" onClick={() => to(i + 1)}>{lock ? Icon.lock : Icon.quiz}Question{lock && <span className="sr">, locked</span>}</button></div></div>}
              <div className="acts"><Like vid={v} /><Talk vid={v} open={talk && here} onOpen={setTalk} />
                <button type="button" className="act" onClick={() => unlock(() => setSheet(s))}>{lock ? Icon.lock : done ? Icon.check : Icon.sheet}<span>Worksheet</span>{(lock || done) && <span className="sr">{lock ? ', locked' : ', done'}</span>}</button><OnYouTube vid={v} /></div>
              <button type="button" className="next" onClick={() => to(i + 2)}>{nx ? <><span><small>Next</small>{nameOf(nx.v)}</span>{Icon.down}</> : <><span>Finish</span>{Icon.next}</>}</button>
            </section>
          );
          const on = (solid: boolean) => <button type="button" className={'btn' + (solid ? ' btn-solid' : '')} onClick={() => to(i + 1)}>{i === end ? 'Finish' : <>Next{Icon.down}</>}</button>;
          return (
            <section key={i} data-i={i} className="stage is-ask" aria-label={'Question: ' + nameOf(v)} inert={!here}>
              {lock ? <div className="fin"><Ember size="lg" mood="happy" /><h1 tabIndex={-1}>Well done!</h1><div className="fin-b"><button type="button" className="btn btn-solid" onClick={() => unlock(() => {})}>{Icon.lock}{access === 'plan' ? 'See Full practice' : 'Unlock for free'}</button>{on(false)}</div></div>
                : seen.includes(i) && <Ask vid={v} keys={here} onSolved={(a) => { recall(a); visit(v); saveResult(run, 'Reels', [a]); }} next={on} />}
            </section>
          );
        })}
      </div>
      {sheet && <Worksheet vid={sheet} onClose={() => setSheet('')} />}
    </Modal>
  );
}
function Ask({ vid, keys, onSolved, next }: { vid: string; keys: boolean; onSolved: (a: Answer) => void; next: (solid: boolean) => ReactNode }) {
  const [q] = useState(() => { const ids = questionsOf(vid); return question(ids[Math.floor(Math.random() * ids.length)])!; }), [mood, setMood] = useState<[Mood, number]>(['idle', 0]), [solved, setSolved] = useState(false);
  return <div className="ask-1"><QuestionCard q={q} keys={keys} corner={<Ember size="md" mood={mood[0]} tick={mood[1]} />} onMood={(m) => setMood(([, k]) => [m, k + 1])} onSolved={(a) => { setSolved(true); onSolved(a); }} foot={next(solved)} /></div>;
}
