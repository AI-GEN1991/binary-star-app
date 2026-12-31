import { describe, expect, it } from 'vitest';
import { COURSES, isReel, nameOf, reelOf, versions } from '../src/data/content';
import type { Drawing } from '../src/lib/sheets';
import { chosen, current, progressMap, reelGroups } from '../src/lib/learn';
import { freshLearn, upgrade } from '../src/lib/store';
import { lessonOf, nextIn, partOf, watchPath } from '../src/lib/path';
import { POSTS } from '../src/lib/posts';
import { find, readView, viewPath } from '../src/lib/search';
import { plan } from '../src/lib/shorts';

const drawings = Object.assign({}, ...Object.values(import.meta.glob<{ default: Record<string, Drawing> }>('../src/data/drawings/*.json', { eager: true })).map((m) => m.default)) as Record<string, Drawing>;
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
    const l = freshLearn(), groups = reelGroups(l);
    groups.flatMap((g) => g.subs).forEach((s) => { const p = plan(s.id, l); expect(p?.ids).toHaveLength(s.ids.length); expect(p?.ids.every(isReel)).toBe(true); });
    expect(plan('mix', l)?.ids).toHaveLength(20);
    expect(plan('one-' + groups[0].subs[0].ids[0], l)?.ids).toHaveLength(1);
    expect(plan('nothing', l)).toBeNull();
  });
  it('opens a lesson for every post', () => POSTS.forEach(([, id]) => expect(lessonOf(id)).toMatch(/^\/course\//)));
  it('keeps a search in the address', () => { const v = readView(new URLSearchParams('q=pca&subject=maths')); expect(viewPath(v)).toBe('/lectures?q=pca&subject=maths'); expect(viewPath(readView(new URLSearchParams()))).toBe('/lectures'); });
});
describe('names and search', () => {
  const all = COURSES.flatMap((c) => c.ids), seen = (q: string, subject = '') => find({ q, subject });
  it('gives every session its own short name', () => { const names = new Map(all.map((v) => [v, nameOf(v)])); expect(new Set(names.values()).size).toBe(new Set(all).size); names.forEach((n) => expect(n.length).toBeLessThan(40)); });
  it('has a drawing for every session that still reads in a small picture', () => all.forEach((v) => {
    const d = (drawings)[v], small = d.m ? /viewBox="([^"]+)"/.exec(d.m)![1].split(' ').map(Number) : d.s || d.f;
    [d.f, small].forEach((f) => { expect(f).toHaveLength(4); expect(f[2] > 0 && f[3] > 0, v).toBe(true); });
    expect(small[3] * Math.min(56 / small[2], 34 / small[3]), nameOf(v)).toBeGreaterThan(13.9);      // its height in a 74 x 50 picture
  }));
  it('finds every session by its own name', () => all.forEach((v) => { const r = seen(nameOf(v)); expect(r.sessions.some((x) => x.vid === v), nameOf(v)).toBe(true); }));
  it('shows every course without a search, one subject with a subject, and nothing for nonsense', () => {
    expect(seen('').courses).toHaveLength(COURSES.length); expect(seen('').sessions).toHaveLength(0);
    expect(seen('', 'maths').courses.every((c) => c.cat === 'maths')).toBe(true); expect(seen('', 'maths').courses.length).toBeGreaterThan(0);
    const none = seen('zzqqxx'); expect(none.courses.length + none.sessions.length + none.more).toBe(0);
  });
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
