import { scene } from './art';
export function Cover({ art, hue }: { art: string; hue: string }) {
  const [a, b, c] = scene(art);
  return (
    <span className="cover" data-hue={hue}>
      <svg viewBox="0 0 32 18" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true"><path className="a1" d={a} /><path className="a2" d={b} /><path className="a3" d={c} /></svg>
    </span>
  );
}
