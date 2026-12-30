import { describe, expect, it } from 'vitest';
import { commitBody, DOCS, plus, Sent } from '../src/lib/insights';
import { axis } from '../src/admin/Charts';
import { isAdmin } from '../src/admin/lock';
import { CLASSES, draft, GROUPS, isQuiet, lastSeen, perDay, perWeek, Raw, sheetsOf, studentsCsv, studentsOf, ticks, whenDone } from '../src/admin/people';
import { ALL_IDS, courses, csv, days, journey, lengths, missing, MIN, overall, questions, stops, tips, Totals, videos } from '../src/admin/report';
import { mentorEmail } from '../src/config';
import { COURSES, question } from '../src/data/content';
import { allowed, MENTOR } from '../scripts/rules.mjs';

const sunday = new Date(2027, 0, 3);
describe('counting', () => {
  it('counts a start and a finish once each', () => {
    const sent: Sent = {};
    expect(plus(sent, 'v_x', false, sunday)).toEqual([['v_x', 1, 0], ['t_0', 1, 0]]);
    sent.v_x = 1;
    expect(plus(sent, 'v_x', false, sunday)).toEqual([]);
    expect(plus(sent, 'v_x', true, sunday)).toEqual([['v_x', 0, 1]]);
    sent.v_x = 2;
    expect(plus(sent, 'v_x', true, sunday)).toEqual([]);
    expect(plus({}, 'v_x', true, sunday)).toEqual([['v_x', 1, 1], ['t_0', 1, 0]]);      // started before saying yes
  });
  it('counts a question on the first try only', () => {
    expect(plus({}, 'q_a1', true, sunday)).toEqual([['q_a1', 1, 1], ['t_0', 0, 1]]);
    expect(plus({ q_a1: 1 }, 'q_a1', true, sunday)).toEqual([]);
    expect(plus({ q_a1: 2 }, 'q_a1', false, sunday)).toEqual([]);
  });
  it('sends nothing but totals to add to', () => {
    const body = commitBody(plus({}, 'v_x', false, sunday));
    expect(JSON.parse(body).writes[0]).toEqual({ update: { name: DOCS + '/insights/v_x', fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: [{ fieldPath: 'a', increment: { integerValue: '1' } }, { fieldPath: 'b', increment: { integerValue: '0' } }], currentDocument: { exists: true } });
    expect(body).not.toMatch(/uid|name":"(?!projects)|email|nick/);
  });
});
describe('database rules', () => {
  const was = { a: 5, b: 2 }, other = { token: { email: 'someone@example.com', email_verified: true } }, unproven = { token: { ...MENTOR.token, email_verified: false } };
  it('let anyone add one to a total that exists', () => {
    for (const now of [{ a: 6, b: 2 }, { a: 5, b: 3 }, { a: 6, b: 3 }]) expect(allowed('update', { was, now })).toBe(true);
  });
  it('refuse everything else from anyone but the mentor', () => {
    for (const now of [{ a: 7, b: 2 }, { a: 5, b: 2 }, { a: 4, b: 2 }, { a: 6, b: 1 }, { a: 0, b: 0 }, { a: 6 }, { a: 6, b: 2, name: 'x' }, { a: '6', b: 2 }, { a: 5.5, b: 2 }, {}]) for (const auth of [null, other, unproven]) expect(allowed('update', { auth, was, now }), JSON.stringify(now)).toBe(false);
    for (const auth of [null, other, unproven]) { expect(allowed('read', { auth })).toBe(false); expect(allowed('create', { auth, now: { a: 0, b: 0 } })).toBe(false); expect(allowed('delete', { auth, was })).toBe(false); }
  });
  it('let the mentor read, set up and start again', () => {
    expect(allowed('read', { auth: MENTOR })).toBe(true); expect(allowed('create', { auth: MENTOR, now: { a: 0, b: 0 } })).toBe(true); expect(allowed('update', { auth: MENTOR, was, now: { a: 0, b: 0 } })).toBe(true);
  });
});
describe('report', () => {
  const zero = (): Totals => Object.fromEntries(ALL_IDS.map((id) => [id, { a: 0, b: 0 }])), c = COURSES.find((x) => x.parts.flatMap((p) => p.ids).length > 3)!, ids = [...new Set(c.parts.flatMap((p) => p.ids))];
  it('has one total for each video, question and weekday', () => { expect(new Set(ALL_IDS).size).toBe(ALL_IDS.length); expect(ALL_IDS.length).toBe(409 + 667 + 7); expect(missing({})).toHaveLength(ALL_IDS.length); expect(missing(zero())).toEqual([]); expect(ALL_IDS.filter((x) => x.startsWith('q_')).every((x) => question(x.slice(2)))).toBe(true); });
  it('shows nothing below the smallest count', () => {
    const t = zero();
    t['v_' + ids[0]] = { a: MIN - 1, b: 1 }; t.q_maths1 = { a: MIN - 1, b: MIN - 1 }; t.t_1 = { a: 5, b: 4 };
    expect([videos(t), questions(t), stops(t), days(t), tips(t), courses(t), lengths(t)]).toEqual([[], [], [], [], [], [], []]); expect(overall(t)).toEqual({ finish: null, right: null }); expect(journey(t, c).every((x) => x.start === null && x.finish === null && x.right === null)).toBe(true);
    expect(csv(t).split('\r\n')).toHaveLength(1);
  });
  it('finds the weak video, question and stop', () => {
    const t = zero();
    t['v_' + ids[0]] = { a: 40, b: 36 }; t['v_' + ids[1]] = { a: 38, b: 8 }; t['v_' + ids[2]] = { a: 10, b: 9 }; t.q_maths1 = { a: 20, b: 13 }; t.q_maths2 = { a: 20, b: 2 }; t.t_0 = { a: 30, b: 10 }; t.t_3 = { a: 10, b: 10 };
    expect(videos(t).map((r) => r.pct)).toEqual([21, 90, 90]);
    expect(questions(t).map((r) => [r.id, r.pct])).toEqual([['maths1', 65], ['maths2', 10]]);
    expect(stops(t)[0].pct).toBeGreaterThanOrEqual(74);
    expect(days(t).map((d) => [d.n, d.m])).toEqual([[0, 0], [0, 0], [10, 10], [0, 0], [0, 0], [0, 0], [30, 10]]);
    expect(tips(t)).toHaveLength(3);
  });
});
describe('course by course', () => {
  it('adds up a course and follows its sessions', () => {
    const c = COURSES.find((x) => x.id === 'first-steps')!, ids = c.parts.flatMap((p) => p.ids), t: Totals = { ['v_' + ids[0]]: { a: 40, b: 30 }, ['v_' + ids[1]]: { a: 20, b: 10 }, ['v_' + ids[2]]: { a: 4, b: 4 } }, j = journey(t, c);
    expect(j.slice(0, 3).map((x) => [x.start, x.finish, x.lost])).toEqual([[100, 75, 50], [50, 50, 80], [null, null, 0]]);
    expect(courses(t).find((x) => x.c === c)!.finish).toEqual({ pct: 69, n: 64 }); expect(overall(t).finish!.pct).toBe(69); expect(overall(t, 'maths').finish).toBeNull();
    expect(lengths(t)).toEqual([{ name: 'Shorts', pct: 69, n: 64 }]);
  });
});
describe('who may open the dashboard', () => {
  it('only the one account, with a checked address', () => {
    expect(isAdmin({ email: mentorEmail(), emailVerified: true })).toBe(true); expect(isAdmin({ email: mentorEmail().toUpperCase(), emailVerified: true })).toBe(true);
    for (const u of [{ email: mentorEmail(), emailVerified: false }, { email: 'x' + mentorEmail(), emailVerified: true }, { email: 'someone@example.com', emailVerified: true }, { email: '', emailVerified: true }, { email: null, emailVerified: true }]) expect(isAdmin(u)).toBe(false);
  });
});
describe('website students', () => {
  const now = new Date(2027, 0, 13, 15).getTime(), day = (n: number, h = 10) => new Date(2027, 0, 13 - n, h).getTime(), [a, b] = CLASSES[0].sheets.map((s) => s[0]);
  const raw = (id: string, v: Record<string, unknown>): Raw => ({ id, made: day(30), v });
  const S = studentsOf([raw('one', { name: '=1+1, "x"', email: 'a@example.com', lastSeen: day(0), created: day(2), done: { [a]: day(0), [b]: day(9, 20), old: day(1) }, reacts: { v_x: 1, channel: 1 } }), raw('two', { lastSeen: day(20), created: day(25), done: { [a]: day(21) } }), raw('three', {})], now);
  it('reads each student and the week', () => {
    expect(S.map((s) => [s.uid, s.n, s.week, s.before, s.likes])).toEqual([['one', 2, 1, 1, 1], ['two', 1, 0, 0, 0], ['three', 0, 0, 0, 0]]); expect(S[2].name).toBe('No name');
    expect(S.map((s) => isQuiet(s, now))).toEqual([false, true, false]); expect(S.filter(GROUPS.none[1])).toHaveLength(1);
  });
  it('puts every moment in one day, week and time of day', () => {
    const at = ticks(S), sum = (l: number[]) => l.reduce((x, n) => x + n, 0);
    expect(sum(perDay(at, 30, now).map((d) => d.n))).toBe(3); expect(perDay(at, 7, now).map((d) => d.n)).toEqual([0, 0, 0, 0, 0, 0, 1]); expect(perWeek(at, 4, now).map((d) => d.n)).toEqual([1, 0, 1, 1]);
    expect(lastSeen(S, now).map((x) => x.n)).toEqual([1, 0, 1, 0, 1]); expect(sum(whenDone(S).flat())).toBe(3); expect(whenDone(S)[0][2]).toBe(1);
    expect(sheetsOf(S, CLASSES[0]).rows.slice(0, 3).map((x) => x.n)).toEqual([2, 1, 0]);
  });
  it('writes a safe CSV and email draft', () => {
    expect(studentsCsv(S).split('\r\n')[1].startsWith('"\'=1+1, ""x"""')).toBe(true);
    expect(draft(S[0])).toMatch(/^mailto:a%40example\.com\?subject=.*&body=/);
  });
  it('keeps the axis round', () => { expect(axis(0).top).toBe(1); expect(axis(7)).toEqual({ top: 8, lines: [2, 4, 6, 8] }); expect(axis(100)).toEqual({ top: 100, lines: [25, 50, 75, 100] }); });
});
