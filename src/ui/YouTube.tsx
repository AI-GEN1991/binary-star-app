import { useEffect, useRef } from 'react';
const HOST = 'https://www.youtube-nocookie.com';
export const PLAYING = 1, ENDED = 0;

/** YouTube's own player. Nothing is ever drawn over it. It reports its state by postMessage once we say we are listening. */
export function YouTube({ id, title, autoplay, onState }: { id: string; title: string; autoplay?: boolean; onState?: (s: number) => void }) {
  const ref = useRef<HTMLIFrameElement>(null), cb = useRef(onState);
  cb.current = onState;
  useEffect(() => {
    const f = ref.current!;
    let last = -1, timer = 0;
    const hear = (e: MessageEvent) => {
      if (e.source !== f.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const s = d?.event === 'onStateChange' ? d.info : d?.event === 'infoDelivery' ? d.info?.playerState : undefined;
      if (typeof s === 'number' && s !== last) { last = s; cb.current?.(s); }
    };
    const loaded = () => {
      let tries = 0;
      clearInterval(timer);
      timer = window.setInterval(() => { f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'app', channel: 'widget' }), HOST); if (++tries > 10) clearInterval(timer); }, 700);
    };
    window.addEventListener('message', hear);
    f.addEventListener('load', loaded);
    return () => { window.removeEventListener('message', hear); f.removeEventListener('load', loaded); clearInterval(timer); };
  }, [id]);
  const q = `rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${autoplay ? '&autoplay=1' : ''}`;
  return <iframe key={id} ref={ref} data-yt src={`${HOST}/embed/${encodeURIComponent(id)}?${q}`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
}
export function pauseVideos() {
  document.querySelectorAll<HTMLIFrameElement>('iframe[data-yt]').forEach((f) => f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), HOST));
}
