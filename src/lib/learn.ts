/* The learning path. Three findings from learning research shape it:
   - recalling an answer teaches more than seeing it again, so every lecture ends in questions;
   - spacing helps, so a missed question comes back after 1 day, then 3, then 7;
   - small steps with the end in sight get finished, so there is one next step at a time. */
import { COURSES, Course, Part, isLecture, isReel, lecture, question, questionsOf, reelOf, seconds, sessionOf, courseById, versions } from '../data/content';
import type { Answer, Learn } from './store';
import { dayNo } from './util';

export const GAPS = [1, 3, 7];
export const isDone = (l: Learn, vid: string) => !!(l.trail[vid] || l.best[vid]);

export type Status = '' | 'Started' | 'Watched';
/** What the list says about a session, whichever of its versions was played. */
export const sessionStatus = (l: Learn, vid: string): Status => (!l.seen.includes(vid) ? '' : l.trail[vid] ? 'Watched' : 'Started');
/** What one video or Short says about itself. */
export function videoStatus(l: Learn, vid: string): Status {
  if (l.plays[vid] === 2) return 'Watched';
  const only = !isLecture(vid) || versions(vid).length === 1 && sessionOf(vid) === vid;       // nothing else shares its session
  return only && sessionStatus(l, vid) || (l.plays[vid] ? 'Started' : '');
}

export type Next = { part: Part; index: number; vid: string };
export type Progress = { done: number; all: number; next: Next | null };
export function progress(c: Course, l: Learn): Progress {
  let next: Next | null = null;
  for (const part of c.parts) part.ids.forEach((vid, index) => { if (!next && !isDone(l, vid)) next = { part, index, vid }; });
  return { done: c.ids.filter((v) => isDone(l, v)).length, all: new Set(c.ids).size, next };
}
export type Map_ = Record<string, Progress>;
export const progressMap = (l: Learn): Map_ => Object.fromEntries(COURSES.map((c) => [c.id, progress(c, l)]));

export const resume = (l: Learn, m: Map_) => [courseById(l.last), ...COURSES].find((c) => c && m[c.id].done && m[c.id].next) || null;
/** Courses under way first, then the next new ones. */
export function upNext(l: Learn, m: Map_) {
  const r = resume(l, m), open = COURSES.filter((c) => m[c.id].next), from = r ? r.order : -1;
  const fresh = open.filter((c) => !m[c.id].done);
  return [...open.filter((c) => m[c.id].done && c !== r), ...fresh.filter((c) => c.order > from), ...fresh.filter((c) => c.order < from)].slice(0, 3);
}
/** Questions to practise again: never more than three, longest waiting first. */
export const due = (l: Learn, today = dayNo()) => Object.keys(l.mem).filter((id) => l.mem[id][1] <= today && question(id)).sort((a, b) => l.mem[a][1] - l.mem[b][1]).slice(0, 3);
export function remember(l: Learn, a: Answer, today = dayNo()) {
  const e = l.mem[a.id];
  if (!a.ok) l.mem[a.id] = [0, today + GAPS[0]];
  else if (e && e[1] <= today) { if (e[0] + 1 < GAPS.length) l.mem[a.id] = [e[0] + 1, today + GAPS[e[0] + 1]]; else delete l.mem[a.id]; }
}
export function pace(l: Learn, course: string): 'fast' | 'gentle' | 'steady' {
  const p = l.pace[course] || [], n = p.length;
  return n > 1 && p[n - 1] === 3 && p[n - 2] === 3 ? 'fast' : n && p[n - 1] < 2 ? 'gentle' : 'steady';
}
/** The one-minute version of a lecture, or else the Reel that shares the most questions with it. */
export function shorter(vid: string) {
  if (isReel(vid)) return null;
  const own = reelOf(vid);
  if (own) return own;
  const mine = questionsOf(vid);
  let best: string | null = null, most = 0;
  for (const c of COURSES) for (const v of c.ids) {
    const r = v === vid ? null : reelOf(v), n = r ? questionsOf(r).filter((q) => mine.includes(q)).length : 0;
    if (n > most) { most = n; best = r; }
  }
  return best;
}
export type Step = { review?: true; kicker: string; title: string; button: string; course?: Course; to?: string };
export function todayStep(l: Learn, m: Map_, today = dayNo()): Step | null {
  const d = due(l, today).length, r = resume(l, m), c = r || COURSES.find((x) => m[x.id].next);
  if (d) return { review: true, kicker: 'Warm up first', title: d === 1 ? 'Recall 1 idea from before' : `Recall ${d} ideas from before`, button: 'Start' };
  if (!c) return null;
  const vid = m[c.id].next!.vid, to = `/course/${c.id}/${vid}`, title = lecture(vid).title;
  if (l.day && l.day[0] === today && l.day[1] > 0) return { kicker: 'That’s today’s step done', title: 'Rest now, or do one more: ' + title, button: 'One more', course: c, to };
  return { kicker: r ? 'Your next step' : 'A good place to start', title, button: r ? 'Continue' : 'Start', course: c, to };
}
/** What one step costs, instead of how many there are. */
export function eachTakes(p: Part) {
  const t = p.ids.map((v) => Math.max(1, Math.round(seconds(lecture(v).time) / 60))).sort((a, b) => a - b), lo = t[0], hi = t[t.length - 1];
  return lo === hi ? `About ${lo} min each` : `${lo} to ${hi} min each`;
}
export type ReelGroup = { title: string; hue: string; subs: { id: string; title: string; ids: string[]; been: string[] }[] };
/** Every Short on the channel, grouped by subject and part. */
export function reelGroups(l: Learn): ReelGroup[] {
  const out: ReelGroup[] = [], used = new Set<string>();
  for (const c of COURSES) {
    let g = out.find((x) => x.hue === c.cat);
    if (!g) out.push((g = { title: c.subject, hue: c.cat, subs: [] }));
    for (const p of c.parts) {
      const ids = [...new Set(p.ids.map(reelOf).filter((v): v is string => !!v && !used.has(v)))];
      ids.forEach((v) => used.add(v));
      if (ids.length) g.subs.push({ id: p.id, title: p.title === 'The main lectures' ? c.title : p.title, ids, been: ids.filter((v) => isDone(l, sessionOf(v))) });
    }
  }
  return out.filter((g) => g.subs.length);
}
