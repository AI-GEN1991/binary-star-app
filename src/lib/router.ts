import { useState, useSyncExternalStore, Dispatch, SetStateAction } from 'react';

const read = () => location.hash.replace(/^#/, '') || '/';
let now = typeof location === 'undefined' ? '/' : read();
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
const trail: string[] = [];                             // the addresses behind this one, as far as this app opened them
let leaving = false;                                    // a second tap on Close must not go back twice
const moved = () => {
  leaving = false;
  const to = read();
  if (to === now) return;
  if (trail[trail.length - 1] === to) trail.pop(); else trail.push(now);
  now = to; tell();
};
if (typeof window !== 'undefined') window.addEventListener('hashchange', moved);

export function go(to: string, replace = false) {
  if (replace) { history.replaceState(null, '', '#' + to); now = read(); tell(); } else if (read() !== to) location.hash = to;
}
/** Closes a pop-up: one step back when `to` is right behind us, so the phone's Back button never meets the pop-up twice. */
export const back = (to: string) => { if (leaving) return; if (trail[trail.length - 1] === to) { leaving = true; history.back(); } else go(to, true); };
export const usePath = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => now);
export function parse(path: string) { const [p, q = ''] = path.split('?'); return { parts: p.split('/').filter(Boolean), query: new URLSearchParams(q) }; }

/* Page state that survives moving between places (search text, open topics, the last list), until a reload. */
const memory = new Map<string, unknown>();
export function useKept<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, set] = useState<T>(() => (memory.has(key) ? (memory.get(key) as T) : init));
  memory.set(key, v);
  return [v, set];
}
export const keep = (key: string, v: unknown) => { memory.set(key, v); };
export const kept = <T,>(key: string, d: T) => (memory.has(key) ? (memory.get(key) as T) : d);
export const forgetKept = () => memory.clear();
