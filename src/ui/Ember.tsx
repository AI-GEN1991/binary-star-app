import { useEffect, useState } from 'react';
import dragons from '../data/dragons.json';

export type Mood = 'idle' | 'happy' | 'fire' | 'wow' | 'sad';
/** Ember the dragon. Fire always settles into happy. */
export function Ember({ size = 'md', mood = 'idle', tick = 0 }: { size?: 'md' | 'lg' | 'xl'; mood?: Mood; tick?: number }) {
  const [shown, setShown] = useState<Mood>(mood);
  useEffect(() => {
    setShown(mood);
    if (mood !== 'fire') return;
    const t = setTimeout(() => setShown('happy'), 1300);
    return () => clearTimeout(t);
  }, [mood, tick]);
  return (
    <svg key={tick} className={`bit bit-${size} mood-${shown}`} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: dragons.ember }} />
  );
}
