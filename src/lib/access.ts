/* Who can open what.
   Videos: always free, never locked. YouTube does not allow a paid or "subscribe first" step in front of an embedded video.
   Practice (quizzes, worksheets, PDFs): the first half of every series is free, the second half is Full practice.
   After three videos, practice also asks for the free Subscribe, which is a membership of this app, not of a YouTube channel. */
import { COURSES, MODULES, sessionOf } from '../data/content';
import { DB, learnOf, meOf } from './store';

export const TRY_VIDEOS = 3;
/** Splits lists into free and paid so that the whole comes out at half, and every list starts free. */
export function half(lists: string[][]): Set<string> {
  const free = new Set<string>(), seen = new Set<string>();
  for (const list of lists) {
    const fresh = [...new Set(list)].filter((x) => !seen.has(x));       // a lecture shared by two courses is decided once
    if (!fresh.length) continue;
    fresh.forEach((x) => seen.add(x));
    const n = Math.min(fresh.length, Math.max(1, Math.round(seen.size / 2) - free.size));
    fresh.slice(0, n).forEach((x) => free.add(x));
  }
  return free;
}
export const FREE_SESSIONS = half(COURSES.flatMap((c) => c.parts.map((p) => p.ids)));
export const FREE_SHEETS = half(MODULES.map((m) => m.sheets.map((s) => s.id)));

export type Access = 'open' | 'join' | 'plan';
export const hasPlan = (d: DB) => { const u = meOf(d); return !!u && (u.role === 'mentor' || !!u.plan); };
export const joined = (d: DB) => { const u = meOf(d); return !!u && (u.role === 'mentor' || !!u.plan || !!u.reacts.channel); };
/** Practice for one lecture. The first three lectures someone watches stay open without Subscribe. */
export function practice(d: DB, vid: string): Access {
  const s = sessionOf(vid);
  if (!FREE_SESSIONS.has(s) && !hasPlan(d)) return 'plan';
  const seen = learnOf(d).seen;
  return joined(d) || seen.length < TRY_VIDEOS || seen.slice(0, TRY_VIDEOS).includes(s) ? 'open' : 'join';
}
export function sheetAccess(d: DB, id: string): Access {
  if (!hasPlan(d) && (id === 'practice' || !FREE_SHEETS.has(id))) return 'plan';
  return joined(d) || learnOf(d).seen.length < TRY_VIDEOS || meOf(d)?.done[id] ? 'open' : 'join';
}
