/** A small symmetric pixel creature drawn from the nickname. */
export function Critter({ id }: { id: string }) {
  let h = 2166136261, d = '';
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const color = ['#ff9a7b', '#6bddb5', '#eec05b', '#7cc2fd', '#ff96b4', '#c1a6fa'][h % 6];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    if (h >>> 31 || (x === 2 && y > 0 && y < 4)) d += `M${x} ${y}h1v1h-1z` + (x < 2 ? `M${4 - x} ${y}h1v1h-1z` : '');
  }
  return <span className="critter"><svg viewBox="0 0 5 5" shapeRendering="crispEdges" style={{ fill: color }} aria-hidden="true"><path d={d} /><path fill="#17100d" d="M1.25 1.5h.6v.6h-.6zM3.15 1.5h.6v.6h-.6z" /></svg></span>;
}
