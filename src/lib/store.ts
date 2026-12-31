/* Everything the app remembers, in this browser only. One JSON record, shared by all open tabs. */
import { useSyncExternalStore } from 'react';

export type Answer = { id: string; ok: boolean; q: string; a: string };
export type Learn = {
  trail: Record<string, 1>;                    // lectures reached
  seen: string[];                              // lectures played, in order
  plays: Record<string, 1 | 2>;                // each video or Short: 1 started, 2 played to the end
  best: Record<string, [number, number]>;      // quiz key -> [right first time, questions]
  mem: Record<string, [number, number]>;       // missed question -> [step, day it comes back]
  pace: Record<string, number[]>;              // course -> last three lecture-quiz scores
  day: [number, number] | null;                // [day, lectures finished that day]
  last: string;                                // course opened last
  goals: string[];                             // the courses this person chose; empty until chosen
  goal: string;                                // the one of them on screen now
  met: boolean;                                // has opened a course or Reels before
  share?: boolean;                             // anonymous counts: yes or no; empty until asked
  first?: string;                              // the session that is open before Unlock
  sent?: Record<string, 1 | 2>;                // what was already counted, so nothing counts twice
  told: boolean;                               // has seen the page before a first quiz
};
export type Role = 'student' | 'mentor';
export type User = { uid: string; name: string; email: string; role: Role; created: number; seen: number; done: Record<string, number>; reacts: Record<string, number>; learn: Learn; sample?: boolean;
  asked?: number;                              // asked for Full practice
  plan?: number };                             // Full practice opened by the mentor
export type Comment = { id: string; vid: string; uid: string; name: string; text: string; at: number };
export type Message = { id: string; uid: string; name: string; email: string; topic: string; text: string; at: number };
export type Result = { id: string; uid: string; quiz: string; answers: Answer[]; at: number };
export type DB = {
  v: 1; me: string | null; users: Record<string, User>; guest: Learn; comments: Comment[]; messages: Message[]; results: Result[];
  nicks: Record<string, string>;               // uid -> nickname on the leaderboard
  blocked: string[];                           // nicknames that were taken away, never offered again
  read: Record<string, number>;                // dashboard course -> when messages were last opened
  yt?: boolean;                                // Subscribe was tapped on this device, so the button is not shown again
};

const KEY = 'bs-app';
export const freshLearn = (): Learn => ({ trail: {}, seen: [], plays: {}, best: {}, mem: {}, pace: {}, day: null, last: '', goals: [], goal: '', met: false, told: false });
export const emptyDB = (): DB => ({ v: 1, me: null, users: {}, guest: freshLearn(), comments: [], messages: [], results: [], nicks: {}, blocked: [], read: {} });
/** Fills in what older versions did not save. For a while only one course could be chosen. */
export const upgrade = (l?: Partial<Learn>): Learn => ({ ...freshLearn(), ...l, goals: l?.goals || (l?.goal ? [l.goal] : []) });

function load(): DB {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && d.v === 1) {
      for (const u of Object.values(d.users || {}) as { role: string; name: string }[]) if (u.role === 'teacher') { u.role = 'mentor'; if (u.name === 'Teacher') u.name = 'Mentor'; }   // the word older versions saved
      for (const u of Object.values(d.users || {}) as User[]) u.learn = upgrade(u.learn);
      d.guest = upgrade(d.guest);
      if (d.users?.[d.me]?.role === 'mentor') d.me = null;                     // from when the mentor had a profile without a password
      return { ...emptyDB(), ...d };
    }
  } catch { /* unreadable: start clean */ }
  return emptyDB();
}
let db = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

export const getDB = () => db;
/** Change the data. Returns false (and changes nothing) when the browser refuses to save it. */
export function update(change: (d: DB) => void): boolean {
  const next = structuredClone(db);
  change(next);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { return false; }
  db = next;
  emit();
  return true;
}
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { db = load(); emit(); } });

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useDB = () => useSyncExternalStore(subscribe, getDB);
export const meOf = (d: DB): User | null => (d.me && d.users[d.me]) || null;
export const useMe = () => meOf(useDB());
export const learnOf = (d: DB): Learn => meOf(d)?.learn ?? d.guest;
