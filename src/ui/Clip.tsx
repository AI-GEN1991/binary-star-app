import { ReactNode, useRef, useState } from 'react';
import { Video, readOf } from '../data/content';
import { ended, watched } from '../lib/actions';
import { meOf, useDB } from '../lib/store';
import { counts, onYouTube, useLive } from '../lib/youtube';
import { useApp } from './app-context';
import { Comments } from './Comments';
import { Icon } from './icons';
import { Like } from './Reactions';
import { ENDED, PLAYING, YouTube } from './YouTube';

type Act = { act: () => void; lock?: boolean; done?: boolean; name?: string };
/** One video that fills the screen, with a few icons under it. A Short stands tall; a lecture lies wide with its idea below.
    Nothing is ever drawn over YouTube's player: comments open beside or below it. */
export function Clip({ v, tall, live = true, quiz, sheet, next, onEnd, children }: { v: Video; tall: boolean; live?: boolean; quiz: Act; sheet: Act; next: Act; onEnd: () => void; children?: ReactNode }) {
  const db = useDB(), app = useApp(), [talk, setTalk] = useState(false), box = useRef<HTMLDivElement>(null), there = counts(useLive(), v.id), read = readOf(v.id);
  const n = db.comments.filter((c) => c.vid === v.id).length, title = v.title.replace(/ #Shorts$/i, '');
  const full = async () => {
    try { await box.current!.requestFullscreen(); await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'); } catch { /* the phone turns by itself, or not at all */ }
  };
  const item = (icon: ReactNode, label: string, a: Act, extra = {}) => <button type="button" onClick={a.act} {...extra}>{a.lock ? Icon.lock : a.done ? Icon.check : icon}<span>{label}</span>{a.lock && <span className="sr">, locked</span>}{a.done && <span className="sr">, done</span>}</button>;
  return (
    <div className={'clip ' + (tall ? 'tall' : 'wide') + (talk ? ' talking' : '')}>
      <div className="clip-m">
        <div className="clip-v" ref={box}>{live && <YouTube id={v.id} title={title} autoplay onState={(s) => { if (s === PLAYING) watched(v.id); if (s === ENDED) { ended(v.id); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); onEnd(); } }} />}</div>
        <div className="clip-i">
          {!tall && <div className="clip-t"><h2>{title}</h2>{document.fullscreenEnabled && <button type="button" className="ico-b" aria-label="Full screen" onClick={full}>{Icon.full}</button>}</div>}
          {!tall && read && <p className="clip-r">{read.idea}</p>}
          {(there || !tall || talk) && <a className="yt-live" href={onYouTube(v.id)} target="_blank" rel="noopener">{there ? there + ' on YouTube' : 'Like or comment on YouTube'}</a>}
          {talk && <Comments key={v.id} vid={v.id} onPosted={() => {}} />}
          {!tall && !talk && children}
        </div>
      </div>
      <div className="dock">
        <Like vid={v.id} />
        {item(Icon.talk, n ? 'Comments' : 'Comment', { act: () => (meOf(db) ? setTalk(!talk) : app.askProfile()) }, { 'aria-expanded': talk })}
        {item(Icon.sheet, 'Worksheet', sheet)}
        <button type="button" className="btn btn-solid" onClick={quiz.act}>{quiz.lock ? Icon.lock : Icon.quiz}Quiz{quiz.lock && <span className="sr">, locked</span>}</button>
        <button type="button" className="ico-b" aria-label={next.name || 'Next'} title={next.name || 'Next'} onClick={next.act}>{tall && !next.name ? Icon.down : Icon.next}</button>
      </div>
    </div>
  );
}
