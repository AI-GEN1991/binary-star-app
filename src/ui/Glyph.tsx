/* One small line drawing for each course, all in the same few strokes: l quiet line, c the subject's colour, n quiet fill, k coloured fill, s tint, w white dot. */
type Point = [number, number];
const P = (d: string, c: string) => `<path d="${d}" class="${c}"/>`;
const O = ([x, y]: Point, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
const R = (x: number, y: number, w: number, h: number, r: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"/>`;
const E = (cx: number, cy: number, rx: number, ry: number, turn = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="l"${turn ? ` transform="rotate(${turn} ${cx} ${cy})"` : ''}/>`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const all = (points: Point[], r: number, c: string) => points.map((p) => O(p, r, c)).join('');
const curve = (f: (x: number) => number, a = 8, b = 152, n = 60) => range(n + 1).map((i) => { const x = a + ((b - a) * i) / n; return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + f(x).toFixed(1); }).join('');
function arrow(x1: number, y1: number, x2: number, y2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1), tip = (t: number) => `${(x2 - 8 * Math.cos(a + t)).toFixed(1)} ${(y2 - 8 * Math.sin(a + t)).toFixed(1)}`;
  return P(`M${x1} ${y1}L${x2} ${y2}M${tip(0.55)}L${x2} ${y2}L${tip(-0.55)}`, 'c');
}
const AXES = P('M10 90H150M10 90V8', 'l');
const bell = (x: number) => 86 - 66 * Math.exp(-((x - 80) ** 2) / 900);
const wave = (x: number) => 52 - 30 * Math.sin((x - 10) / 24) * Math.exp(-(x - 10) / 160);

const DRAW: Record<string, () => string> = {
  'first-steps': () => P('M14 84 146 18', 'c') + all([[26, 66], [44, 78], [58, 50], [76, 60], [92, 34], [110, 46], [128, 18]], 4, 'w'),
  'ai-words': () => P('M22 16H138a8 8 0 0 1 8 8V66a8 8 0 0 1-8 8H66L48 90V74H22a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8z', 'l') + R(30, 32, 34, 9, 4.5, 'n') + R(71, 32, 56, 9, 4.5, 'k') + R(30, 50, 60, 9, 4.5, 'n'),
  PLQ_GvwNATRaU: () => AXES + P(curve((x) => 86 - ((x - 10) / 140) ** 2 * 74, 10, 146), 'l') + P('M62 88 144 28', 'c') + O([104, 58], 5, 'w'),                                           // a slope
  'PLH-CGObEYhcs': () => P('M20 90 60 14M52 90 92 14M84 90 124 14M116 90 156 14M10 74H140M20 52H150M30 30H156', 'l') + arrow(36, 74, 100, 30) + arrow(36, 74, 112, 74),                 // two arrows on a grid
  PLPpnzQovsDog: () => P(curve(wave, 40, 112) + 'L112 90L40 90z', 's') + AXES + P(curve(wave, 10, 150), 'c'),                                                                            // the area under a curve
  'PLH_93i--Uu8M': () => P(curve((x) => 84 - 68 * ((x - 80) / 62) ** 2, 18, 142), 'c') + P('M52 90H108', 'l') + O([80, 77], 6, 'w'),                                                        // a bowl
  'vectors-matrices': () => range(4).flatMap((i) => range(3).map((j) => R(30 + i * 26, 12 + j * 26, 22, 22, 5, i === 2 ? 'k' : 'n'))).join(''),
  probability: () => P(curve(bell, 62, 98) + 'L98 88L62 88z', 's') + P('M8 88H152', 'l') + P(curve(bell), 'c'),
  'deep-maths': () => E(80, 50, 66, 40, -14) + E(80, 50, 48, 29, -14) + E(80, 50, 30, 18, -14) + P('M20 22C40 24 46 60 80 50', 'c') + O([80, 50], 5, 'w'),
  PLew5mI0o9YHk: () => range(7).flatMap((i) => range(3).map((j) => O([26 + i * 18, 26 + j * 24], 6, i > 4 ? 'k' : 'n'))).join('') + P('M107 12V88', 'l'),                               // practice data and test data
  PLcWm1Avph5Vk: () => P('M34 92C50 60 92 70 124 8', 'c') + all([[28, 28], [48, 42], [62, 20], [34, 54], [80, 34]], 5, 'w') + all([[96, 74], [118, 56], [130, 80], [108, 88], [138, 40]], 5, 'k'),
  'PLf-KRZOW1Qt8': () => E(80, 52, 68, 40) + E(80, 52, 46, 27) + E(80, 52, 24, 14) + P('M18 34 40 74 54 38 66 62 74 48 80 52', 'c') + O([80, 52], 5, 'w'),
  PLQWJgJfDyvOQ: () => R(18, 16, 68, 68, 8, 'n') + R(38, 30, 28, 28, 5, 'k') + R(100, 28, 26, 44, 6, 'n') + R(134, 38, 12, 24, 4, 'n'),
  PLNWAmjo2I11E: () => P('M28 70C28 10 132 10 132 70', 'c') + P('M54 70C54 34 132 34 132 70M80 70C80 50 132 50 132 70', 'l') + [28, 54, 80, 106, 132].map((x) => R(x - 9, 74, 18, 14, 4, x === 132 ? 'k' : 'n')).join(''),
  'stable-training': () => P('M10 72H150M80 8V92', 'l') + P('M12 72H80L128 14', 'c') + O([80, 72], 5, 'w'),
  'PLSUJwK-JikuM': () => range(7).flatMap((i) => range(4).map((j) => R(24 + i * 16.5, 16 + j * 17, 14.5, 15, 3, i > 2 && i < 6 && j > 0 && j < 3 ? 'k' : 'n'))).join('') + R(70, 29.5, 54, 38, 7, 'c'),
  PLXEJv4QmIbBk: () => R(24, 24, 44, 52, 10, 'l') + O([46, 50], 9, 'k') + P('M76 50H92', 'l') + R(100, 24, 44, 52, 10, 'c') + O([122, 50], 9, 'w'),
  PLLnVDKlPcbP4: () => P('M80 16 38 48M80 16 122 48M38 48 20 82M38 48 56 82M122 48 104 82M122 48 140 82', 'l') + P('M80 16 122 48 104 82', 'c') + all([[80, 16], [122, 48], [104, 82]], 7, 'k') + all([[38, 48], [20, 82], [56, 82], [140, 82]], 7, 'n'),
  PLC5wtwBeBywo: () => P('M14 84C50 84 40 50 74 50S104 16 146 16', 'c') + all([[14, 84], [74, 50]], 6, 'w') + all([[44, 68], [108, 31]], 5, 'n') + O([146, 16], 7, 'k')
};
/** For a course added later, until it has its own drawing: a path with stops. */
const PLAIN = () => P('M20 70 60 34 98 58 140 24', 'c') + all([[20, 70], [60, 34], [98, 58]], 6, 'w') + O([140, 24], 7, 'k');

const made = new Map<string, string>();
export function Glyph({ course }: { course: string }) {
  if (!made.has(course)) made.set(course, (DRAW[course] || PLAIN)());
  return <svg className="gl" viewBox="0 0 160 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: made.get(course)! }} />;
}
