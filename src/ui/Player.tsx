import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { Video } from '../data/content';
import { ended, watched } from '../lib/actions';
import { videoStatus } from '../lib/learn';
import { learnOf, useDB, meOf } from '../lib/store';
import { counts, onYouTube, useLive } from '../lib/youtube';
import { useApp } from './app-context';
import { Comments } from './Comments';
import { Ember, Mood } from './Ember';
import { Icon } from './icons';
import { Like } from './Reactions';
import { Subscribe } from './Social';
import { Seen } from './Seen';
import { ENDED, PLAYING, YouTube } from './YouTube';

export type Line = { text: string; mood: Mood; extra?: ReactNode; n: number };
export type Say = (text: string, mood?: Mood, ms?: number, extra?: ReactNode) => void;
/* A session plays its Short first and moves on to the lecture by itself. */
/** What the dragon on the video says; it goes quiet again after a few seconds. */
export function useSay(): [Line, Say] {
  const [line, set] = useState<Line>({ text: '', mood: 'idle', n: 0 }), t = useRef(0);
  const say = useCallback<Say>((text, mood = 'idle', ms = 3200, extra) => {
    clearTimeout(t.current);
    set((l) => ({ text, mood, extra, n: l.n + 1 }));
    if (text) t.current = window.setTimeout(() => set((l) => ({ text: '', mood: 'idle', n: l.n + 1 })), ms);
  }, []);
  useEffect(() => () => clearTimeout(t.current), []);
  return [line, say];
}

export function Player({ videos, autoplay, showTitle, line, say, onStart, onEnd, children }:
  { videos: Video[]; autoplay?: boolean; showTitle?: boolean; line: Line; say: Say; onStart?: () => void; onEnd: (vid: string) => void; children?: ReactNode }) {
  const [i, setI] = useState(0), [talk, setTalk] = useState(false), frame = useRef<HTMLDivElement>(null), v = videos[i], db = useDB(), app = useApp(), l = learnOf(db), seen = (id: string) => videoStatus(l, id) === 'Watched';
  const live = useLive(), there = counts(live, v.id), toYT = (t: string) => <a className="yt-too" href={onYouTube(v.id)} target="_blank" rel="noopener">{t}</a>;
  const count = db.comments.filter((c) => c.vid === v.id).length;
  useEffect(() => { say('I’ll wait here. Enjoy the lecture!'); }, [say]);
  return (
    <div className="player has-perch">
      <div className="perch">{line.text && <div className="px-bubble perch-say" role="status"><span>{line.text}</span>{line.extra}</div>}<Ember size="sm" mood={line.mood} tick={line.n} /></div>
      {videos.length > 1 && <div className="player-tabs" role="tablist" aria-label="Versions">{videos.map((x, k) => <button type="button" role="tab" key={x.id} aria-selected={k === i} onClick={() => setI(k)}>{x.label || 'Lecture ' + (k + 1)}{seen(x.id) && <Seen mark />}</button>)}</div>}
      <div className="frame" ref={frame}><YouTube id={v.id} title={v.title} autoplay={autoplay} onState={(s) => { if (s === PLAYING) { watched(v.id); say(''); onStart?.(); } if (s === ENDED) { ended(v.id); if (v.label === 'Short' && videos[i + 1]?.label === 'Lecture') { setI(i + 1); say('That was the idea. Now the lecture!', 'happy'); } else onEnd(v.id); } }} /></div>
      <div className="player-foot">
        {showTitle && <strong>{v.title}</strong>}
        {seen(v.id) && <Seen />}
        <span className="yt-links">
          <Like vid={v.id} onSaved={(on) => on && say('Thank you!', 'fire', 9000, toYT('Like it on YouTube too'))} />
          <Subscribe />
          <button type="button" className="yt-comment" aria-expanded={talk} onClick={() => (meOf(db) ? setTalk(!talk) : app.askProfile())}>{Icon.talk}<span className="t">Comment</span><span className="n">{count || ''}</span></button>
          <button type="button" className="yt-full" title="Full screen" aria-label="Full screen" onClick={() => frame.current?.requestFullscreen?.()}>{Icon.full}<span className="t">Full screen</span></button>
        </span>
        <a className="yt-live" href={onYouTube(v.id)} target="_blank" rel="noopener">{there ? there + ' on YouTube' : 'Like or comment on YouTube'}</a>
      </div>
      {talk && <Comments key={v.id} vid={v.id} onPosted={() => say('Thanks for sharing!', 'happy')} />}
      {children}
    </div>
  );
}
