/* The website's students: who signed in, when, and which worksheets they finished. Pure functions, no network. */
import WEBSITE from './website.json';
import { monday } from '../lib/util';

export type Raw = { id: string; made: number; v: Record<string, unknown> };
export type Note = { id: string; name: string; email: string; topic: string; text: string; at: number; vid?: string };
export type Class = { key: string; name: string; sheets: [string, string][] };
export const CLASSES = WEBSITE as unknown as Class[];
const TITLE = new Map(CLASSES.flatMap((c) => c.sheets));
export const titleOf = (id: string) => TITLE.get(id) || id;

export type Student = { uid: string; name: string; email: string; done: Record<string, number>; n: number; week: number; before: number; seen: number; joined: number; likes: number };
const midnight = (now: number) => new Date(now).setHours(0, 0, 0, 0);
/** Dates move by calendar days, so a clock change never shifts a bar. */
const back = (now: number, days: number) => { const d = new Date(midnight(now)); d.setDate(d.getDate() - days); return d.getTime(); };

export function studentsOf(raw: Raw[], now = Date.now()): Student[] {
  const from = back(now, 6), prev = back(now, 13);                     // today and the six days before, against the seven days before that
  return raw.map(({ id, made, v }) => {
    const done = Object.fromEntries(Object.entries((v.done || {}) as Record<string, unknown>).filter(([k, t]) => TITLE.has(k) && typeof t === 'number')) as Record<string, number>, at = Object.values(done);
    return { uid: id, name: String(v.name || '').trim() || 'No name', email: String(v.email || ''), done, n: at.length, week: at.filter((t) => t >= from).length, before: at.filter((t) => t >= prev && t < from).length,
      seen: Math.max(+(v.lastSeen || 0), 0, ...at), joined: +(v.created || 0) || made, likes: Object.keys((v.reacts || {}) as object).filter((k) => k.startsWith('v_')).length };
  }).sort((a, b) => b.seen - a.seen);
}
export const inClass = (s: Student, c: Class) => c.sheets.filter(([id]) => s.done[id]).length;
const finished = (s: Student) => CLASSES.some((c) => inClass(s, c) === c.sheets.length);
export const isActive = (s: Student, now = Date.now()) => s.seen >= back(now, 6);
export const isNew = (s: Student, now = Date.now()) => s.joined >= back(now, 6);
export const isQuiet = (s: Student, now = Date.now()) => s.n > 0 && !isActive(s, now) && !finished(s);
export const GROUPS: Record<string, [string, (s: Student) => boolean]> = { all: ['All', () => true], active: ['Active', (s) => isActive(s)], fresh: ['New', (s) => isNew(s)], quiet: ['Quiet', (s) => isQuiet(s)], none: ['Not started', (s) => !s.n], full: ['Finished', finished] };

export type Bar = { name: string; full: string; n: number };
const short = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const long = (t: number) => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
/** How many of these moments fall on each of the last `days` days. */
export const perDay = (at: number[], days: number, now = Date.now()): Bar[] => Array.from({ length: days }, (_, i) => { const from = back(now, days - 1 - i), to = back(now, days - 2 - i); return { name: short(from), full: long(from), n: at.filter((t) => t >= from && t < to).length }; });
/** The same by week, Monday to Sunday. */
export const perWeek = (at: number[], weeks: number, now = Date.now()): Bar[] => Array.from({ length: weeks }, (_, i) => {
  const d = monday(new Date(now)); d.setDate(d.getDate() - 7 * (weeks - 1 - i)); const from = d.getTime(); d.setDate(d.getDate() + 7);
  return { name: short(from), full: 'Week of ' + short(from), n: at.filter((t) => t >= from && t < d.getTime()).length };
});
export const ticks = (S: Student[]) => S.flatMap((s) => Object.values(s.done));
/** When students were last here. */
export function lastSeen(S: Student[], now = Date.now()): Bar[] {
  const edge = [back(now, 0), back(now, 6), back(now, 29), back(now, 89), -Infinity], names = ['Today', 'This week', 'This month', 'Last 3 months', 'Longer ago'];
  return names.map((name, i) => ({ name, full: name, n: S.filter((s) => s.seen >= edge[i] && (!i || s.seen < edge[i - 1])).length }));
}
/** Finished worksheets by weekday (Monday first) and time of day. */
export const TIMES = ['Morning', 'Afternoon', 'Evening', 'Night'];
export function whenDone(S: Student[]) {
  const out = Array.from({ length: 7 }, () => [0, 0, 0, 0]);
  ticks(S).forEach((t) => { const d = new Date(t), h = d.getHours(); out[(d.getDay() + 6) % 7][h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 22 ? 2 : 3]++; });
  return out;
}
/** Each worksheet of a class with how many of its students finished it. */
export function sheetsOf(S: Student[], c: Class) {
  const mine = S.filter((s) => inClass(s, c));
  return { all: mine.length, rows: c.sheets.map(([id, title]) => ({ id, title, n: mine.filter((s) => s.done[id]).length })) };
}
const cell = (x: string | number) => { let t = String(x); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };      // a name like =HYPERLINK(…) must not run as a formula
export const csvRows = (rows: (string | number)[][]) => rows.map((r) => r.map(cell).join(',')).join('\r\n');
export const studentsCsv = (S: Student[]) => csvRows([['Name', 'Email', 'Joined', 'Last here', ...CLASSES.map((c) => `${c.name} (of ${c.sheets.length})`), 'This week', 'Likes'], ...S.map((s) => [s.name, s.email, s.joined ? new Date(s.joined).toISOString() : '', s.seen ? new Date(s.seen).toISOString() : '', ...CLASSES.map((c) => inClass(s, c)), s.week, s.likes])]);
/** A friendly draft in the mentor's own mail app. Nothing is sent from here. */
export function draft(s: Student) {
  const first = s.name.split(/\s+/)[0], c = CLASSES.find((x) => inClass(s, x)) || CLASSES[0], next = c.sheets.find(([id]) => !s.done[id]), sheets = (n: number) => n + (n === 1 ? ' worksheet' : ' worksheets');
  const subject = s.week ? `Well done, ${first}!` : 'Ready for your next 10 minutes?';
  const body = `Hi ${first},\n\n${s.week ? `You finished ${sheets(s.week)} this week. That makes ${s.n} in all. Great work!` : s.n ? `You have already finished ${sheets(s.n)}. Nice going!` : 'Your worksheets are ready when you are.'}${next ? `\n\nA good one to try next is "${next[1]}". It takes about 10 minutes.` : ''}\n\nIf anything feels stuck, just reply and tell me.`;
  return `mailto:${encodeURIComponent(s.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
