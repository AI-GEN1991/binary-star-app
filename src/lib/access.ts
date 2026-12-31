/* Who can open what.
   Videos and Shorts: always free, never locked. YouTube does not allow a paid or "subscribe first" step in front of an embedded video.
   Practice (the quiz and the one-page worksheet of a session): one session is open to everyone. The free Unlock opens the rest.
   The Subscribe button is the YouTube channel. It must never open anything here: YouTube does not allow rewards for subscribing.
   With PAID_PRACTICE on (src/config.ts), the second half of every part is sold as Full practice. */
import { COURSES, sessionOf } from '../data/content';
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

export type Access = 'open' | 'join' | 'plan';
export const hasPlan = (d: DB) => { const u = meOf(d); return !PAID_PRACTICE || (!!u && (u.role === 'mentor' || !!u.plan)); };
export const joined = (d: DB) => { const u = meOf(d); return !!u && (u.role === 'mentor' || !!u.plan || !!u.reacts.channel); };
const SESSIONS = new Set(COURSES.flatMap((c) => c.ids)), isSession = (v?: string) => !!v && SESSIONS.has(v);
/** The one session that is open before Unlock: the first one watched, solved or finished. It is saved as `first`; older records are read from their steps. */
export function firstSession(d: DB) { const l = learnOf(d); return isSession(l.first) ? l.first! : l.seen.find(isSession) || [...Object.keys(l.best), ...Object.keys(meOf(d)?.done || {})].find(isSession) || ''; }
export const begin = (d: DB, vid: string) => { const l = learnOf(d), s = firstSession(d) || sessionOf(vid); if (isSession(s)) l.first = s; };
export function practice(d: DB, vid: string): Access {
  const s = sessionOf(vid), first = firstSession(d);
  if (!FREE_SESSIONS.has(s) && !hasPlan(d)) return 'plan';
  return joined(d) || !first || first === s ? 'open' : 'join';
}
/** The quiz on a whole part covers many sessions, so it always comes with Unlock. */
export const partPractice = (d: DB): Access => (joined(d) ? 'open' : 'join');
