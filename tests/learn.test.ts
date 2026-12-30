import { describe, expect, it } from 'vitest';
import { CHANNEL_VIDEOS, COURSES, SHEETS, isReel, question, questionsOf, readOf, reelOf, sessionOf, versions } from '../src/data/content';
import { due, eachTakes, pace, progress, progressMap, reelGroups, remember, sessionStatus, shorter, todayStep, upNext, videoStatus } from '../src/lib/learn';
import { FREE_SESSIONS, FREE_SHEETS, half, partPractice, practice, sheetAccess } from '../src/lib/access';
import { freeNicks, NICK_A, NICK_B, ranking } from '../src/lib/board';
import { emptyDB, freshLearn, User } from '../src/lib/store';
import { monday } from '../src/lib/util';
import { axis, classOf, courseByKey, csvText, draft } from '../src/dash/data';
import { buildSample } from '../src/dash/sample';
import { pickQuestions } from '../src/lectures/Quiz';

const user = (uid: string, done: Record<string, number> = {}): User => ({ uid, name: uid, email: '', role: 'student', created: 0, seen: Date.now(), done, reacts: {}, learn: freshLearn() });

describe('content', () => {
  it('is complete', () => {
    expect(SHEETS).toHaveLength(48);
    for (const c of COURSES) for (const v of c.ids) { expect(questionsOf(v).length).toBeGreaterThan(0); questionsOf(v).forEach((q) => expect(question(q), q).not.toBeNull()); }
    expect(COURSES.every((c) => new Set(c.parts.flatMap((p) => p.ids)).size === new Set(c.ids).size)).toBe(true);
  });
  it('every quiz has questions', () => COURSES.forEach((c) => c.parts.forEach((part) => { const q = pickQuestions({ kind: 'part', part }); expect(q.length).toBe(part.count); expect(new Set(q.map((x) => x.id)).size).toBe(q.length); })));
});
describe('channel', () => {
  const sessions = [...new Set(COURSES.flatMap((c) => c.ids))];
  it('uses every video and every Short', () => {
    expect(CHANNEL_VIDEOS).toHaveLength(409);
    const shown = new Set([...sessions.flatMap((v) => versions(v).map((x) => x.id)), ...SHEETS.flatMap((s) => s.videos.map((v) => v.id))]);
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
  it('plays its Short first, then the lecture', () => {
    for (const c of COURSES) for (const p of c.parts) {
      const kinds = p.ids.map(isReel), at = kinds.indexOf(false);
      if (at >= 0) expect(kinds.slice(at).some(Boolean), p.title).toBe(false);
      for (const v of p.ids) if (reelOf(v)) expect(versions(v)[0].id).toBe(reelOf(v));
    }
  });
  it('starts with its own short read and a reason to begin', () => {
    const reads = [...new Set(COURSES.flatMap((c) => c.ids))].map(readOf);
    reads.forEach((r) => { expect(r.idea.length).toBeGreaterThan(20); expect(r.idea.length).toBeLessThan(110); expect(r.why.length).toBeGreaterThan(15); expect(r.why.length).toBeLessThan(90); });
    expect(new Set(reads.map((r) => r.idea)).size).toBe(reads.length); expect(new Set(reads.map((r) => r.why)).size).toBe(reads.length);
  });
  it('ends with its own three questions', () => COURSES.forEach((c) => c.parts.forEach((part) => part.ids.forEach((vid) => expect(new Set(pickQuestions({ kind: 'lecture', vid, part, course: c }).map((q) => q.id)).size, vid).toBe(3)))));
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
describe('one session open, the rest after Subscribe', () => {
  const sessions = [...new Set(COURSES.flatMap((c) => c.ids))], ids = [...SHEETS.map((s) => s.id), 'practice'];
  const db = (more: Partial<User> = {}, seen: string[] = []) => { const d = emptyDB(); d.users.a = { ...user('a'), ...more }; d.users.a.learn.seen = seen; d.me = 'a'; return d; };
  const member = { reacts: { channel: true } as never };
  it('opens only the first session watched, and only the first worksheet', () => {
    const d = db({}, [sessions[4], sessions[9]]);
    expect(sessions.filter((v) => practice(d, v) === 'open')).toEqual([sessions[4]]);
    expect(sessions.filter((v) => practice(d, v) === 'join')).toHaveLength(sessions.length - 1);
    expect(ids.filter((s) => sheetAccess(d, s) === 'open')).toEqual([SHEETS[0].id]);
    expect(partPractice(d)).toBe('join');
  });
  it('lets a newcomer start anywhere, and counts a quiz solved without the video', () => {
    expect(practice(db(), sessions[7])).toBe('open');
    const d = db(); d.users.a.learn.best = { 'PLx.0': [1, 3], [sessions[2]]: [3, 3] };
    expect(practice(d, sessions[2])).toBe('open'); expect(practice(d, sessions[3])).toBe('join');
  });
  it('opens everything to a subscriber and the mentor; nothing is paid', () => {
    for (const d of [db(member, sessions.slice(0, 5)), db({ role: 'mentor' }, sessions.slice(0, 5))]) {
      expect(sessions.every((v) => practice(d, v) === 'open')).toBe(true); expect(ids.every((s) => sheetAccess(d, s) === 'open')).toBe(true); expect(partPractice(d)).toBe('open');
    }
  });
  it('keeps an even split ready in case half is sold later', () => {
    expect(Math.abs(FREE_SESSIONS.size / sessions.length - 0.5)).toBeLessThan(0.01);
    expect(Math.abs(FREE_SHEETS.size / SHEETS.length - 0.5)).toBeLessThan(0.03);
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
  it('suggests one step and three courses', () => { const l = freshLearn(), m = progressMap(l); expect(todayStep(l, m)?.course).toBe(COURSES[0]); expect(upNext(l, m)).toHaveLength(3); });
  it('offers an open Reel as a shorter version', () => { const v = COURSES.flatMap((c) => c.ids).find((x) => !isReel(x) && shorter(x)); expect(v && isReel(shorter(v)!)).toBeTruthy(); });
  it('describes every part and groups Reels', () => { COURSES.forEach((c) => c.parts.forEach((p) => expect(eachTakes(p)).toMatch(/min each$/))); const g = reelGroups(freshLearn()); expect(g.length).toBeGreaterThan(1); g.forEach((x) => x.subs.forEach((s) => s.ids.forEach((v) => expect(isReel(v)).toBe(true)))); });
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
    d.users = { a: user('a', { [SHEETS[0].id]: t }), b: user('b', { [SHEETS[0].id]: t }), c: user('c', { [SHEETS[0].id]: old, [SHEETS[1].id]: old }) };
    d.nicks = { a: 'Pixel Fox', b: 'Neon Owl', c: 'Lucky Lynx' };
    expect(ranking(d, 'week').map((r) => [r.nick, r.rank])).toEqual([['Neon Owl', 1], ['Pixel Fox', 1]]);
    expect(ranking(d, 'all')[0].nick).toBe('Lucky Lynx');
    expect(Object.keys(ranking(d, 'all')[0]).some((k) => /name|email/.test(k))).toBe(false);
  });
});
describe('dashboard', () => {
  const d = emptyDB(); buildSample(d);
  it('fills both courses from the sample class', () => { expect(classOf(d, courseByKey('cv')).students.length + classOf(d, courseByKey('aiml')).students.length).toBeGreaterThanOrEqual(24); expect(classOf(d, courseByKey('aiml')).students.length).toBeGreaterThan(4); expect(new Set(Object.values(d.nicks)).size).toBe(Object.keys(d.nicks).length); });
  it('writes a safe CSV and email draft', () => {
    const x = emptyDB(); x.users = { a: { ...user('a'), name: '=1+1, "x"', email: 'a@example.com' } };
    const c = classOf(x, courseByKey('cv'));
    expect(csvText(c).split('\n')[1].startsWith('"\'=1+1, ""x"""')).toBe(true);
    expect(draft(c.students[0], c, 'nudge')).toMatch(/^mailto:a%40example\.com\?subject=.*&body=/);
  });
  it('keeps the axis round', () => { expect(axis(0).top).toBe(1); expect(axis(7)).toEqual({ top: 8, lines: [2, 4, 6, 8] }); });
});
