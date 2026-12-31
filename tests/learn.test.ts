import { describe, expect, it } from 'vitest';
import { CHANNEL_VIDEOS, COURSES, isReel, question, questionsOf, readOf, reelOf, sessionOf, versions } from '../src/data/content';
import { due, pace, progress, reelGroups, remember, sessionStatus, shorter, videoStatus } from '../src/lib/learn';
import { begin, firstSession, FREE_SESSIONS, half, partPractice, practice } from '../src/lib/access';
import { freeNicks, NICK_A, NICK_B, ranking } from '../src/lib/board';
import { emptyDB, freshLearn, learnOf, User } from '../src/lib/store';
import { monday } from '../src/lib/util';
import { pickQuestions } from '../src/lib/quiz';
import type { Drawing, Page } from '../src/lib/sheets';
import names from '../src/data/names.json';
import sheets from '../src/data/sheets.json';

const user = (uid: string, done: Record<string, number> = {}): User => ({ uid, name: uid, email: '', role: 'student', created: 0, seen: Date.now(), done, reacts: {}, learn: freshLearn() });

const drawings = Object.assign({}, ...Object.values(import.meta.glob<{ default: Record<string, Drawing> }>('../src/data/drawings/*.json', { eager: true })).map((m) => m.default)) as Record<string, Drawing>;
describe('content', () => {
  it('is complete', () => {
    for (const c of COURSES) for (const v of c.ids) { expect(questionsOf(v).length).toBeGreaterThan(0); questionsOf(v).forEach((q) => expect(question(q), q).not.toBeNull()); }
    expect(COURSES.every((c) => new Set(c.parts.flatMap((p) => p.ids)).size === new Set(c.ids).size)).toBe(true);
  });
  it('every quiz has questions', () => COURSES.forEach((c) => c.parts.forEach((part) => { const q = pickQuestions({ kind: 'part', part }); expect(q.length).toBe(part.count); expect(new Set(q.map((x) => x.id)).size).toBe(q.length); })));
});
describe('channel', () => {
  const sessions = [...new Set(COURSES.flatMap((c) => c.ids))];
  it('uses every video and every Short', () => {
    expect(CHANNEL_VIDEOS).toHaveLength(409);
    const shown = new Set(sessions.flatMap((v) => versions(v).map((x) => x.id)));
    expect(CHANNEL_VIDEOS.filter((v) => !shown.has(v))).toEqual([]);
    expect(CHANNEL_VIDEOS.filter(isReel)).toHaveLength(226);
    const reels = reelGroups(freshLearn()).flatMap((g) => g.subs.flatMap((s) => s.ids));
    expect(new Set(reels).size).toBe(226); expect(reels).toHaveLength(226);
  });
  it('counts a short or music version as its lecture', () => {
    const v = sessions.find((x) => versions(x).length === 3)!;
    versions(v).forEach((x) => { expect(sessionOf(x.id)).toBe(v); expect(questionsOf(x.id)).toEqual(questionsOf(v)); });
    expect(isReel(reelOf(v)!)).toBe(true);
  });
  it('has four different answers for every question', () => sessions.flatMap(questionsOf).forEach((id) => { const q = question(id)!; expect(new Set(q.options).size, q.text).toBe(4); expect(q.why).toBeTruthy(); }));
});
describe('every session', () => {
  it('comes with the full lectures first in every part, then the Shorts', () => {
    for (const c of COURSES) for (const p of c.parts) {
      const kinds = p.ids.map(isReel), at = kinds.indexOf(true);
      if (at >= 0) expect(kinds.slice(at).every(Boolean), p.title).toBe(true);
    }
  });
  it('starts with its own short read and a reason to begin', () => {
    const reads = [...new Set(COURSES.flatMap((c) => c.ids))].map(readOf);
    reads.forEach((r) => { expect(r.idea.length).toBeGreaterThan(20); expect(r.idea.length).toBeLessThan(110); expect(r.why.length).toBeGreaterThan(15); expect(r.why.length).toBeLessThan(90); });
    expect(new Set(reads.map((r) => r.idea)).size).toBe(reads.length); expect(new Set(reads.map((r) => r.why)).size).toBe(reads.length);
  });
  it('ends with its own three questions', () => COURSES.forEach((c) => c.parts.forEach((part) => part.ids.forEach((vid) => expect(new Set(pickQuestions({ kind: 'lecture', vid, part, course: c }).map((q) => q.id)).size, vid).toBe(3)))));
});
describe('worksheets', () => {
  const all = sheets as unknown as Record<string, Page>, pics = drawings, title = names as Record<string, string>, sessions = [...new Set(COURSES.flatMap((c) => c.ids))];
  it('gives every session its own page about one concept', () => {
    for (const x of [all, pics, title]) expect(Object.keys(x).sort()).toEqual([...sessions].sort());
    expect(new Set(Object.values(title)).size).toBe(sessions.length);
    for (const [id, words] of Object.entries(all)) {
      const p = { ...words, ...pics[id], t: title[id] };
      expect(p.t.length, p.t).toBeLessThan(45); expect(p.x.length, p.t).toBeGreaterThan(30); expect(p.x.length, p.t).toBeLessThan(200); expect(p.p, p.t).toMatch(/^<svg viewBox="[-\d. ]+">.+<\/svg>$/); expect(p.p, p.t).not.toMatch(/="[^"]*(NaN|undefined|Infinity)/);
      expect(p.a.length, p.t).toBeGreaterThan(12); expect(p.a, p.t).not.toMatch(/undefined|NaN[,)]|Infinity|_|\*/);
      expect(p.q, p.t).toHaveLength(3); p.q.forEach(([q, a]) => { expect(q, p.t).toMatch(/[?.:”…]$/); expect(q.length, q).toBeLessThan(135); expect(a.length, q).toBeGreaterThan(0); expect(a.length, q).toBeLessThan(95); });
    }
  });
});
describe('watched status', () => {
  const all = [...new Set(COURSES.flatMap((c) => c.ids))], two = all.find((v) => !isReel(v) && reelOf(v))!, lone = all.find((v) => versions(v).length === 1)!;
  it('keeps the Short and its lecture apart', () => {
    const l = freshLearn(); l.plays[reelOf(two)!] = 2; l.plays[two] = 1; l.seen = [two];
    expect(videoStatus(l, reelOf(two)!)).toBe('Watched'); expect(videoStatus(l, two)).toBe('Started'); expect(sessionStatus(l, two)).toBe('Started');
    l.trail[two] = 1; expect(sessionStatus(l, two)).toBe('Watched');
  });
  it('knows videos watched before this was saved, and never counts a quiz alone', () => {
    const l = freshLearn(); l.trail[lone] = 1; expect(videoStatus(l, lone)).toBe(''); expect(sessionStatus(l, lone)).toBe('');
    l.seen = [lone]; expect(videoStatus(l, lone)).toBe('Watched'); expect(videoStatus(l, 'not-in-a-course')).toBe('');
  });
});
describe('one session open, the rest after Unlock', () => {
  const sessions = [...new Set(COURSES.flatMap((c) => c.ids))];
  const db = (more: Partial<User> = {}, seen: string[] = []) => { const d = emptyDB(); d.users.a = { ...user('a'), ...more }; d.users.a.learn.seen = seen; d.me = 'a'; return d; };
  const member = { reacts: { channel: true } as never };
  it('opens the quiz and worksheet of the first session watched, and no other', () => {
    const d = db({}, [sessions[4], sessions[9]]);
    expect(sessions.filter((v) => practice(d, v) === 'open')).toEqual([sessions[4]]);
    expect(sessions.filter((v) => practice(d, v) === 'join')).toHaveLength(sessions.length - 1);
    expect(partPractice(d)).toBe('join');
  });
  it('lets a newcomer start anywhere, and counts a quiz or worksheet finished without the video', () => {
    expect(practice(db(), sessions[7])).toBe('open');
    const d = db(); d.users.a.learn.best = { 'PLx.0': [1, 3], [sessions[2]]: [3, 3] };
    expect(practice(d, sessions[2])).toBe('open'); expect(practice(d, sessions[3])).toBe('join');
    const s = db({ done: { a01: 1, [sessions[5]]: 1 } }); expect(practice(s, sessions[5])).toBe('open'); expect(practice(s, sessions[6])).toBe('join');
  });
  it('keeps the same first session, also when another one is watched before it', () => {
    const d = db(); begin(d, sessions[0]); const l = learnOf(d); l.seen.push(sessions[4]); begin(d, sessions[4]);
    expect(firstSession(d)).toBe(sessions[0]); expect(practice(d, sessions[0])).toBe('open'); expect(practice(d, sessions[4])).toBe('join');
    const old = db(); learnOf(old).seen = [sessions[2], sessions[3]]; begin(old, sessions[5]); expect(firstSession(old)).toBe(sessions[2]);
  });
  it('opens everything after the free Unlock; nothing is paid', () => {
    for (const d of [db(member, sessions.slice(0, 5)), db({ role: 'mentor' }, sessions.slice(0, 5))]) {
      expect(sessions.every((v) => practice(d, v) === 'open')).toBe(true); expect(partPractice(d)).toBe('open');
    }
  });
  it('keeps an even split ready in case half is sold later', () => {
    expect(Math.abs(FREE_SESSIONS.size / sessions.length - 0.5)).toBeLessThan(0.01);
    COURSES.forEach((c) => expect(c.ids.some((v) => FREE_SESSIONS.has(v)), c.title).toBe(true));
    expect([...half([['a', 'b'], ['a', 'c', 'd']])]).toEqual(['a', 'c']);
  });
});
describe('learning path', () => {
  it('never locks a video: the path always has a next step until the end', () => {
    const c = COURSES[0], l = freshLearn();
    for (let n = 0; n < c.ids.length; n++) { const p = progress(c, l); expect(p.done).toBe(n); l.trail[p.next!.vid] = 1; }
    expect(progress(c, l).next).toBeNull();
  });
  it('brings a missed question back after 1, 3 and 7 days, then lets it go', () => {
    const l = freshLearn(), id = questionsOf(COURSES[0].ids[0])[0], a = (ok: boolean) => ({ id, ok, q: '', a: '' });
    remember(l, a(false), 100); expect(due(l, 100)).toEqual([]); expect(due(l, 101)).toEqual([id]);
    remember(l, a(true), 100); expect(l.mem[id]).toEqual([0, 101]);            // too early to count
    remember(l, a(true), 101); expect(l.mem[id]).toEqual([1, 104]);
    remember(l, a(true), 104); expect(l.mem[id]).toEqual([2, 111]);
    remember(l, a(true), 111); expect(l.mem[id]).toBeUndefined();
  });
  it('asks at most three review questions', () => { const l = freshLearn(); COURSES[0].ids.flatMap(questionsOf).slice(0, 8).forEach((q) => { l.mem[q] = [0, 1]; }); expect(due(l, 5).length).toBe(3); });
  it('adapts the pace', () => { const l = freshLearn(); expect(pace(l, 'x')).toBe('steady'); l.pace.x = [3, 3]; expect(pace(l, 'x')).toBe('fast'); l.pace.x = [3, 3, 1]; expect(pace(l, 'x')).toBe('gentle'); });
  it('offers an open Reel as a shorter version', () => { const v = COURSES.flatMap((c) => c.ids).find((x) => !isReel(x) && shorter(x)); expect(v && isReel(shorter(v)!)).toBeTruthy(); });
  it('groups Shorts', () => { const g = reelGroups(freshLearn()); expect(g.length).toBeGreaterThan(1); g.forEach((x) => x.subs.forEach((s) => s.ids.forEach((v) => expect(isReel(v)).toBe(true)))); });
});
describe('leaderboard', () => {
  it('never offers a name that is taken or removed, even when names run out', () => {
    const d = emptyDB(); let i = 0;
    for (const a of NICK_A) for (const b of NICK_B) if (i++ % 2) d.nicks['u' + i] = a + ' ' + b; else d.blocked.push(a + ' ' + b);
    const no = new Set([...Object.values(d.nicks), ...d.blocked]), got = freeNicks(d);
    expect(got).toHaveLength(6); expect(new Set(got).size).toBe(6); got.forEach((n) => expect(no.has(n)).toBe(false));
  });
  it('ranks by worksheets, shares places, and carries no names or emails', () => {
    const d = emptyDB(), t = Date.now(), old = monday().getTime() - 1;
    d.users = { a: user('a', { one: t }), b: user('b', { one: t }), c: user('c', { one: old, two: old }) };
    d.nicks = { a: 'Pixel Fox', b: 'Neon Owl', c: 'Lucky Lynx' };
    expect(ranking(d, 'week').map((r) => [r.nick, r.rank])).toEqual([['Neon Owl', 1], ['Pixel Fox', 1]]);
    expect(ranking(d, 'all')[0].nick).toBe('Lucky Lynx');
    expect(Object.keys(ranking(d, 'all')[0]).some((k) => /name|email/.test(k))).toBe(false);
  });
});
