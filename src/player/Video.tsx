import { useEffect, useRef, useState } from 'react';
import { lecture, seconds, Video as Vid } from '../data/content';
import { ended, watched } from '../lib/actions';
import { useCover } from '../ui/Modal';
import { Icon } from '../ui/icons';
import { ENDED, PLAYING, Remote, Report, YouTube } from './YouTube';

const SPEEDS = [1, 1.25, 1.5, 2, 0.75], clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const spoken = (s: number) => `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s`;
type Props = { v: Vid; tall: boolean; live: boolean; keys?: boolean; speed?: number; onSpeed?: (s: number) => void; onEnd: () => void };

/** One video. Under a lecture come our own controls, big enough for a thumb; a Short needs none. `live`: this page of the feed is on screen; only then the video exists.
    While a page such as the quiz lies on top, the video is paused; under a sheet, which leaves part of it in sight, it is taken away, and comes back where it was. */
export function Video({ v, tall, live, keys, speed = 1, onSpeed, onEnd }: Props) {
  const box = useRef<HTMLDivElement>(null), remote = useRef<Remote>(null), last = useRef(-1), full = lecture(v.id).time, cover = useCover();
  const [on, setOn] = useState(false), [time, setTime] = useState(0), [length, setLength] = useState(seconds(full)), pulling = useRef(false), ready = useRef(false), rate = useRef<number>(undefined);
  const [heard, setHeard] = useState(false), begun = useRef(false), there = live && cover !== 'sheet' && (!cover || heard);      // under a cover, a video that has not answered yet would start on its own
  useEffect(() => { begun.current = false; setTime(0); setLength(seconds(full)); }, [v.id, live, full]);
  useEffect(() => { last.current = -1; ready.current = false; rate.current = undefined; setOn(false); setHeard(false); }, [v.id, there]);
  useEffect(() => { if (cover) remote.current?.pause(); }, [cover]);
  useEffect(() => { if (!live && document.fullscreenElement && document.fullscreenElement === box.current) document.exitFullscreen().catch(() => {}); }, [live]);

  function report(r: Report) {
    setHeard(true);
    if (r.length) setLength(r.length);
    if (r.time !== undefined && !pulling.current && (ready.current || !begun.current)) setTime(r.time);
    if (r.rate && r.rate !== rate.current) { if (rate.current && ready.current && !tall) onSpeed?.(r.rate); rate.current = r.rate; }      // also when it was changed in YouTube's own menu
    if (r.state === PLAYING && cover) { remote.current?.pause(); return; }
    if (r.state === undefined || r.state === last.current) return;
    last.current = r.state; setOn(r.state === PLAYING);
    if (r.state === PLAYING) { watched(v.id); begun.current = true; if (!ready.current) { ready.current = true; if (!tall && speed !== (rate.current || 1)) remote.current?.rate(speed); } }
    if (r.state === ENDED) { ended(v.id); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); onEnd(); }
  }
  const seek = (s: number) => { const t = Math.min(Math.max(0, s), Math.max(0, length - 1)); setTime(t); remote.current?.seek(t); };
  const flip = () => (on ? remote.current?.pause() : remote.current?.play());
  const faster = () => { const s = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; onSpeed?.(s); remote.current?.rate(s); };
  const wide = async () => {
    try { await box.current!.requestFullscreen(); await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'); } catch { /* the phone turns by itself, or not at all */ }
  };
  const act = useRef<(k: string) => boolean>(() => false);
  act.current = (k) => { if (k === ' ') flip(); else if (k === 'ArrowLeft') seek(time - 10); else if (k === 'ArrowRight') seek(time + 10); else return false; return true; };
  useEffect(() => {
    if (!keys || !live || cover) return;
    const f = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey && !(e.target as Element).matches?.('input, textarea' + (e.key === ' ' ? ', button, a' : '')) && act.current(e.key)) e.preventDefault(); };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [keys, live, cover]);

  return (
    <div className="play">
      <div className={'vid' + (tall ? ' tall' : '')} ref={box}>{there && <YouTube key={v.id} id={v.id} title={v.title} start={begun.current && time < length - 3 ? time : 0} auto={!begun.current} onReport={report} remote={remote} />}</div>
      {!tall && (
        <div className="ctl">
          <input type="range" aria-label="Position" aria-valuetext={`${spoken(time)} of ${spoken(length)}`} min={0} max={Math.max(1, Math.floor(length))} step={1} value={Math.min(time, length)} style={{ '--at': (100 * time) / (length || 1) + '%' } as React.CSSProperties}
            onPointerDown={() => { pulling.current = true; }} onPointerUp={() => { pulling.current = false; seek(time); }} onPointerCancel={() => { pulling.current = false; }} onChange={(e) => { if (pulling.current) setTime(+e.target.value); else seek(+e.target.value); }} />
          <div className="ctl-b">
            <span className="ctl-t" aria-hidden="true">{clock(time)}<i> / {clock(length)}</i></span>
            <button type="button" className="ico-b" aria-label="Back 10 seconds" onClick={() => seek(time - 10)}>{Icon.less}</button>
            <button type="button" className="ico-b ctl-p" aria-label={on ? 'Pause' : 'Play'} onClick={flip}>{on ? Icon.pause : Icon.play}</button>
            <button type="button" className="ico-b" aria-label="Forward 10 seconds" onClick={() => seek(time + 10)}>{Icon.more}</button>
            <span className="ctl-e">
              <button type="button" className="ico-b ctl-s" aria-label={`Speed: ${speed} times`} onClick={faster}>{speed}×</button>
              {document.fullscreenEnabled && <button type="button" className="ico-b" aria-label="Full screen" onClick={wide}>{Icon.full}</button>}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
