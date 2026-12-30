import { CLASS_COURSES, ClassCourse, ClassSheet, isLecture, lecture } from '../data/content';
import type { DB, User } from '../lib/store';
import { DAY } from '../lib/util';

export type Student = { u: User; uid: string; name: string; email: string; doneIds: string[]; n: number; week: number; lastDone: number; seen: number; likes: number; sub: boolean };
export type Class = { course: ClassCourse; total: number; students: Student[]; videoTitle: (id: string) => string | null };

export const courseByKey = (k?: string) => CLASS_COURSES.find((c) => c.key === k) || CLASS_COURSES[0];
/** This app is the Vision course, so a student counts there unless everything they did belongs to AI & ML. */
function takes(u: User, c: ClassCourse) {
  const active = (x: ClassCourse) => x.sheets.some((s) => u.done[s.id] || s.videos.some((v) => u.reacts['v_' + v.id]));
  return active(c) || (c.key === 'cv' && !active(CLASS_COURSES[1]));
}
export function classOf(d: DB, course: ClassCourse): Class {
  const ids = new Set(course.sheets.map((s) => s.id)), videos = new Map(course.sheets.flatMap((s) => s.videos.map((v) => [v.id, v.title] as const)));
  const videoTitle = (id: string) => videos.get(id) ?? (course.key === 'cv' && isLecture(id) ? lecture(id).title : null);
  const from = new Date().setHours(0, 0, 0, 0) - 6 * DAY;             // today and the six days before, as in the chart
  const students = Object.values(d.users).filter((u) => u.role === 'student' && takes(u, course)).map((u): Student => {
    const doneIds = Object.keys(u.done).filter((k) => ids.has(k)), at = doneIds.map((k) => u.done[k]);
    return { u, uid: u.uid, name: u.name, email: u.email, doneIds, n: doneIds.length, week: at.filter((t) => t >= from).length, lastDone: Math.max(0, ...at), seen: u.seen,
      likes: Object.keys(u.reacts).filter((k) => k.startsWith('v_') && videoTitle(k.slice(2))).length, sub: !!u.reacts.channel };
  }).sort((a, b) => b.n - a.n || b.seen - a.seen);
  return { course, total: course.sheets.length, students, videoTitle };
}
export const isActive = (s: Student) => Date.now() - s.seen < 7 * DAY;
export const isQuiet = (s: Student, total: number) => !isActive(s) && s.n < total;
export const FILTERS: Record<string, [string, (s: Student, total: number) => boolean]> = {
  all: ['All', () => true], active: ['Active', isActive], done7: ['Celebrate', (s) => s.week > 0], quiet: ['Nudge', isQuiet], fresh: ['Not started', (s) => s.n === 0], finished: ['Finished', (s, total) => s.n >= total]
};
export const percent = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
export const finishers = (c: Class, w: ClassSheet) => c.students.filter((s) => s.u.done[w.id]);
export function byModule(c: ClassCourse) {
  const out = new Map<number, ClassSheet[]>();
  c.sheets.forEach((s) => out.set(s.module, [...(out.get(s.module) || []), s]));
  return [...out].map(([no, sheets]) => ({ no, title: c.modules[no - 1] || 'Module ' + no, sheets }));
}
export type Day = { date: Date; n: number; who: number };
export function activity(c: Class, range: number): Day[] {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const list = Array.from({ length: range }, (_, i) => { const date = new Date(start); date.setDate(date.getDate() - (range - 1 - i)); return { date, n: 0, people: new Set<string>() }; });
  const at = new Map(list.map((o) => [o.date.toDateString(), o]));
  c.students.forEach((s) => s.doneIds.forEach((k) => { const o = at.get(new Date(s.u.done[k]).toDateString()); if (o) { o.n++; o.people.add(s.uid); } }));
  return list.map((o) => ({ date: o.date, n: o.n, who: o.people.size }));
}
/** The smallest round step that fits the tallest bar into four grid lines. */
export function axis(max: number) {
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((x) => max <= x * 4) || 10000, top = Math.max(step, Math.ceil(max / step) * step);
  return { top, lines: Array.from({ length: top / step }, (_, i) => step * (i + 1)) };
}
export function csvText(c: Class) {
  const rows: (string | number)[][] = [['Name', 'Email', 'Worksheets done', 'Out of', 'Done (course numbers)', 'Last active', 'Likes', 'Subscribed', 'Full practice']];
  c.students.forEach((s) => rows.push([s.name, s.email, s.n, c.total, c.course.sheets.filter((w) => s.u.done[w.id]).map((w) => w.no).join(' '), new Date(s.seen).toISOString(), s.likes, s.sub ? 'yes' : 'no', s.u.plan ? 'yes' : 'no']));
  return rows.map((r) => r.map((x) => {
    let t = String(x);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;                          // stop names like =HYPERLINK(...) running as formulas
    return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }).join(',')).join('\n');
}
/** A friendly draft in the mentor's own mail app. Nothing is sent from here. */
export function draft(s: Student, c: Class, kind: 'cheer' | 'nudge') {
  const first = s.name.trim().split(/\s+/)[0], next = c.course.sheets.find((w) => !s.u.done[w.id]), sheets = (n: number) => n + (n === 1 ? ' worksheet' : ' worksheets');
  const subject = kind === 'cheer' ? `Well done, ${first}!` : 'Ready for your next 10 minutes?';
  const body = kind === 'cheer'
    ? `Hi ${first},\n\nI saw you finished ${sheets(s.week)} this week. That makes ${s.n} of ${c.total} in ${c.course.name}. Great work!${next ? `\n\nNext up: ${next.title}.` : ''}`
    : `Hi ${first},\n\n${s.n ? `You have already finished ${sheets(s.n)} in ${c.course.name}. Nice going!` : `Your ${c.course.name} worksheets are ready when you are.`}${next ? `\n\nA good one to try next is "${next.title}". It takes about 10 minutes.` : ''}\n\nIf anything feels stuck, just reply and tell me.`;
  return `mailto:${encodeURIComponent(s.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
