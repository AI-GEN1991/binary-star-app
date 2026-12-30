import sheets from './worksheets.json';
import lectures from './lectures.json';
import quiz from './quiz.json';
import aiml from './aiml.json';
import channel from './channel.json';
import reads from './reads.json';

/* ---------- worksheets ---------- */
export type Video = { id: string; title: string; label?: string };
export type Sheet = { id: string; no: string; title: string; text: string; pages: string[]; pdf: string; videos: Video[] };
export type Module = { id: string; title: string; art: string; hue: string; sheets: Sheet[] };
export const MODULES = sheets.modules as Module[];
export const SHEETS = MODULES.flatMap((m) => m.sheets);
export const TOTAL = SHEETS.length;
export const BOOK = sheets.book;
export const moduleOf = (id: string) => MODULES.find((m) => m.sheets.some((s) => s.id === id))!;
export const sheetById = (id: string) => SHEETS.find((s) => s.id === id);

/* ---------- lectures ---------- */
type RawList = { id: string; t: string; d: string; q: string[]; n: number; v: string[]; s?: [string, number[]][] };
type Channel = { v: Record<string, [string, string]>; reels: string[]; short: Record<string, string>; music: Record<string, string>; groups: { t: string; hue: string; first?: boolean; l: RawList[] }[]; add: Record<string, { v: string[]; s: [string, string[]][] }>; drop: string[]; topics: Record<string, string[][]>; byLecture: Record<string, string> };
/** What the channel has beyond the original site: more lectures, Shorts and music-only versions. Written by scripts/channel.mjs. */
const MORE = channel as unknown as Channel;
const BASE = lectures as unknown as { g: { t: string; l: RawList[] }[]; v: Record<string, [string, string]> };
function merge() {
  const v = { ...BASE.v, ...MORE.v };
  const g = BASE.g.map((x) => ({ t: x.t, l: x.l.filter((l) => !MORE.drop.includes(l.id)).map((l) => {
    const a = MORE.add[l.id];
    if (!a) return l;
    const ids = [...l.v, ...a.v], first: [string, number[]][] = l.s || [['The main lectures', l.v.map((_, i) => i)]];
    const s = a.s.reduce<[string, number[]][]>((parts, [title, add]) => {
      const at = add.map((id) => ids.indexOf(id)), old = parts.find((p) => p[0] === title);
      return old ? parts.map((p) => (p === old ? [p[0], [...p[1], ...at]] : p)) : [...parts, [title, at]];
    }, first);
    return { ...l, v: ids, s: s.length > 1 ? s : undefined };
  }) }));
  for (const x of MORE.groups) {
    const old = g.find((y) => y.t === x.t);
    if (old) old.l.push(...x.l); else if (x.first) g.unshift({ t: x.t, l: x.l }); else g.push({ t: x.t, l: x.l });
  }
  return { g, v };
}
const RAW = merge();
export type Part = { id: string; title: string; quizTitle: string; ids: string[]; count: number; topics?: string[]; pool?: string[] };
export type Course = { id: string; title: string; about: string; cat: string; subject: string; ids: string[]; parts: Part[]; order: number; seconds: number; length: 'short' | 'long'; text: string; reels: string[] };

const slug = (t: string) => t.toLowerCase().replace(/[^a-z]+/g, '-');
export const seconds = (t: string) => t.split(':').reduce((a, b) => a * 60 + +b, 0);
export const lecture = (id: string) => ({ title: RAW.v[id][0], time: RAW.v[id][1] });
export const isLecture = (id: string) => id in RAW.v;
/** YouTube Shorts: these are the Reels. */
const REELS = new Set([...MORE.reels, ...Object.keys(BASE.v).filter((id) => BASE.v[id][1] === '1:01' || BASE.v[id][1] === '1:31')]);
export const isReel = (id: string) => REELS.has(id);

/* One lecture can have three versions: a Short that gives the idea first, the lecture, and music only. */
const HOME: Record<string, string> = Object.fromEntries([MORE.short, MORE.music].flatMap((m) => Object.entries(m).map(([a, b]) => [b, a])));
export const sessionOf = (id: string) => HOME[id] || id;
export const reelOf = (id: string) => (isReel(id) ? id : MORE.short[id] || null);
export function versions(id: string): (Video & { label: string })[] {
  const v = (x: string | undefined, label: string) => (x ? [{ id: x, title: RAW.v[x][0], label }] : []);
  return [...v(MORE.short[id], 'Short'), ...v(id, isReel(id) ? 'Short' : 'Lecture'), ...v(MORE.music[id], 'Music only')];
}
/** What to know before a session: one line on the idea, one on why it is worth the time. */
export const readOf = (id: string) => { const r = (reads as unknown as Record<string, [string, string]>)[sessionOf(id)]; return r && { idea: r[0], why: r[1] }; };

export const CHANNEL_VIDEOS = Object.keys(RAW.v);

const BY_LECTURE: Record<string, string> = { ...quiz.byLecture, ...MORE.byLecture };
export const questionsOf = (id: string) => (BY_LECTURE[sessionOf(id)] || '').split(' ').filter(Boolean);

/** Every part opens with its Shorts; the lectures follow in their teaching order. */
export const shortsFirst = (ids: string[]) => [...ids.filter(isReel), ...ids.filter((v) => !isReel(v))];

export const CATS = RAW.g.map((g) => ({ id: slug(g.t), title: g.t }));
export const COURSES: Course[] = RAW.g.flatMap((g) => g.l.map((l) => ({ g, l }))).map(({ g, l }, order) => {
  const times = l.v.map((v) => seconds(RAW.v[v][1])).sort((a, b) => a - b);
  const parts: Part[] = l.s
    ? l.s.map(([title, at], i) => {
        const ids = shortsFirst(at.map((n) => l.v[n])), pool = [...new Set(ids.flatMap(questionsOf))];
        return { id: l.id + '.' + i, title, quizTitle: l.t + ': ' + title, ids, pool, count: Math.min(5, pool.length) };
      })
    : [{ id: l.id, title: l.t, quizTitle: l.t, ids: shortsFirst(l.v), ...(l.q.length ? { topics: l.q } : { pool: [...new Set(l.v.flatMap(questionsOf))] }), count: Math.min(5, l.n) }];
  return {
    id: l.id, title: l.t, about: l.d, cat: slug(g.t), subject: g.t, ids: l.v, parts, order,
    seconds: times.reduce((a, b) => a + b, 0), length: times[times.length >> 1] < 210 ? 'short' : 'long',
    text: [l.t, l.d, g.t, ...(l.s || []).map((p) => p[0])].join(' ').toLowerCase(),
    reels: parts.filter((p) => p.ids.some(reelOf)).map((p) => p.id)
  };
});
export const courseById = (id: string) => COURSES.find((c) => c.id === id);

/* ---------- questions: [question, right, wrong, wrong, wrong, why] ---------- */
export type Question = { id: string; text: string; options: string[]; why: string };
const TOPICS: Record<string, string[][]> = { ...(quiz.topics as Record<string, string[][]>), ...MORE.topics };
export const topicQuestions = (topic: string) => TOPICS[topic].map((_, i) => topic + (i + 1));
export function question(id: string): Question | null {
  const m = /^([a-z]+)(\d+)$/.exec(id), x = m && TOPICS[m[1]]?.[+m[2] - 1];
  return x ? { id, text: x[0], options: x.slice(1, 5), why: x[5] } : null;
}

/* ---------- the two courses on the class dashboard ---------- */
export type ClassSheet = { id: string; no: string; title: string; module: number; videos: Video[] };
export type ClassCourse = { key: 'cv' | 'aiml'; name: string; short: string; modules: string[]; sheets: ClassSheet[] };
export const CLASS_COURSES: ClassCourse[] = [
  { key: 'cv', name: 'Computer Vision', short: 'Vision', modules: MODULES.map((m) => m.title), sheets: MODULES.flatMap((m, i) => m.sheets.map((s) => ({ id: s.id, no: s.no, title: s.title, module: i + 1, videos: s.videos }))) },
  { key: 'aiml', name: 'AI and ML', short: 'AI & ML', modules: aiml.modules as string[], sheets: aiml.course as ClassSheet[] }
];
