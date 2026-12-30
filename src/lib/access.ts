/* Who can open what.
   Videos and Shorts: always free, never locked. YouTube does not allow a paid or "subscribe first" step in front of an embedded video.
   Practice (quizzes, worksheets, PDFs): one session and one worksheet are open to everyone. The free Subscribe opens the rest;
   it is a membership of this app, not of a YouTube channel.
   With PAID_PRACTICE on (src/config.ts), the second half of every part and topic is sold as Full practice. */
import { COURSES, MODULES, SHEETS, sessionOf } from '../data/content';
import { PAID_PRACTICE } from '../config';
import { DB, learnOf, meOf } from './store';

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
export const hasPlan = (d: DB) => { const u = meOf(d); return !PAID_PRACTICE || (!!u && (u.role === 'mentor' || !!u.plan)); };
export const joined = (d: DB) => { const u = meOf(d); return !!u && (u.role === 'mentor' || !!u.plan || !!u.reacts.channel); };
const SESSIONS = new Set(COURSES.flatMap((c) => c.ids)), isSession = (v: string) => SESSIONS.has(v);
/** The one session that is open before Subscribe: the first one watched, or else the first one solved. */
export function firstSession(d: DB) { const l = learnOf(d); return l.seen.find(isSession) || Object.keys(l.best).find(isSession) || ''; }
export function practice(d: DB, vid: string): Access {
  const s = sessionOf(vid), first = firstSession(d);
  if (!FREE_SESSIONS.has(s) && !hasPlan(d)) return 'plan';
  return joined(d) || !first || first === s ? 'open' : 'join';
}
/** The quiz on a whole part covers many sessions, so it always comes with Subscribe. */
export const partPractice = (d: DB): Access => (joined(d) ? 'open' : 'join');
export function sheetAccess(d: DB, id: string): Access {
  if (!hasPlan(d) && (id === 'practice' || !FREE_SHEETS.has(id))) return 'plan';
  return joined(d) || id === SHEETS[0].id || meOf(d)?.done[id] ? 'open' : 'join';
}
