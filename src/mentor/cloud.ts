/* The mentor's side of the totals: Google sign-in, then reading. The database rules decide who may read, not this page. */
import { initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, browserSessionPersistence, GoogleAuthProvider, initializeAuth, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { FIREBASE } from '../config';
import { DOCS, totalsUrl } from '../lib/insights';
import type { Totals } from './report';

export type Person = { email: string; token: () => Promise<string> };
const auth = initializeAuth(initializeApp(FIREBASE), { persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver });   // signed in only until this tab closes
export const onPerson = (f: (p: Person | null) => void) => onAuthStateChanged(auth, (u) => f(u && { email: u.email || 'this account', token: () => u.getIdToken() }));
export const signIn = () => { const g = new GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return signInWithPopup(auth, g); };
export const leaveMentor = () => signOut(auth);

export class Denied extends Error {}
async function ask(url: string, p: Person, body?: unknown) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + (await p.token()), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 403) throw new Denied();
  if (!r.ok) throw new Error('Status ' + r.status);
  return r.json();
}
type Doc = { name: string; fields?: Record<string, { integerValue?: string }> };
export async function readTotals(p: Person): Promise<Totals> {
  const out: Totals = {};
  let page = '';
  do {
    const r: { documents?: Doc[]; nextPageToken?: string } = await ask(totalsUrl('/insights?pageSize=300' + (page && '&pageToken=' + encodeURIComponent(page))), p);
    for (const d of r.documents || []) out[d.name.split('/').pop()!] = { a: +(d.fields?.a?.integerValue || 0), b: +(d.fields?.b?.integerValue || 0) };
    page = r.nextPageToken || '';
  } while (page);
  return out;
}
/** Puts these totals at zero. Learners can only add to totals that exist. */
export async function setZero(p: Person, ids: string[]) {
  const zero = { a: { integerValue: '0' }, b: { integerValue: '0' } };
  for (let i = 0; i < ids.length; i += 400) await ask(totalsUrl(':commit'), p, { writes: ids.slice(i, i + 400).map((id) => ({ update: { name: `${DOCS}/insights/${id}`, fields: zero } })) });
}
