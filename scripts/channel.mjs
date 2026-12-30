/* Builds src/data/channel.json: everything the YouTube channel has beyond the original site.
   Inputs: channel-videos.json ({id: [title, length, short|video]}) and channel-questions.txt.
   Run: node scripts/channel.mjs. It stops if a video has no place or a question is broken. */
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const news = JSON.parse(read('./channel-videos.json')), base = JSON.parse(read('../src/data/lectures.json')), quiz = JSON.parse(read('../src/data/quiz.json'));
const fail = (m) => { console.error('✗ ' + m); process.exitCode = 1; };
const all = { ...base.v, ...news }, ids = Object.keys(all);
const id = (p) => { const f = ids.filter((x) => x.startsWith(p)); if (f.length !== 1) fail(`“${p}” matches ${f.length} videos`); return f[0]; };
const pairs = (t) => Object.fromEntries(t.trim().split(/\s+/).map((x) => x.split(':').map(id)));
const list = (t) => t.trim().split(/\s+/).map(id);

/* lecture : its one-minute Short */
const short = pairs(`
  7hHz:Jxy6 jp7B:VxWp uYPY:r_gc 0TIp:JOvt sHmR:8TD7 k8KL:4Vl6 IJq7:eepQ jYLX:39Lb
  NyoB:P9ft C2h9:f0mP Sd_y:frA7 q_up:mZ-E RHYF:OuEK RuO-:tJHo dYyM:GOns GHp8:rClG GCfe:BYPD
  T4XZ:Yoat vPhD:fAbs EHQ2:a31A zpW7:3C1q iSx7:XQzj UMBg:E9Fd mPbC:5uk3 erpA:8ZAs tkWH:h5kP tEtw:6a8Z
  ucYA:GFXO tPi6:AqF3 k5TU:DGE_ 3uqz:tNIT UPKQ:1DkT H-od:qA8H gCdl:123K sQHn:nCxD bjoU:9sHt m7wc:gshd EL62:30HL 0PEK:NxNo
  DFlZ:Zbh0 -lvF:Fjpe BH_s:XkqY xNzX:sKCu MM0S:Bd8y 2_vk:74kp 4UWz:tqnL _xXT:uIuA RnIP:esXQ
  BsZv:JpXp HCcR:3VnI R2af:gE11 Cor5:IYmO LbHv:NjlZ jv7Q:CFAN 4b7e:uHoU sQup:dusL _gku:uwt2 2Nyx:F6P0
  u3Pp:YJjt MpRC:5PiE sLJO:UcoK 2is0:G34i o6E5:4vYN`);

/* lecture : its music-only version, matched by title */
const plain = (t) => t.replace(/ \(Music Only\)$/, ''), ofTitle = (t) => ids.find((x) => all[x][0] === t);
const music = pairs('acBl:tmSm x7ZV:CT04');
for (const x of ids) {
  if (!/ \(Music Only\)$/.test(all[x][0]) || Object.values(music).includes(x)) continue;
  const m = ofTitle(plain(all[x][0]));
  if (m) music[m] = x; else if (news[x]) fail('no lecture for the music version ' + all[x][0]);
}

const course = (key, t, d, parts) => { const v = parts.flatMap((p) => list(p[1])); let n = 0; return { id: key, t, d, q: [], n: 10, v, ...(parts.length > 1 ? { s: parts.map(([title, x]) => [title, list(x).map(() => n++)]) } : {}) }; };
const groups = [
  { t: 'Start here', hue: 'start-here', first: true, l: [
    course('first-steps', 'First Steps in AI', 'No maths needed. One idea a minute.', [
      ['Data and charts', 'j5oe J2Nv Iz79 OdMj CAtN M5Oo'], ['Chance', 'IQRQ OFA- zrMF wIxU N-jv'], ['Making predictions', 'Tq3g J6u2 pOrD HU-c 8j8P -fN2'],
      ['Finding meaning', 'lhsN 80vp 3R38 ZK_V 63z8'], ['How machines learn', 'tYxM zDhc iHbr BMzF 3McU'], ['Using AI wisely', 'JSiW wXkK oVKJ']]),
    course('ai-words', 'The Words of AI', 'What people mean when they talk about AI.', [['The Words of AI', 'oRKQ 4JPa A1i4 FVH3 _loe izdT']])] },
  { t: 'Maths', hue: 'maths', l: [
    course('vectors-matrices', 'Vectors and Matrices Up Close', 'Arrows and grids, one minute each.', [['Vectors', '7k1a QODE NnYA lMLG wwKg jCP5 OPeK KsJ1'], ['Matrices', 'QX1u Cpoh ViYo YNOq QGj1 TonO qZRe']]),
    course('probability', 'Probability and Statistics', 'Chance, evidence and surprise.', [['Chance in numbers', 'xjM9 P3g7 Lkfw VW71 JvMX 9yas'], ['Learning from data', 'GZ4K _Rdx odRZ 21mh Xz8L khla'], ['Information', '7u_z Cqi0 0xTe MHVv']]),
    course('deep-maths', 'The Maths Behind Deep Learning', 'Slopes and shapes inside a network.', [['Slopes and bends', '_7TR 2h-l DL0l UFTP mLIw'], ['Matrices at work', 'SMUw Ha26 cKFq P_1N KCgG nPa- qkdZ']])] },
  { t: 'Deep learning', hue: 'deep-learning', l: [
    course('stable-training', 'Activations and Stable Training', 'Small tricks that keep learning steady.', [['Activation functions', 'u3Pp m_M2 MpRC NV53 TtAV'], ['Keeping training steady', 'h1EZ oIcN 9M7R Tq7w nasP']])] }
];
const extra = (title, t) => ({ v: list(t), s: [[title, list(t)]] });
const add = {
  'PLH-CGObEYhcs': extra('One step further', '_xLv b0El'), 'PLH_93i--Uu8M': extra('Limits and leaps', 'EL62 0PEK'),
  'PLf-KRZOW1Qt8': extra('SGD in practice', 'sYU8 K1Kb Sr0E SRb5 rVnt qDPM PaHf sGiq TUUZ jAr3'), 'PLcWm1Avph5Vk': extra('Classic algorithms', 'ZLr1')
};
const drop = ['PLA-NKioRayXM'];                        // "Vision Transformer, music only" is now a version of each lecture

const topics = {}, byLecture = {}; let topic = '', at = '';
for (const line of read('./channel-questions.txt').split('\n')) {
  if (!line || line[0] === '#') continue;
  if (line.startsWith('= ')) { topics[(topic = line.slice(2))] = []; continue; }
  if (line.startsWith('@ ')) { at = line.slice(2); if (!news[at]) fail('unknown video ' + at); byLecture[at] = ''; continue; }
  const put = (q) => { byLecture[at] = (byLecture[at] + ' ' + q).trim(); };
  if (line.startsWith('+ ')) { for (const q of line.slice(2).split(' ')) { const m = /^([a-z]+)(\d+)$/.exec(q); if (!quiz.topics[m[1]]?.[m[2] - 1]) fail('unknown question ' + q); put(q); } continue; }
  const q = line.split(' | ');
  if (q.length !== 6 || new Set(q.slice(1, 5)).size !== 4 || q.some((x) => !x.trim())) fail(`${at}: broken question: ${line.slice(0, 70)}`);
  topics[topic].push(q); put(topic + topics[topic].length);
}
for (const t of Object.keys(topics)) if (quiz.topics[t]) fail('topic name already used: ' + t);

const placed = [...groups.flatMap((g) => g.l.flatMap((l) => l.v)), ...Object.values(add).flatMap((a) => a.v)], used = [...placed, ...Object.values(short), ...Object.values(music)];
for (const x of Object.keys(news)) { const n = used.filter((y) => y === x).length; if (n !== 1) fail(`${x} ${news[x][0]}: used ${n} times`); }
for (const x of placed) if ((byLecture[x] || '').split(' ').length !== 3) fail(`${x} ${all[x][0]}: needs 3 questions`);
if (!process.exitCode) {
  const out = { v: Object.fromEntries(Object.entries(news).map(([k, v]) => [k, v.slice(0, 2)])), reels: Object.keys(news).filter((k) => news[k][2] === 'short'), short, music, groups, add, drop, topics, byLecture };
  fs.writeFileSync(new URL('../src/data/channel.json', import.meta.url), JSON.stringify(out));
  console.log(`${Object.keys(news).length} videos placed: ${placed.length} new sessions, ${Object.keys(short).length} short and ${Object.keys(music).length} music versions, ${Object.values(topics).flat().length} questions`);
}
