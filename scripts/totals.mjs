/* A practice server for the anonymous totals, so `npm run dev` never touches the real ones. Run: npm run totals (add "sample" for made-up counts).
   It answers like Firestore and follows database/insights.rules. Everything is forgotten when it stops. */
import { createServer } from 'node:http';
import { allowed, MENTOR } from './rules.mjs';
const docs = new Map(), id = (name) => name.split('/').pop();
if (process.argv[2] === 'sample') {
  const { readFileSync } = await import('node:fs'), get = (f) => JSON.parse(readFileSync(new URL('../src/data/' + f, import.meta.url)));
  const [l, c, q] = ['lectures.json', 'channel.json', 'quiz.json'].map(get), r = (n) => Math.floor(Math.random() * n);
  for (const v of Object.keys({ ...l.v, ...c.v })) { const a = r(60); docs.set('v_' + v, { a, b: Math.floor(a * (0.25 + Math.random() * 0.7)) }); }
  for (const [t, x] of Object.entries({ ...q.topics, ...c.topics })) x.forEach((_, i) => { const a = r(50); docs.set('q_' + t + (i + 1), { a, b: Math.floor(a * Math.random() * 0.75) }); });
  for (let d = 0; d < 7; d++) docs.set('t_' + d, { a: 20 + r(80), b: 30 + r(120) });
}
/* Made-up website students for the dashboard. The real rules let only the admin read them. */
const people = [], notes = [], said = [];
if (process.argv[2] === 'sample') {
  const { readFileSync } = await import('node:fs'), site = JSON.parse(readFileSync(new URL('../src/admin/website.json', import.meta.url))), r = (n) => Math.floor(Math.random() * n), DAY = 864e5, time = (t) => ({ timestampValue: new Date(t).toISOString() }), text = (s) => ({ stringValue: s });
  const first = 'Aarav Diya Kabir Meera Rohan Sara Vikram Anaya Ishaan Priya Leo Mina Omar Tara Noah Zoya Arjun Lina Dev Nila Sam Ira Yusuf Maya'.split(' '), last = 'Rao Shah Iyer Khan Das Nair Roy'.split(' ');
  for (let i = 0; i < 48; i++) {
    const name = `${first[i % 24]} ${last[r(7)]}`, joined = Date.now() - r(80) * DAY - r(DAY), list = site[i % 6 === 5 ? 1 : 0].sheets, n = i % 9 === 8 ? 0 : i % 6 === 5 ? 1 + r(6) : 1 + Math.floor(Math.random() ** 2 * 47), done = {};
    let at = joined; for (const [k] of list.slice(0, n)) { at += Math.random() ** 2 * 3 * DAY; if (at > Date.now()) break; const d = new Date(at); d.setHours([8, 14, 19, 20, 21, 23][r(6)], r(60)); done[k] = time(Math.min(+d, Date.now())); }
    people.push({ name: 'x/users/p' + i, createTime: new Date(joined).toISOString(), fields: { name: text(name), email: text(i % 10 ? `student${i}@example.com` : ''), created: time(joined), lastSeen: time(Math.min(at, Date.now())), done: { mapValue: { fields: done } }, reacts: { mapValue: { fields: { v_abcdefghijk: time(joined) } } } } });
  }
  [['Feedback', 'The worksheet on filters finally made it click. Thank you!'], ['Question', 'Which session should I do after edge detection?'], ['Idea', 'Could we get one more practice set on camera calibration?'], ['Problem', 'The print button cuts the last line on my phone.']].forEach(([topic, message], i) => notes.push({ name: 'x/feedback/m' + i, fields: { name: text(first[i]), email: text(`student${i + 1}@example.com`), topic: text(topic), message: text(message), at: time(Date.now() - i * 1.3 * DAY - 36e5) } }));
  said.push({ name: 'x/comments/c0', fields: { name: text('Leo'), vid: text('8rKO3HL_FD8'), text: text('The moving cut-off made this so clear.'), at: time(Date.now() - 5 * 36e5) } });
}
createServer(async (req, res) => {
  const say = (code, x) => { res.writeHead(code, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization', 'Content-Type': 'application/json' }); res.end(JSON.stringify(x)); }, no = () => say(403, { error: { status: 'PERMISSION_DENIED' } });
  if (req.method === 'OPTIONS') return say(200, {});
  const url = new URL(req.url, 'http://x'), auth = req.headers.authorization === 'Bearer mentor' ? MENTOR : null;
  if (url.pathname.endsWith('/insights')) {
    if (!allowed('read', { auth })) return no();
    const all = [...docs], from = +(url.searchParams.get('pageToken') || 0), n = +url.searchParams.get('pageSize');
    return say(200, { documents: all.slice(from, from + n).map(([k, d]) => ({ name: 'x/insights/' + k, fields: { a: { integerValue: String(d.a) }, b: { integerValue: String(d.b) } } })), ...(from + n < all.length ? { nextPageToken: String(from + n) } : {}) });
  }
  const kept = { users: people, feedback: notes, comments: said }[url.pathname.split('/').pop()];
  if (kept) return auth ? say(200, { documents: kept }) : no();
  if (req.method !== 'POST') return say(200, { totals: docs.size });
  let text = ''; for await (const part of req) text += part;
  const next = new Map();
  for (const w of JSON.parse(text).writes) {            // all or nothing
    const k = id(w.update.name), was = docs.get(k) || null;
    if (w.currentDocument?.exists && !was) return auth ? say(404, { error: { status: 'NOT_FOUND' } }) : no();
    const now = w.updateMask ? { ...was } : Object.fromEntries(Object.entries(w.update.fields).map(([f, v]) => [f, +v.integerValue]));
    for (const t of w.updateTransforms || []) now[t.fieldPath] = (now[t.fieldPath] || 0) + +t.increment.integerValue;
    if (!allowed(was ? 'update' : 'create', { auth, was, now })) return no();
    next.set(k, now);
  }
  next.forEach((d, k) => docs.set(k, d));
  if (!auth) console.log([...next].map(([k, d]) => k + ' ' + JSON.stringify(d)).join('  '));
  say(200, {});
}).listen(8199, 'localhost', () => console.log('Practice totals on http://localhost:8199'));
