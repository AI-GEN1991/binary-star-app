/* Finding courses and sessions. The address keeps the search and the subject, so Back, reload and sharing work: /lectures?q=pca&subject=maths */
import { CATS, COURSES, Course, lecture, nameOf, readOf } from '../data/content';

export type View = { q: string; subject: string };
export const readView = (p: URLSearchParams): View => {
  const subject = (p.get('subject') || '').split(',')[0];
  return { q: (p.get('q') || '').slice(0, 80), subject: CATS.some((c) => c.id === subject) ? subject : '' };
};
export function viewPath(v: View) {
  const p = new URLSearchParams();
  if (v.q.trim()) p.set('q', v.q);
  if (v.subject) p.set('subject', v.subject);
  const t = p.toString();
  return '/lectures' + (t ? '?' + t : '');
}
export const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean);
const has = (text: string, ws: string[]) => { const t = text.toLowerCase(); return ws.every((w) => t.includes(w)); };

export type Found = { courses: Course[]; sessions: { course: Course; vid: string }[]; more: number };
const MAX = 24;
/** Courses by name, subject or part, then the sessions themselves: a match in the short name first, then in YouTube's title, then in the idea. */
export function find(v: View): Found {
  const ws = words(v.q), pool = COURSES.filter((c) => !v.subject || c.cat === v.subject);
  if (!ws.length) return { courses: pool, sessions: [], more: 0 };
  const courses = pool.filter((c) => has(c.text, ws)).sort((a, b) => +has(b.title, ws) - +has(a.title, ws) || a.order - b.order);
  const seen = new Set<string>(), hits: { course: Course; vid: string; rank: number }[] = [];
  for (const course of pool) for (const vid of course.ids) {
    if (seen.has(vid)) continue;                                                   // a session can belong to two courses
    const rank = has(nameOf(vid), ws) ? 0 : has(lecture(vid).title, ws) ? 1 : has(nameOf(vid) + ' ' + lecture(vid).title + ' ' + (readOf(vid)?.idea || ''), ws) ? 2 : -1;
    if (rank > -1) { seen.add(vid); hits.push({ course, vid, rank }); }
  }
  hits.sort((a, b) => a.rank - b.rank);
  return { courses, sessions: hits.slice(0, MAX), more: Math.max(0, hits.length - MAX) };
}
