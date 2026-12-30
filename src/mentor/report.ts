/* Turns the anonymous totals into what to improve. Pure functions, no network. */
import { CHANNEL_VIDEOS, COURSES, lecture, question, QUESTION_IDS, sessionOf, versions } from '../data/content';

export type Totals = Record<string, { a: number; b: number }>;
export type Row = { id: string; text: string; note: string; pct: number; href?: string };
/** Anything counted fewer times stays hidden, so nobody can be picked out of a small group. */
export const MIN = 10;
export const ALL_IDS = [...CHANNEL_VIDEOS.map((v) => 'v_' + v), ...QUESTION_IDS.map((q) => 'q_' + q), ...[0, 1, 2, 3, 4, 5, 6].map((d) => 't_' + d)];
export const missing = (t: Totals) => ALL_IDS.filter((id) => !(id in t));

const share = (part: number, all: number) => Math.min(100, Math.round((100 * part) / all));
const linkTo = (vid: string) => { const s = sessionOf(vid), c = COURSES.find((x) => x.ids.includes(s)); return c && `#/course/${c.id}/${s}`; };

/** Least finished first. */
export const videos = (t: Totals): Row[] => CHANNEL_VIDEOS.filter((v) => t['v_' + v]?.a >= MIN)
  .map((v) => ({ id: v, text: lecture(v).title, note: lecture(v).time, pct: share(t['v_' + v].b, t['v_' + v].a), href: linkTo(v) })).sort((x, y) => x.pct - y.pct);
/** Most missed first. */
export const questions = (t: Totals): Row[] => QUESTION_IDS.filter((q) => t['q_' + q]?.a >= MIN)
  .map((q) => ({ id: q, text: question(q)!.text, note: 'Answer: ' + question(q)!.options[0], pct: share(t['q_' + q].b, t['q_' + q].a) })).sort((x, y) => y.pct - x.pct);
/** For each course, the session after which the most people do not start the next one. */
export function stops(t: Totals): Row[] {
  const began = (s: string) => Math.max(...versions(s).map((v) => t['v_' + v.id]?.a || 0));
  return COURSES.flatMap((c) => {
    const ids = [...new Set(c.parts.flatMap((p) => p.ids))];
    const drops = ids.slice(0, -1).flatMap((s, i) => (began(s) >= MIN ? [{ s, lost: 100 - share(began(ids[i + 1]), began(s)) }] : [])).sort((x, y) => y.lost - x.lost);
    return drops[0]?.lost > 0 ? [{ id: c.id, text: c.title, note: 'After ' + lecture(drops[0].s).title, pct: drops[0].lost, href: `#/course/${c.id}/${drops[0].s}` }] : [];
  }).sort((x, y) => y.pct - x.pct);
}
/** Monday to Sunday, each against the busiest day. */
export function days(t: Totals) {
  const n = [1, 2, 3, 4, 5, 6, 0].map((d) => { const x = t['t_' + d]; return x && x.a + x.b >= MIN ? x.a + x.b : 0; }), top = Math.max(...n);
  return top ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((name, i) => ({ name, pct: share(n[i], top) })) : [];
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
  const cell = (x: string | number) => { const s = String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : /^[=+\-@]/.test(s) ? "'" + s : s; };
  const rows: (string | number)[][] = [['Kind', 'Id', 'Text', 'Percent', 'Meaning']];
  for (const [kind, list, what] of [['Video', videos(t), 'played to the end'], ['Question', questions(t), 'missed on the first try'], ['Course', stops(t), 'do not start the next session']] as const) for (const r of list) rows.push([kind, r.id, kind === 'Course' ? `${r.text}: ${r.note}` : r.text, r.pct, what]);
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
