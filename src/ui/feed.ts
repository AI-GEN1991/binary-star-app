import { useEffect, useRef, useState } from 'react';
import { smooth } from '../lib/util';

/** Full-screen cards, one at a time, for lectures and Shorts: swipe, the arrow keys, or `to`. Going past the last one closes the feed. */
export function useFeed(count: number, start: number, still: boolean, onEnd: () => void) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(start);
  const to = (i: number, how: ScrollBehavior = smooth()) => { if (i >= count) onEnd(); else box.current?.children[i]?.scrollIntoView({ behavior: how }); };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.focus();
    el.children[start]?.scrollIntoView({ behavior: 'instant' });
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(+(e.target as HTMLElement).dataset.i!); }), { root: el, threshold: 0.6 });
    [...el.children].forEach((c) => o.observe(c));
    return () => o.disconnect();
  }, []);   // eslint-disable-line
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (still || !['ArrowDown', 'ArrowUp'].includes(e.key) || (e.target as Element).matches?.('textarea, input')) return;
      e.preventDefault();
      const i = at + (e.key === 'ArrowDown' ? 1 : -1);
      if (i >= 0 && i < count) to(i);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [at, still]);   // eslint-disable-line
  return { box, at, to };
}
