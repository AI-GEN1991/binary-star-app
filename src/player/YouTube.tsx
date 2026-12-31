import { Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
const HOST = 'https://www.youtube-nocookie.com';
export const PLAYING = 1, ENDED = 0;

export type Remote = { play: () => void; pause: () => void; seek: (s: number) => void; rate: (r: number) => void };
/** What the player tells us, a few times a second. */
export type Report = { state?: number; time?: number; length?: number; rate?: number };

/** YouTube's own player. Nothing is ever drawn over it. It reports what it does by postMessage once we say we are listening, and takes commands the same way.
    `start` and `auto` count when it opens; give it a new key for another video. */
export function YouTube({ id, title, start, auto, onReport, remote }: { id: string; title: string; start: number; auto: boolean; onReport: (r: Report) => void; remote?: Ref<Remote> }) {
  const ref = useRef<HTMLIFrameElement>(null), tell = useRef(onReport);
  tell.current = onReport;
  const [src] = useState(() => `${HOST}/embed/${encodeURIComponent(id)}?rel=0&playsinline=1&enablejsapi=1${auto ? '&autoplay=1' : ''}${start > 0 ? '&start=' + Math.floor(start) : ''}&origin=${encodeURIComponent(location.origin)}`);
  const send = (func: string, args: unknown[] = []) => ref.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), HOST);
  useImperativeHandle(remote, () => ({ play: () => send('playVideo'), pause: () => send('pauseVideo'), seek: (s) => send('seekTo', [s, true]), rate: (r) => send('setPlaybackRate', [r]) }), []);
  useEffect(() => {
    const f = ref.current!;
    let timer = 0;
    const hear = (e: MessageEvent) => {
      if (e.source !== f.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (d?.event === 'onStateChange') tell.current({ state: d.info });
      else if ((d?.event === 'infoDelivery' || d?.event === 'initialDelivery') && d.info) tell.current({ state: d.info.playerState, time: d.info.currentTime, length: d.info.duration, rate: d.info.playbackRate });
    };
    const loaded = () => {
      let tries = 0;
      const listen = () => { f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'app', channel: 'widget' }), HOST); if (++tries > 12) clearInterval(timer); };
      clearInterval(timer);
      listen();
      timer = window.setInterval(listen, 500);
    };
    window.addEventListener('message', hear);
    f.addEventListener('load', loaded);
    if (!f.contentDocument) loaded();                    // already there: its load event came before we could listen
    return () => { window.removeEventListener('message', hear); f.removeEventListener('load', loaded); clearInterval(timer); };
  }, []);
  return <iframe ref={ref} data-yt src={src} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
}
