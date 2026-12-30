import { describe, expect, it } from 'vitest';
import { commitBody, DOCS, plus, Sent } from '../src/lib/insights';
import { ALL_IDS, csv, days, missing, MIN, questions, stops, tips, Totals, videos } from '../src/mentor/report';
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
    expect([videos(t), questions(t), stops(t), days(t), tips(t)]).toEqual([[], [], [], [], []]);
    expect(csv(t).split('\r\n')).toHaveLength(1);
  });
  it('finds the weak video, question and stop', () => {
    const t = zero();
    t['v_' + ids[0]] = { a: 40, b: 36 }; t['v_' + ids[1]] = { a: 38, b: 8 }; t['v_' + ids[2]] = { a: 10, b: 9 }; t.q_maths1 = { a: 20, b: 13 }; t.q_maths2 = { a: 20, b: 2 }; t.t_0 = { a: 30, b: 10 }; t.t_3 = { a: 10, b: 10 };
    expect(videos(t).map((r) => r.pct)).toEqual([21, 90, 90]);
    expect(questions(t).map((r) => [r.id, r.pct])).toEqual([['maths1', 65], ['maths2', 10]]);
    expect(stops(t)[0].pct).toBeGreaterThanOrEqual(74);
    expect(days(t).map((d) => d.pct)).toEqual([0, 0, 50, 0, 0, 0, 100]);
    expect(tips(t)).toHaveLength(3);
  });
});
