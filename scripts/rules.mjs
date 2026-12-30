/* Runs database/insights.rules as written: the rules language is close enough to JavaScript for these few lines. Used by the tests and the practice server. */
import { readFileSync } from 'node:fs';
const text = readFileSync(new URL('../database/insights.rules', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/([\w.]+) is int\b/g, 'Number.isInteger($1)');
const start = text.indexOf('{', text.indexOf('match /insights/{id}') + 'match /insights/{id}'.length);
const body = text.slice(start + 1, text.lastIndexOf('}')), first = body.indexOf('allow ');
const functions = body.slice(0, first), rules = [...body.slice(first).matchAll(/allow ([\w, ]+): if ([^;]+);/g)].map((m) => [m[1].split(/,\s*/), new Function('request', 'resource', `${functions}; return (${m[2]});`)]);
if (rules.length !== (body.match(/\ballow\b/g) || []).length) throw new Error('A rule could not be read');
const keys = { keys() { const k = Object.keys(this); return { hasOnly: (l) => k.every((x) => l.includes(x)), hasAll: (l) => l.every((x) => k.includes(x)) }; } };
const data = (d) => d && Object.assign(Object.create(keys), d);
/** what: read, create, update or delete. A rule that fails to run says no, as in Firestore. */
export const allowed = (what, { auth = null, was = null, now = null }) => rules.some(([list, ok]) => { try { return list.includes(what) && ok({ auth, resource: { data: data(now) } }, was && { data: data(was) }) === true; } catch { return false; } });
export const MENTOR = { token: { email: 'mentor@example.com', email_verified: true } };
