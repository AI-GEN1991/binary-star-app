import { useEffect, useRef, useState } from 'react';
import { smooth } from '../lib/util';
import { covered } from '../ui/Modal';

/** Scrolls only the feed itself, never the page around it. */
const show = (el: HTMLElement | null, i: number, behavior: ScrollBehavior = 'instant') => { const c = el?.children[i] as HTMLElement | undefined; if (el && c) el.scrollTo({ top: c.offsetTop, behavior }); };

/** Full-screen pages, one at a time: swipe, the up and down keys, or `to`. Going past the last one ends the feed. */
export function useFeed(count: number, start: number, onEnd: () => void) {
  const box = useRef<HTMLDivElement>(null), now = useRef(start), [at, setAt] = useState(start), asked = useRef(false);
  const to = (i: number, how: ScrollBehavior = smooth()) => { if (i >= count) onEnd(); else if (i >= 0) { asked.current = i !== now.current; show(box.current, i, how); } };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    show(el, start);
    const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { now.current = +(e.target as HTMLElement).dataset.i!; setAt(now.current); } }), { root: el, threshold: 0.6 });
    [...el.children].forEach((c) => seen.observe(c));
    const size = new ResizeObserver(() => show(el, now.current));      // turning the phone changes every page's height: stay on this one
    size.observe(el);
    return () => { seen.disconnect(); size.disconnect(); };
  }, []);                                                                             // eslint-disable-line
  useEffect(() => {                                                                   // the page that was left is out of reach now: go on from the new one, by name if a button or key led here
    const name = asked.current;
    asked.current = false;
    const t = requestAnimationFrame(() => { const el = box.current; if (!el || covered(el) || (!name && document.activeElement !== document.body)) return; (name && el.children[at]?.querySelector<HTMLElement>('h1, h2') || el).focus({ preventScroll: true }); });
    return () => cancelAnimationFrame(t);
  }, [at]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const el = box.current, on = e.target as Element, down = e.key === 'ArrowDown';
      if (!el || covered(el)) return;
      if (document.fullscreenElement) { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) e.preventDefault(); return; }      // or the browser scrolls the feed behind the video
      const talk = on.closest?.('.talk'), writing = on.matches?.('textarea, input');
      if (talk && /^Page|^(Home|End)$/.test(e.key) && !(writing && !e.key.startsWith('Page'))) {                                   // or the browser goes to the next session
        e.preventDefault();
        if (!writing) talk.scrollBy({ top: (/Down|End/.test(e.key) ? 1 : -1) * (e.key.startsWith('Page') ? talk.clientHeight * .8 : talk.scrollHeight), behavior: smooth() });
        return;
      }
      if ((!down && e.key !== 'ArrowUp') || e.metaKey || e.ctrlKey || e.altKey || writing) return;
      e.preventDefault();
      if (talk) { talk.scrollBy({ top: down ? 80 : -80, behavior: smooth() }); return; }
      const page = el.children[at], room = down ? page.scrollHeight - page.clientHeight - page.scrollTop : page.scrollTop;      // a page that does not fit scrolls first
      if (room > 2) page.scrollBy({ top: down ? 120 : -120, behavior: smooth() }); else if (at + (down ? 1 : -1) < count) to(at + (down ? 1 : -1));
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [at]);                                                                           // eslint-disable-line
  return { box, at, to };
}
