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
createServer(async (req, res) => {
  const say = (code, x) => { res.writeHead(code, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization', 'Content-Type': 'application/json' }); res.end(JSON.stringify(x)); }, no = () => say(403, { error: { status: 'PERMISSION_DENIED' } });
  if (req.method === 'OPTIONS') return say(200, {});
  const url = new URL(req.url, 'http://x'), auth = req.headers.authorization === 'Bearer mentor' ? MENTOR : null;
  if (url.pathname.endsWith('/insights')) {
    if (!allowed('read', { auth })) return no();
    const all = [...docs], from = +(url.searchParams.get('pageToken') || 0), n = +url.searchParams.get('pageSize');
    return say(200, { documents: all.slice(from, from + n).map(([k, d]) => ({ name: 'x/insights/' + k, fields: { a: { integerValue: String(d.a) }, b: { integerValue: String(d.b) } } })), ...(from + n < all.length ? { nextPageToken: String(from + n) } : {}) });
  }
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
