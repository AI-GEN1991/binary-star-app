import { useEffect, useRef, useState } from 'react';
import { isLecture, isReel, lecture, question, questionsOf, readOf } from '../data/content';
import { ended, met, recall, saveResult, visit, watched } from '../lib/actions';
import { practice } from '../lib/access';
import { reelGroups, videoStatus } from '../lib/learn';
import { go } from '../lib/router';
import { getDB, learnOf, useDB } from '../lib/store';
import { newId, shuffle, smooth } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Ember, Mood } from '../ui/Ember';
import { Modal } from '../ui/Modal';
import { Like } from '../ui/Reactions';
import { Seen } from '../ui/Seen';
import { ENDED, PLAYING, YouTube } from '../ui/YouTube';
import { QuestionCard, resetStreak } from './QuestionCard';
import { Trail } from './signs';

type Plan = { title: string; ids: string[]; one: boolean };
function plan(want: string): Plan | null {
  const d = getDB(), subs = reelGroups(learnOf(d)).flatMap((g) => g.subs), sub = subs.find((x) => x.id === want);
  const make = (title: string, ids: string[], been: string[], one = false): Plan => { const list = [...ids.filter((v) => !been.includes(v)), ...ids.filter((v) => been.includes(v))]; return { title, ids: list, one }; };
  if (sub) return make(sub.title, sub.ids, sub.been);
  const v = want.replace(/^one-/, '');
  if (v !== want && isLecture(v) && isReel(v)) return make('Short', [v], [], true);
  if (want === 'mix') return make('A mix of everything', shuffle(subs.flatMap((x) => x.ids)).slice(0, 20), subs.flatMap((x) => x.been));
  return null;
}
/* Vertical one-minute lectures, each followed by one question. YouTube's player keeps its own controls and
   nothing is drawn over it, so swiping works under the video and on the question cards. */
export function Reels({ want, onClose }: { want: string; onClose: () => void }) {
  const [score, setScore] = useState(0), feed = plan(want);
  useEffect(() => { met(); }, []);
  useEffect(() => { setScore(0); resetStreak(); }, [want]);
  return (
    <Modal className="reels" label="Reels" onClose={onClose} backdrop={false}>
      <div id="reels-in">
        <div className="reels-top">{feed && !feed.one && <button type="button" className="txt" onClick={() => go('/reels')}>Map</button>}<strong>{feed ? feed.title : 'Reels'}</strong><span id="reels-score" role="status">{score > 0 && score + ' solved'}</span><button type="button" className="txt" onClick={onClose}>Close</button></div>
        {feed ? <Feed key={want} want={want} onSolved={() => setScore((s) => s + 1)} onClose={onClose} /> : <ReelMap />}
      </div>
    </Modal>
  );
}
function ReelMap() {
  const db = useDB(), l = learnOf(db);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  // one subject open at a time: the one with the next stop
  const groups = reelGroups(l), first = groups.find((g) => g.subs.some((x) => x.been.length && x.been.length < x.ids.length)) || groups.find((g) => g.subs.some((x) => x.been.length < x.ids.length)), [open, setOpen] = useState(first?.hue || '');
  let found = false;
  return (
    <div className="rmap" ref={box} tabIndex={-1}>
      <p className="rmap-g">Watch one, try its question, then stop or go on. One a day is plenty.</p>
      <a className="go" href="#/reels/mix"><span>Surprise me</span><strong>A mix of everything</strong></a>
      {groups.map((g) => (
        <section key={g.hue} data-hue={g.hue}><h2><button type="button" aria-expanded={open === g.hue} onClick={() => setOpen(open === g.hue ? '' : g.hue)}>{g.title}<span className="module-chev" aria-hidden="true" /></button></h2>{open === g.hue && <ol>{g.subs.map((x, i) => {
          const full = x.been.length === x.ids.length, at = !found && !full && g === first, before = g.subs[i - 1];
          if (at) found = true;
          return <li key={x.id} className={(full ? 'been' : '') + (before && before.been.length === before.ids.length ? ' from' : '')}><a className="rm-b" href={'#/reels/' + x.id}>
            <Trail i={i} last={i === g.subs.length - 1}><b>{i + 1}</b>{at && <span className="here"><Ember size="sm" /></span>}</Trail>
            <span className="lec-t">{x.title}<small><span>{full ? 'All done' : x.been.length ? 'Started' : 'A minute or so each'}</span></small></span></a></li>;
        })}</ol>}</section>
      ))}
    </div>
  );
}
function Feed({ want, onSolved, onClose }: { want: string; onSolved: () => void; onClose: () => void }) {
  const [p] = useState(() => plan(want)!), [run] = useState(newId), [at, setAt] = useState(0), [seen, setSeen] = useState<number[]>([]), box = useRef<HTMLDivElement>(null), db = useDB(), app = useApp();
  // every video is followed by its question
  const cards = p.ids.flatMap((v) => [{ v, ask: false }, { v, ask: true }]), end = cards.length - 1;
  const to = (i: number) => (i <= end ? box.current?.children[i]?.scrollIntoView({ behavior: smooth() }) : p.one ? onClose() : go('/reels'));
  const endName = p.one ? 'Back to my course' : 'Back to the map';
  useEffect(() => {
    const el = box.current!;
    el.focus();
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(+(e.target as HTMLElement).dataset.i!); }), { root: el, threshold: 0.6 });
    [...el.children].forEach((c) => o.observe(c));
    return () => o.disconnect();
  }, []);
  useEffect(() => { if (cards[at].ask) setSeen((s) => (s.includes(at) ? s : [...s, at])); }, [at]);   // eslint-disable-line
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const i = at + (e.key === 'ArrowDown' ? 1 : -1); if (i >= 0 && i <= end) to(i); } };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [at]);   // eslint-disable-line
  return (
    <div className="reels-feed" ref={box} tabIndex={-1}>
      {cards.map(({ v, ask }, i) => {
        const title = lecture(v).title.replace(/ #Shorts$/, ''), access = practice(db, v), r = readOf(v);
        if (!ask) return (
          <section className="reel" key={i} data-i={i} aria-label={title}>
            <div className="reel-v">{at === i && <YouTube id={v} title={title} autoplay onState={(s) => { if (s === PLAYING) watched(v); if (s === ENDED) { ended(v); visit(v); if (i < end) to(i + 1); } }} />}</div>
            <div className="reel-p"><h2>{title}</h2>{videoStatus(learnOf(db), v) === 'Watched' ? <Seen /> : r && <p className="reel-w">{r.idea} <span>{r.why}</span></p>}<div className="reel-b"><span className="yt-links"><Like vid={v} /></span><button type="button" className="btn btn-solid" onClick={() => to(i + 1)}>{access === 'open' ? 'Quiz me' : 'Next'}</button></div></div>
          </section>
        );
        const next = (solved: boolean) => <button type="button" className={'btn' + (solved ? ' btn-solid' : '')} onClick={() => to(i + 1)}>{i === end ? endName : solved ? 'Next reel' : 'Skip'}</button>;
        return (
          <section className="reel reel-q" key={i} data-i={i} aria-label="Question">
            {access === 'plan' ? <div className="qz-in"><Ember size="lg" mood="happy" /><h2 className="qz-q">Well watched!</h2><p className="qz-p">This question is part of Full practice. The videos stay free.</p><div className="reel-n"><button type="button" className="btn btn-solid" onClick={() => { visit(v); to(i + 1); }}>{i === end ? endName : 'Next reel'}</button></div><div className="reel-n"><button type="button" className="btn" onClick={app.askPlan}>See Full practice</button></div></div>
              : access === 'join' ? <div className="qz-in"><Ember size="lg" mood="happy" /><h2 className="qz-q">Nice start!</h2><p className="qz-p">Subscribe once to unlock the questions. It’s free, and the videos stay open.</p><div className="reel-n"><button type="button" className="btn btn-solid" onClick={() => app.askJoin()}>Subscribe for free</button></div><div className="reel-n">{next(false)}</div></div>
              : seen.includes(i) && <Ask vid={v} keys={at === i} onSolved={(a) => { recall(a); visit(v); saveResult(run, 'Reels', [a]); onSolved(); }} next={next} />}
          </section>
        );
      })}
    </div>
  );
}
function Ask({ vid, keys, onSolved, next }: { vid: string; keys: boolean; onSolved: (a: import('../lib/store').Answer) => void; next: (solved: boolean) => React.ReactNode }) {
  const [q] = useState(() => { const ids = questionsOf(vid); return question(ids[Math.floor(Math.random() * ids.length)])!; }), [mood, setMood] = useState<[Mood, number]>(['idle', 0]), [solved, setSolved] = useState(false);
  return (
    <div className="qz-in"><div className="qz-head"><p className="qz-n">Quick question</p><Ember mood={mood[0]} tick={mood[1]} /></div>
      <QuestionCard q={q} keys={keys} onMood={(m) => setMood(([, k]) => [m, k + 1])} onSolved={(a) => { setSolved(true); onSolved(a); }} /><div className="reel-n">{next(solved)}</div></div>
  );
}
