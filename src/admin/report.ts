/* Turns the anonymous totals into what to improve. Pure functions, no network. */
import { CHANNEL_VIDEOS, Course, COURSES, isReel, lecture, question, QUESTION_IDS, questionsOf, seconds, sessionOf, versions } from '../data/content';
import { csvRows } from './people';

export type Totals = Record<string, { a: number; b: number }>;
export type Row = { id: string; text: string; note: string; pct: number; n: number; href?: string };
/** Anything counted fewer times stays hidden, so nobody can be picked out of a small group. */
export const MIN = 10;
export const ALL_IDS = [...CHANNEL_VIDEOS.map((v) => 'v_' + v), ...QUESTION_IDS.map((q) => 'q_' + q), ...[0, 1, 2, 3, 4, 5, 6].map((d) => 't_' + d)];
export const missing = (t: Totals) => ALL_IDS.filter((id) => !(id in t));

const share = (part: number, all: number) => Math.min(100, Math.round((100 * part) / all));
export const linkTo = (vid: string) => { const s = sessionOf(vid), c = COURSES.find((x) => x.ids.includes(s)); return c && `#/course/${c.id}/${s}`; };

/** The first session that asks each question. */
const ASKED = new Map([...new Set(COURSES.flatMap((c) => c.ids))].reverse().flatMap((v) => questionsOf(v).map((q) => [q, v] as const)));
/** Least finished first. */
export const videos = (t: Totals): Row[] => CHANNEL_VIDEOS.filter((v) => t['v_' + v]?.a >= MIN)
  .map((v) => ({ id: v, text: lecture(v).title, note: `${isReel(v) ? 'Short' : 'Lecture'} · ${lecture(v).time}`, pct: share(t['v_' + v].b, t['v_' + v].a), n: t['v_' + v].a, href: linkTo(v) })).sort((x, y) => x.pct - y.pct);
/** Most missed first. */
export const questions = (t: Totals): Row[] => QUESTION_IDS.filter((q) => t['q_' + q]?.a >= MIN)
  .map((q) => ({ id: q, text: question(q)!.text, note: 'Answer: ' + question(q)!.options[0], pct: share(t['q_' + q].b, t['q_' + q].a), n: t['q_' + q].a, href: ASKED.has(q) ? linkTo(ASKED.get(q)!) : undefined })).sort((x, y) => y.pct - x.pct);
const sessionsOf = (c: Course) => [...new Set(c.parts.flatMap((p) => p.ids))], began = (t: Totals, s: string) => Math.max(...versions(s).map((v) => t['v_' + v.id]?.a || 0));
/** The part of all these counts that is b, in percent; null while there are too few. */
function rate(t: Totals, ids: string[]) { let a = 0, b = 0; ids.forEach((id) => { a += t[id]?.a || 0; b += t[id]?.b || 0; }); return a >= MIN ? { pct: share(b, a), n: a } : null; }
const right = (t: Totals, qs: string[]) => { const x = rate(t, qs.map((q) => 'q_' + q)); return x && { pct: 100 - x.pct, n: x.n }; };
const pick = (hue: string) => COURSES.filter((c) => !hue || c.cat === hue);
/** Videos and questions of one subject, or all. */
export function scope(hue: string) { const s = [...new Set(pick(hue).flatMap((c) => c.ids))]; return { videos: hue ? [...new Set(s.flatMap((v) => versions(v).map((x) => x.id)))] : CHANNEL_VIDEOS, questions: hue ? [...new Set(s.flatMap(questionsOf))] : QUESTION_IDS }; }
export function overall(t: Totals, hue = '') { const s = scope(hue); return { finish: rate(t, s.videos.map((v) => 'v_' + v)), right: right(t, s.questions) }; }
/** Each course: how many videos are played to the end, and how many answers are right first time. */
export const courses = (t: Totals, hue = '') => pick(hue).map((c) => ({ c, finish: rate(t, sessionsOf(c).flatMap((s) => versions(s).map((v) => 'v_' + v.id))), right: right(t, [...new Set(c.ids.flatMap(questionsOf))]) })).filter((x) => x.finish || x.right);
/** Does length matter? Lectures by minutes, Shorts on their own. */
export function lengths(t: Totals, hue = '') {
  const min = (v: string) => seconds(lecture(v).time) / 60, list = scope(hue).videos;
  const kinds: [string, (v: string) => boolean][] = [['Shorts', isReel], ['Lectures under 5 min', (v) => !isReel(v) && min(v) < 5], ['5 to 10 min', (v) => !isReel(v) && min(v) >= 5 && min(v) < 10], ['10 min or more', (v) => !isReel(v) && min(v) >= 10]];
  return kinds.flatMap(([name, is]) => { const x = rate(t, list.filter(is).map((v) => 'v_' + v)); return x ? [{ name, ...x }] : []; });
}
/** One course, session by session: who starts, against its busiest session. Sessions with too few counts have no value. */
export function journey(t: Totals, c: Course) {
  const ids = sessionsOf(c), n = ids.map((s) => began(t, s)), top = Math.max(...n);
  return ids.map((s, i) => ({ id: s, title: lecture(s).title, start: n[i] >= MIN ? share(n[i], top) : null, finish: rate(t, versions(s).map((v) => 'v_' + v.id))?.pct ?? null, right: right(t, questionsOf(s))?.pct ?? null, lost: i + 1 < ids.length && n[i] >= MIN ? Math.max(0, 100 - share(n[i + 1], n[i])) : 0 }));
}
/** For each course, the session after which the most people do not start the next one. */
export function stops(t: Totals): Row[] {
  return COURSES.flatMap((c) => {
    const ids = sessionsOf(c);
    const drops = ids.slice(0, -1).flatMap((s, i) => (began(t, s) >= MIN ? [{ s, n: began(t, s), lost: 100 - share(began(t, ids[i + 1]), began(t, s)) }] : [])).sort((x, y) => y.lost - x.lost);
    return drops[0]?.lost > 0 ? [{ id: c.id, text: c.title, note: 'After ' + lecture(drops[0].s).title, pct: drops[0].lost, n: drops[0].n, href: `#/course/${c.id}/${drops[0].s}` }] : [];
  }).sort((x, y) => y.pct - x.pct);
}
/** Monday to Sunday: videos started and questions answered. Days with too few counts stay at zero. */
export function days(t: Totals) {
  const all = [1, 2, 3, 4, 5, 6, 0].map((d) => { const x = t['t_' + d]; return x && x.a + x.b >= MIN ? [x.a, x.b] : [0, 0]; });
  return all.some(([a, b]) => a + b) ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((full, i) => ({ name: full.slice(0, 3), full, n: all[i][0], m: all[i][1] })) : [];
}
/** Up to three things to do next. */
export function tips(t: Totals) {
  const q = questions(t)[0], v = videos(t)[0], s = stops(t)[0], out: { act: string; text: string; why: string; href?: string }[] = [];
  if (q?.pct >= 50) out.push({ act: 'Reword or explain this question', text: q.text, why: `${q.pct}% miss it on the first try.` });
  if (v?.pct < 50) out.push({ act: 'Shorten or split this video', text: v.text, why: `Only ${v.pct}% play it to the end.`, href: v.href });
  if (s?.pct >= 40) out.push({ act: 'Make this step easier', text: s.note.replace(/^After /, ''), why: `${s.pct}% do not start the next session of ${s.text}.`, href: s.href });
  return out;
}
export function csv(t: Totals) {
  const rows: (string | number)[][] = [['Kind', 'Id', 'Text', 'Percent', 'Meaning', 'Counted']];
  for (const [kind, list, what] of [['Video', videos(t), 'played to the end'], ['Question', questions(t), 'missed on the first try'], ['Course', stops(t), 'do not start the next session']] as const) for (const r of list) rows.push([kind, r.id, kind === 'Course' ? `${r.text}: ${r.note}` : r.text, r.pct, what, r.n]);
  return csvRows(rows);
}
