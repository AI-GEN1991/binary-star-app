/* The admin's side: Google sign-in, then reading. Only one account may look: the address in config.ts.
   This page refuses every other account before it asks for anything, and the database rules refuse them too, whatever a page does. */
import { initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, browserSessionPersistence, GoogleAuthProvider, initializeAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { FIREBASE } from '../config';
import { DOCS, totalsUrl } from '../lib/insights';
import { isAdmin } from './lock';
import type { Totals } from './report';
import type { Note, Raw } from './people';

export type Person = { email: string; token: () => Promise<string> };
const auth = initializeAuth(initializeApp(FIREBASE), { persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver });   // signed in only until this tab closes
/** Tells who is signed in. Any other account is signed out again at once, and `wrong` is true. */
export const onPerson = (f: (p: Person | null, wrong: boolean) => void) => {
  let wrong = false;
  return onAuthStateChanged(auth, (u) => {
    if (u && !isAdmin(u)) { wrong = true; signOut(auth); return; }
    f(u && { email: u.email!, token: () => u.getIdToken() }, wrong); wrong = false;
  });
};
export const signIn = () => { const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, g); };
export const leaveMentor = () => signOut(auth);

export class Denied extends Error {}
async function ask(url: string, p: Person, body?: unknown) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + (await p.token()), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 403) throw new Denied();
  if (!r.ok) throw new Error('Status ' + r.status);
  return r.json();
}
type Value = { integerValue?: string; doubleValue?: number; stringValue?: string; timestampValue?: string; booleanValue?: boolean; mapValue?: { fields?: Record<string, Value> } };
type Doc = { name: string; createTime?: string; fields?: Record<string, Value> };
/** A database value as plain data; a time becomes milliseconds. */
export function plain(v: Value): unknown {
  if (v.mapValue) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]));
  if (v.timestampValue) return Date.parse(v.timestampValue);
  if (v.integerValue !== undefined) return +v.integerValue;
  return v.stringValue ?? v.doubleValue ?? v.booleanValue ?? null;
}
async function list(p: Person, path: string, most = Infinity) {
  const out: Doc[] = [];
  let page = '';
  do {
    const r: { documents?: Doc[]; nextPageToken?: string } = await ask(totalsUrl(`/${path}${path.includes('?') ? '&' : '?'}pageSize=${Math.min(300, most)}` + (page && '&pageToken=' + encodeURIComponent(page))), p);
    out.push(...(r.documents || [])); page = r.nextPageToken || '';
  } while (page && out.length < most);
  return out.map((d) => ({ id: d.name.split('/').pop()!, made: Date.parse(d.createTime || '') || 0, v: plain({ mapValue: { fields: d.fields } }) as Record<string, unknown> }));
}
/** Everyone who signed in on the website, and what they wrote there. */
export const readPeople = (p: Person) => list(p, 'users') as Promise<Raw[]>;
export const readNotes = async (p: Person): Promise<Note[]> => {
  const [mail, said] = await Promise.all([list(p, 'feedback?orderBy=at%20desc', 200), list(p, 'comments?orderBy=at%20desc', 100)]), s = (x: unknown) => (typeof x === 'string' ? x : '');
  return [...mail.map(({ id, v }) => ({ id, name: s(v.name), email: s(v.email), topic: s(v.topic), text: s(v.message), at: +(v.at || 0) })), ...said.map(({ id, v }) => ({ id, name: s(v.name), email: '', topic: 'Comment', text: s(v.text), at: +(v.at || 0), vid: s(v.vid) }))].sort((a, b) => b.at - a.at);
};
export const readTotals = async (p: Person): Promise<Totals> => Object.fromEntries((await list(p, 'insights')).map((d) => [d.id, { a: +(d.v.a || 0), b: +(d.v.b || 0) }]));
/** Puts these totals at zero. Learners can only add to totals that exist. */
export async function setZero(p: Person, ids: string[]) {
  const zero = { a: { integerValue: '0' }, b: { integerValue: '0' } };
  for (let i = 0; i < ids.length; i += 400) await ask(totalsUrl(':commit'), p, { writes: ids.slice(i, i + 400).map((id) => ({ update: { name: `${DOCS}/insights/${id}`, fields: zero } })) });
}
