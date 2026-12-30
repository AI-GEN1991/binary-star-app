/* Pixel covers, drawn by code: one 32 x 18 scene per topic. Colours come from the page (--h). */
type Grid = number[];
var W = 32, H = 18;
function grid(): Grid { var g: Grid = []; for (var i = 0; i < W * H; i++) g.push(0); return g; }
function put(g: Grid, x: number, y: number, v: number) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H && v > g[y * W + x]) g[y * W + x] = v; }
function box(g: Grid, x: number, y: number, w: number, h: number, v: number) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) put(g, x + i, y + j, v); }
function line(g: Grid, x0: number, y0: number, x1: number, y1: number, v: number) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (var i = 0; i <= n; i++) put(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); }
function disc(g: Grid, cx: number, cy: number, r: number, v: number) { for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) put(g, x, y, v); }
function rnd(a: number, b: number) { var h = Math.imul(a * 73856093 ^ b * 19349663, 1274126177); return ((h ^ h >>> 13) >>> 0) % 1000 / 1000; }
function hills(g: Grid, sun: number) {
  disc(g, sun, 5, 2.6, 3);
  for (var x = 0; x < W; x++) {
    var far = 9 + 3 * Math.sin(x / 4.2 + 1), near = 13 + 2.4 * Math.sin(x / 5.5 + 3.4);
    for (var y = 0; y < H; y++) { if (y >= near) g[y * W + x] = 2; else if (y >= far) put(g, x, y, 1); }
  }
}
function frame(g: Grid, x: number, y: number, w: number, h: number, n: number) {
  [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (c) { line(g, c[0], c[1], c[0] + c[2] * n, c[1], 3); line(g, c[0], c[1], c[0], c[1] + c[3] * n, 3); });
}
const SCENES: Record<string, (g: Grid) => void> = {
  hello: (g: Grid) => {                               // three friendly shapes and a spark
    box(g, 2, 9, 6, 6, 2); disc(g, 15, 11.5, 3.4, 2); for (var i = 0; i < 7; i++) line(g, 25 - i / 2, 8 + i, 25 + i / 2, 8 + i, 2);
    box(g, 0, 16, 32, 1, 1); line(g, 15, 1, 15, 5, 3); line(g, 13, 3, 17, 3, 3); put(g, 6, 4, 1); put(g, 24, 3, 1); put(g, 29, 5, 1);
  },
  words: (g: Grid) => {                               // two speech bubbles
    box(g, 2, 2, 17, 7, 1); box(g, 4, 9, 2, 2, 1); [[4, 4, 5], [10, 4, 7], [4, 6, 8]].forEach(function (p) { box(g, p[0], p[1], p[2], 1, 3); });
    box(g, 13, 10, 17, 6, 2); box(g, 26, 16, 2, 2, 2); [[15, 12, 6], [22, 12, 5], [15, 14, 9]].forEach(function (p) { box(g, p[0], p[1], p[2], 1, 3); });
  },
  arrows: (g: Grid) => {                              // two arrows on a grid
    for (var x = 1; x < W; x += 3) for (var y = 1; y < H; y += 3) put(g, x, y, 1);
    line(g, 4, 16, 14, 4, 3); line(g, 14, 4, 10, 5, 3); line(g, 14, 4, 13, 8, 3); line(g, 4, 16, 27, 10, 2); line(g, 27, 10, 23, 9, 2); line(g, 27, 10, 24, 13, 2); box(g, 3, 15, 3, 3, 3);
  },
  bell: (g: Grid) => {                                // a bell curve built from bars
    for (var x = 1; x < 31; x++) { var h = 14 * Math.exp(-Math.pow((x - 15.5) / 6.5, 2)); if (x % 3) box(g, x, 17 - h, 1, 18, Math.abs(x - 15.5) < 6 ? 2 : 1); }
    for (x = 1; x < 30; x++) line(g, x, 16 - 14 * Math.exp(-Math.pow((x - 15.5) / 6.5, 2)), x + 1, 16 - 14 * Math.exp(-Math.pow((x - 14.5) / 6.5, 2)), 3);
  },
  calm: (g: Grid) => {                                // a wild signal that settles down
    for (var x = 1; x < 31; x++) { var a = 8 * Math.exp(-x / 9), y = 9 + a * Math.sin(x * 1.25), z = 9 + 8 * Math.exp(-(x + 1) / 9) * Math.sin((x + 1) * 1.25); line(g, x, y, x + 1, z, x < 14 ? 2 : 3); if (x % 2) { put(g, x, 9 - a - 1, 1); put(g, x, 9 + a + 1, 1); } }
  },
  slope: (g: Grid) => {                               // a curve and its tangent
    function f(x: number) { return 15.5 - (x - 9) * (x - 9) / 30; }
    for (var x = 1; x < 31; x++) { for (var y = Math.ceil(f(x)) + 1; y < 17; y++) if ((x + y) % 2) put(g, x, y, 1); line(g, x, f(x), x + 1, f(x + 1), 2); }
    var m = f(20) - f(19); line(g, 6, f(19.5) - 13.5 * m, 30, f(19.5) + 10.5 * m, 3); box(g, 18, f(19.5) - 2, 4, 4, 3);
  },
  matrix: (g: Grid) => {                              // matrix times vector
    for (var j = 0; j < 5; j++) { for (var i = 0; i < 5; i++) box(g, 2 + i * 3, 2 + j * 3, 2, 2, 1 + Math.floor(rnd(i + 3, j + 7) * 3)); box(g, 20, 2 + j * 3, 2, 2, 1 + j % 3); box(g, 27, 2 + j * 3, 2, 2, 3); }
    box(g, 24, 7, 2, 1, 2); box(g, 24, 9, 2, 1, 2);
  },
  area: (g: Grid) => {                                // bars under a curve
    function f(x: number) { return 8.5 - 5 * Math.sin(x / 5) - x / 16; }
    for (var x = 1; x < 31; x++) { if (x % 4) for (var y = Math.round(f(x - x % 4 + 2)); y < 17; y++) put(g, x, y, x % 8 < 4 ? 2 : 1); line(g, x, f(x) - 1, x + 1, f(x + 1) - 1, 3); }
  },
  bowl: (g: Grid) => {                                // contour lines and a way down
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var d = Math.sqrt(Math.pow((x - 18) / 1.9, 2) + Math.pow(y - 9.5, 2)); if (Math.floor(d) % 2 === 0) put(g, x, y, d < 4.5 ? 2 : 1); }
    [[2, 1, 7, 7], [7, 7, 12, 6], [12, 6, 15, 10], [15, 10, 18, 9]].forEach(function (p) { line(g, p[0], p[1], p[2], p[3], 3); }); box(g, 17, 8, 3, 3, 3);
  },
  groups: (g: Grid) => {                              // two groups and the line between them
    for (var i = 0; i < 13; i++) { box(g, 2 + rnd(i, 1) * 11, 2 + rnd(i, 2) * 8, 2, 2, 3); box(g, 17 + rnd(i, 5) * 12, 8 + rnd(i, 6) * 7, 2, 2, 1); }
    line(g, 9, 17, 23, 0, 2); line(g, 10, 17, 24, 0, 2);
  },
  tree: (g: Grid) => {                                // a decision tree
    [[16, 3, 8, 9], [16, 3, 24, 9], [8, 9, 4, 15], [8, 9, 12, 15], [24, 9, 20, 15], [24, 9, 28, 15]].forEach(function (p, i) { line(g, p[0], p[1], p[2], p[3], i === 1 || i === 4 ? 3 : 1); });
    [[16, 3, 3], [8, 9, 2], [24, 9, 3], [4, 15, 1], [12, 15, 2], [20, 15, 3], [28, 15, 1]].forEach(function (n) { for (var j = -1; j < 2; j++) for (var i = -1; i < 2; i++) { g[(n[1] + j) * W + n[0] + i] = n[2]; } });
  },
  net: (g: Grid) => {                                 // a small neural network
    const L: [number, number[]][] = [[4, [4, 9, 14]], [12, [2, 7, 11, 16]], [20, [2, 7, 11, 16]], [28, [6, 12]]];
    for (var k = 0; k < 3; k++) L[k][1].forEach(function (a, i) { L[k + 1][1].forEach(function (b, j) { if ((i + j + k) % 2 === 0) line(g, L[k][0], a, L[k + 1][0], b, 1); }); });
    line(g, 4, 9, 12, 7, 2); line(g, 12, 7, 20, 11, 2); line(g, 20, 11, 28, 6, 2);
    L.forEach(function (l, k) { l[1].forEach(function (y, i) { box(g, l[0] - 1, y - 1, 3, 3, (k + i) % 2 ? 3 : 2); }); });
  },
  kernel: (g: Grid) => {                              // a 3 x 3 filter sliding over an image
    for (var j = 0; j < 5; j++) for (var i = 0; i < 6; i++) box(g, 1 + i * 3, 2 + j * 3, 2, 2, i > 1 && i < 5 && j > 0 && j < 4 ? 3 : 1);
    box(g, 20, 8, 2, 2, 2); for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) box(g, 23 + i * 3, 5 + j * 3, 2, 2, i === 1 && j === 1 ? 3 : 2);
  },
  attention: (g: Grid) => {                           // who looks at whom
    for (var j = 0; j < 6; j++) for (var i = 0; i < 10; i++) { var d = Math.abs(i * .6 - j) + rnd(i, j + 2) * 1.6; box(g, 1 + i * 3, j * 3, 2, 2, d < 1 ? 3 : d < 2.2 ? 2 : 1); }
  },
  patches: (g: Grid) => { hills(g, 23); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (x % 8 === 7 || y % 6 === 5) g[y * W + x] = 0; },
  camera: (g: Grid) => { hills(g, 16); frame(g, 9, 1, 14, 9, 3); },
  few: (g: Grid) => {                                 // three examples, one new thing
    box(g, 2, 3, 5, 5, 2); disc(g, 13, 5.5, 2.7, 2); for (var i = 0; i < 5; i++) line(g, 21.5 - i / 2, 3 + i, 21.5 + i / 2, 3 + i, 2);
    box(g, 2, 12, 21, 1, 1); box(g, 2, 14, 13, 1, 1); disc(g, 27, 13, 3.6, 3);
  },
  maze: (g: Grid) => {                                // a maze and its way out
    var x = 14, y = 7; function up(i: number, j: number) { return j > 0 && (i === 0 || rnd(i + 5, j + 11) > .5); }
    for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) g[j * W + i] = 1;
    function cut(a: number, b: number, v: number) { g[b * W + a] = v; }
    for (j = 0; j < 8; j++) for (i = 0; i < 15; i++) { cut(1 + i * 2, 1 + j * 2, 0); if (up(i, j)) cut(1 + i * 2, j * 2, 0); else if (i) cut(i * 2, 1 + j * 2, 0); }
    while (x || y) { cut(1 + x * 2, 1 + y * 2, 3); if (up(x, y)) { cut(1 + x * 2, y * 2, 3); y--; } else { cut(x * 2, 1 + y * 2, 3); x--; } } cut(1, 1, 3);
  },
  steps: (g: Grid) => {                               // steps up to a flag
    for (var i = 0; i < 7; i++) box(g, 1 + i * 4, 15 - i * 1.6, 4, 18, i % 2 ? 2 : 1);
    box(g, 27, 0, 1, 6, 3); box(g, 22, 0, 5, 3, 3);
  },
  film: (g: Grid) => {                                // frames of a video
    box(g, 0, 1, 32, 1, 1); box(g, 0, 16, 32, 1, 1);
    for (var i = 0; i < 3; i++) { box(g, 1 + i * 10.4, 4, 9, 10, 1); disc(g, 3.4 + i * 12.4, 11 - i * 2.4, 1.7, 3); }
    for (i = 0; i < 8; i++) { box(g, 1 + i * 4, 1, 2, 1, 2); box(g, 1 + i * 4, 16, 2, 1, 2); }
  },
  corners: (g: Grid) => {                             // edges with their corners found
    line(g, 5, 14, 13, 3, 2); line(g, 13, 3, 27, 6, 2); line(g, 27, 6, 21, 15, 2); line(g, 21, 15, 5, 14, 2);
    for (var x = 0; x < W; x += 3) for (var y = 0; y < H; y += 3) put(g, x, y, 1);
    [[5, 14], [13, 3], [27, 6], [21, 15]].forEach(function (p) { box(g, p[0] - 1, p[1] - 1, 3, 3, 3); });
  }
};
const BY_LIST: Record<string, string> = { 'first-steps': 'hello', 'ai-words': 'words', 'vectors-matrices': 'arrows', 'probability': 'bell', 'deep-maths': 'corners', 'stable-training': 'calm', 'PLQ_GvwNATRaU': 'slope', 'PLH-CGObEYhcs': 'matrix', 'PLPpnzQovsDog': 'area', 'PLH_93i--Uu8M': 'bowl', 'PLew5mI0o9YHk': 'groups', 'PLcWm1Avph5Vk': 'tree', 'PLf-KRZOW1Qt8': 'net',
  'PLQWJgJfDyvOQ': 'kernel', 'PLNWAmjo2I11E': 'attention', 'PLSUJwK-JikuM': 'camera', 'PLXEJv4QmIbBk': 'few', 'PLLnVDKlPcbP4': 'maze', 'PLC5wtwBeBywo': 'steps' };

const made: Record<string, string[]> = {};
/** Three SVG paths, from faint to bright. */
export function scene(name: string): string[] {
  if (made[name]) return made[name];
  const g = grid(), d = ['', '', '', ''];
  (SCENES[name] || SCENES.groups)(g);
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const v = g[y * W + x]; let n = 1; while (x + n < W && g[y * W + x + n] === v) n++; if (v) d[v] += `M${x} ${y}h${n}v1h-${n}z`; x += n; }
  return (made[name] = d.slice(1));
}
/** A picture for a group of Shorts, from the words in its name. */
const BY_WORD: [RegExp, string][] = [[/vision transformer/i, 'patches'], [/attention|gpt/i, 'attention'], [/word|language|meaning/i, 'words'], [/matri|linear/i, 'matrix'], [/vector/i, 'arrows'], [/chance|probab|statist/i, 'bell'], [/calculus|limits/i, 'area'], [/slope|optimizers$/i, 'slope'], [/steady|stable|activation/i, 'calm'], [/gradient|sgd|convex|one step/i, 'bowl'], [/filter|cnn|building/i, 'kernel'], [/corner/i, 'corners'], [/image/i, 'camera'], [/network|machines learn/i, 'net'], [/chart|data|information/i, 'steps'], [/wisely/i, 'maze'], [/classic|testing|predict/i, 'tree']];
export const artFor = (title: string) => BY_WORD.find(([re]) => re.test(title))?.[1] || 'groups';
export const artOf = (list: string) => BY_LIST[list] || 'groups';
