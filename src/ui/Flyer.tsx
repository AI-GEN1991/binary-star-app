import { useEffect, useRef, useState } from 'react';
import { calm } from '../lib/util';
import { Ember, Mood } from './Ember';
const TIPS = ['Read page 1 first, then race page 2!', 'Ten minutes. You got this.', 'Stuck? Watch the lecture first.', 'Check answers at the bottom of page 2.', 'Tick it off when you finish!'];

/** Pip flies in the free space beside the page on wide screens, and tucks away while you scroll. */
export function Flyer({ next, onNext }: { next: string; onNext: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [say, setSay] = useState<{ text: string; next?: boolean } | null>(null), [mood, setMood] = useState<Mood>('idle'), [tick, setTick] = useState(0), [tucked, setTucked] = useState(false), timer = useRef(0);
  const talk = (text: string, withNext?: boolean) => { setSay({ text, next: withNext }); clearTimeout(timer.current); timer.current = window.setTimeout(() => { setSay(null); setMood('idle'); }, withNext ? 6000 : 3800); };
  useEffect(() => {
    const el = ref.current!, area = () => { const w = innerWidth; let min = Math.max(8, Math.min(w - 200, (w + 1040) / 2 - 20)); const max = w - 64; if (max - min < 60) min = Math.max(8, w - 140); return { min, max, top: 70, low: innerHeight - 130 }; };
    let a = area(), pos = { x: a.max, y: a.low }, goal = pos, change = 0, tip = performance.now() + 9000, raf = 0, idle = 0;
    const scroll = () => { setTucked(true); clearTimeout(idle); idle = window.setTimeout(() => setTucked(false), 1600); };
    addEventListener('scroll', scroll, { passive: true });
    const resize = () => { change = 0; };
    addEventListener('resize', resize);
    const step = (t: number) => {
      if (t > change) { a = area(); goal = { x: a.min + Math.random() * (a.max - a.min), y: a.top + Math.random() * Math.max(10, a.low - a.top) }; change = t + 4500 + Math.random() * 3500; }
      pos = { x: pos.x + (goal.x - pos.x) * 0.007, y: pos.y + (goal.y - pos.y) * 0.007 };
      el.style.transform = `translate(${pos.x.toFixed(1)}px,${(pos.y + Math.sin(t / 650) * 3).toFixed(1)}px)`;
      el.classList.toggle('to-left', goal.x < pos.x - 4);
      if (t > tip) { talk(TIPS[Math.floor(Math.random() * TIPS.length)]); tip = t + 28000 + Math.random() * 15000; }
      raf = requestAnimationFrame(step);
    };
    if (calm()) el.style.transform = `translate(${pos.x}px,${pos.y}px)`; else raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); clearTimeout(idle); clearTimeout(timer.current); removeEventListener('scroll', scroll); removeEventListener('resize', resize); };
  }, []);
  return (
    <div className={'flyer' + (tucked ? ' tucked' : '')} ref={ref}>
      {say && <div className="px-bubble fly-say"><span>{say.text}</span>{say.next && <button type="button" className="row-next" onClick={onNext}>{next} →</button>}</div>}
      <button type="button" className="fly-btn" aria-label="Pip: show my next worksheet" onClick={() => { setMood('fire'); setTick(tick + 1); talk('Keep going!', true); }}><Ember size="sm" pip flap mood={mood} tick={tick} /></button>
    </div>
  );
}
