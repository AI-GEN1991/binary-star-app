import { describe, expect, it } from 'vitest';
import { COURSES, isReel, reelOf, versions } from '../src/data/content';
import { chosen, current, progressMap, reelGroups } from '../src/lib/learn';
import { freshLearn, upgrade } from '../src/lib/store';
import { nextIn, partOf, watchPath } from '../src/lectures/Watch';
import { plan } from '../src/lectures/Reels';
import { readView, viewPath } from '../src/lectures/Catalogue';
import { lessonOf, POSTS } from '../src/pages/Posts';

describe('the full-screen player', () => {
  it('leads through every session of a course once, then ends', () => {
    COURSES.forEach((c) => {
      const met: string[] = [];
      for (let v: string | undefined = c.parts[0].ids[0]; v && met.length <= 999; v = nextIn(c, v)) met.push(v);
      expect(met).toEqual(c.parts.flatMap((p) => p.ids));
      met.forEach((v) => { expect(partOf(c, v)).toBeTruthy(); expect(versions(v).length).toBeGreaterThan(0); });
    });
    expect(watchPath(COURSES[0], 'x')).toBe(`/course/${COURSES[0].id}/x`);
  });
  it('plays the full lecture of a session if there is one, or else its Short', () => COURSES.flatMap((c) => c.ids).forEach((id) => { const v = versions(id); expect(v[0].id).toBe(id); expect(v[0].label).toBe(v.some((x) => x.label === 'Lecture') ? 'Lecture' : 'Short'); }));
  it('has a feed for every group of Shorts, for the mix and for one Short, and none for a wrong address', () => {
    const groups = reelGroups(freshLearn());
    groups.flatMap((g) => g.subs).forEach((s) => { const p = plan(s.id); expect(p?.ids).toHaveLength(s.ids.length); expect(p?.ids.every(isReel)).toBe(true); });
    expect(plan('mix')?.ids).toHaveLength(20);
    expect(plan('one-' + groups[0].subs[0].ids[0])?.ids).toHaveLength(1);
    expect(plan('nothing')).toBeNull();
  });
  it('opens a lesson for every post', () => POSTS.forEach(([, id]) => expect(lessonOf(id)).toMatch(/^\/course\//)));
  it('keeps a search in the address', () => { const v = readView(new URLSearchParams('q=pca&subject=maths')); expect(viewPath(v)).toBe('/lectures?q=pca&subject=maths'); expect(viewPath(readView(new URLSearchParams()))).toBe('/lectures'); });
});
describe('chosen courses', () => {
  it('shows only the Shorts of the chosen course', () => {
    for (const c of COURSES) {
      const g = reelGroups(freshLearn(), [c]), ids = new Set(c.parts.flatMap((p) => p.ids).flatMap((v) => reelOf(v) || []));
      expect(g.length).toBeLessThan(2); expect(new Set(g.flatMap((x) => x.subs.flatMap((s) => s.ids)))).toEqual(ids);
      g.forEach((x) => x.subs.forEach((s) => expect(c.parts.some((p) => p.id === s.id)).toBe(true)));
    }
  });
  it('starts without a course, and keeps the one an older version saved', () => { expect(freshLearn().goals).toEqual([]); expect(upgrade({ goal: 'first-steps' }).goals).toEqual(['first-steps']); expect(upgrade(undefined).goals).toEqual([]); });
  it('keeps to the chosen courses, and moves on when one is finished', () => {
    const [a, b] = COURSES, l = { ...freshLearn(), goals: [a.id, 'gone', b.id], goal: a.id };
    expect(chosen(l)).toEqual([a, b]); expect(current(l, progressMap(l))).toBe(a);
    a.ids.forEach((v) => { l.trail[v] = 1; }); expect(current(l)).toBe(a); expect(current(l, progressMap(l))).toBe(b);
    b.ids.forEach((v) => { l.trail[v] = 1; }); expect(current(l, progressMap(l))).toBeUndefined(); expect(current(freshLearn())).toBeUndefined();
  });
});
