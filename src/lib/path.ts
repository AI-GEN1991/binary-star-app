/* A course as a line of sessions, and the addresses that open them. */
import { COURSES, Course, sessionOf } from '../data/content';

export const watchPath = (course: Course, vid: string) => `/course/${course.id}/${vid}`;
export const coursePath = (course: Course) => `/course/${course.id}`;
/** Every session of a course, in the order it is learned. */
export const stopsOf = (course: Course) => course.parts.flatMap((p) => p.ids);
export const partOf = (course: Course, vid: string) => course.parts.find((p) => p.ids.includes(vid));
/** The session after this one, across the parts of the course. */
export const nextIn = (course: Course, vid: string): string | undefined => { const all = stopsOf(course); return all[all.indexOf(vid) + 1]; };
/** The session a video belongs to, with its quiz and worksheet. */
export const lessonOf = (id: string) => { const v = sessionOf(id), c = COURSES.find((x) => x.ids.includes(v)); return c && watchPath(c, v); };
