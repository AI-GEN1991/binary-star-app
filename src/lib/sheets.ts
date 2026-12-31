/* The drawings, one file per course, fetched when the first of them is shown; and the words of the worksheets, fetched with the first worksheet. */
import { useSyncExternalStore } from 'react';
import { COURSES } from '../data/content';
import sheetsUrl from '../data/sheets.json?url';

type Frame = [number, number, number, number];
/** The drawing, how tightly to frame it, and for small pictures either its own version `m` or a frame `s` around the shapes without their words. */
export type Drawing = { p: string; f: Frame; s?: Frame; m?: string };
/** A worked example, three questions with answers, and what the picture shows, in words. */
export type Page = { x: string; q: [string, string][]; a: string };
type State<T> = Record<string, T> | 'failed' | null;

/** One data file. A try that failed is not the last one: it is asked for again when somebody needs it, or when the connection is back. */
function file<T>(url: string) {
  let state: State<T> = null, asked: Promise<void> | null = null;
  const subs = new Set<() => void>(), set = (s: State<T>) => { state = s; subs.forEach((f) => f()); };
  const get = async () => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return await r.json() as Record<string, T>; };
  const load = () => (asked ||= get().then(set, () => { asked = null; set('failed'); }));
  const again = () => { if (state === 'failed') load(); };
  const listen = (f: () => void) => {
    if (!subs.size) addEventListener('online', again);
    subs.add(f);
    if (!state || state === 'failed') load();
    return () => { subs.delete(f); if (!subs.size) removeEventListener('online', again); };
  };
  return { load, listen, read: () => state };
}
const pages = file<Page>(sheetsUrl);
export const loadSheets = pages.load, useSheets = () => useSyncExternalStore(pages.listen, pages.read);

const FILES = import.meta.glob<string>('../data/drawings/*.json', { query: '?url', import: 'default', eager: true });
const drawings = new Map(COURSES.flatMap((c) => { const url = FILES[`../data/drawings/${c.id}.json`]; return url ? [[c.id, file<Drawing>(url)] as const] : []; }));
/** A session that is in more than one course has its drawing in the file of the first. */
const place = new Map<string, string>();
COURSES.forEach((c) => c.ids.forEach((v) => { if (!place.has(v)) place.set(v, c.id); }));
const at = (session: string) => drawings.get(place.get(session)!)!;                     // scripts/worksheets.mjs makes sure that every session has one
/** The drawings that come in one file with this session's. */
export const useDrawings = (session: string) => { const f = at(session); return useSyncExternalStore(f.listen, f.read); };
export const loadDrawings = (session: string) => at(session).load();
