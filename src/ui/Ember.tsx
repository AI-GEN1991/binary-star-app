import { useEffect, useState } from 'react';
import dragons from '../data/dragons.json';

export type Mood = 'idle' | 'happy' | 'fire' | 'wow' | 'sad';
/** Ember the dragon (or Pip, the small blue one). Fire always settles into happy. */
export function Ember({ size = 'md', mood = 'idle', pip = false, flap = false, tick = 0 }: { size?: 'sm' | 'md' | 'lg' | 'xl'; mood?: Mood; pip?: boolean; flap?: boolean; tick?: number }) {
  const [shown, setShown] = useState<Mood>(mood);
  useEffect(() => {
    setShown(mood);
    if (mood !== 'fire') return;
    const t = setTimeout(() => setShown('happy'), 1300);
    return () => clearTimeout(t);
  }, [mood, tick]);
  return (
    <svg key={tick} className={`bit bit-${size} mood-${shown}${pip ? ' pip' : ''}${flap ? ' fly-flap' : ''}`} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: pip ? dragons.pip : dragons.ember }} />
  );
}
