/* Pixel signs for the subjects, drawn on a 7 x 7 grid. */
const SIGNS: Record<string, string[]> = {
  all: ['XXX.XXX', 'XXX.XXX', 'XXX.XXX', '.......', 'XXX.XXX', 'XXX.XXX', 'XXX.XXX'],
  'start-here': ['X......', 'XXX....', 'XXXXX..', 'XXXXXXX', 'XXXXX..', 'XXX....', 'X......'],
  maths: ['XXXXXXX', 'XX....X', '.XX....', '..XX...', '.XX....', 'XX....X', 'XXXXXXX'],
  'machine-learning': ['......X', '......X', '...X..X', '...X..X', 'X..X..X', 'X..X..X', 'XXXXXXX'],
  'deep-learning': ['..XXX..', 'XXXXXXX', '.......', 'XXXXXXX', '.......', 'XXXXXXX', '..XXX..'],
  'computer-vision': ['..XXX..', '.X...X.', 'X..X..X', 'X.XXX.X', 'X..X..X', '.X...X.', '..XXX..'],
  ai: ['...X...', '...X...', '..XXX..', 'XXXXXXX', '..XXX..', '...X...', '...X...'],
  'full-course': ['XXXXXXX', 'XXXXXX.', 'XXXXX..', 'XXXXXX.', 'XXXXXXX', 'X......', 'X......']
};
export function Sign({ id }: { id: string }) {
  const d = (SIGNS[id] || SIGNS.ai).flatMap((r, y) => [...r].map((c, x) => (c === 'X' ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d={d} /></svg>;
}
/** The dotted trail between stops, in the course map and the Reels map. */
export function Trail({ i, last, children }: { i: number; last: boolean; children: React.ReactNode }) {
  const X = [20, 40, 60, 40], x = X[i % 4], a = (x + X[(i + 3) % 4]) / 2, b = (x + X[(i + 1) % 4]) / 2;
  return (
    <span className="trail" style={{ '--x': x + 'px' } as React.CSSProperties}>
      <svg viewBox="0 0 80 100" preserveAspectRatio="none" aria-hidden="true">{i > 0 && <path className="in" d={`M${a} 0L${x} 50`} />}{!last && <path className="out" d={`M${x} 50L${b} 100`} />}</svg>
      <span className="stop">{children}</span>
    </span>
  );
}
