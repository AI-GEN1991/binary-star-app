import { useState, useSyncExternalStore, Dispatch, SetStateAction } from 'react';

const read = () => location.hash.replace(/^#/, '') || '/';
let now = typeof location === 'undefined' ? '/' : read();
const subs = new Set<() => void>();
const sync = () => { now = read(); subs.forEach((f) => f()); };
if (typeof window !== 'undefined') window.addEventListener('hashchange', sync);

export function go(to: string, replace = false) {
  if (replace) { history.replaceState(null, '', '#' + to); sync(); } else if (read() !== to) location.hash = to;
}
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
