import { useState, useSyncExternalStore, Dispatch, SetStateAction } from 'react';

const read = () => location.hash.replace(/^#/, '') || '/';
let now = typeof location === 'undefined' ? '/' : read();
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
let leaving = false;                                    // a second tap on Close must not go back twice

/* Which address lies behind this one. Every address in the browser's history carries its place `i` in `trail`, so a step back and a link are never confused.
   The tab remembers the list, so it is still right after a reload. */
const TRAIL = 'bs-trail';
let trail: string[] = [now], here = 0;
const note = () => { try { sessionStorage.setItem(TRAIL, JSON.stringify(trail)); } catch { /* private mode: only until a reload */ } };
/** Reads where the browser is now. An address without a place is new: a link was followed, or it was typed. */
function place() {
  leaving = false;
  const i = history.state?.i as number | undefined, to = read();
  if (i !== undefined) { here = i; if (trail[i] !== to) { trail[i] = to; note(); } return; }
  if (to !== now) { here++; trail = [...trail.slice(0, here), to]; }
  history.replaceState({ i: here }, ''); note();
}
const moved = () => { place(); const to = read(); if (to !== now) { now = to; tell(); } };
if (typeof window !== 'undefined') {
  try { const t = JSON.parse(sessionStorage.getItem(TRAIL) || '[]'); if (Array.isArray(t) && t.length) { if (history.state?.i !== undefined) trail = t; else { trail = [...t, '', now]; here = trail.length - 1; } } } catch { /* start anew */ }      // '': another site lies between
  place();
  window.addEventListener('hashchange', moved);
}

/* Dialogs and the Back button. Every open dialog has one entry in the browser's history, on top of the page it lies on, so Back closes the dialog and nothing else.
   A dialog closed by its button takes its entry away again. Only `settle` touches these entries; an address that changes meanwhile waits for it. */
type Layer = { close: () => void };
const layers: Layer[] = [], waiting: (() => void)[] = [];
let going = 0, timer = 0;                               // going: a step back is on its way
const depth = () => (history.state?.layer as number) || 0;
function settle() {
  if (going) return;
  if (depth() > layers.length) {                        // entries of dialogs that are closed
    going = window.setTimeout(() => { going = 0; if (depth() > layers.length) history.replaceState({ i: here }, ''); settle(); }, 1000);
    history.go(layers.length - depth());
    return;
  }
  waiting.splice(0).forEach((f) => f());
  for (let n = depth(); n < layers.length; n++) history.pushState({ i: here, layer: n + 1 }, '');
}
const soon = () => { clearTimeout(timer); timer = window.setTimeout(settle, 20); };
const popped = () => {
  if (going) { clearTimeout(going); going = 0; place(); settle(); return; }
  const open = depth();
  moved();
  layers.splice(open).reverse().forEach((l) => l.close());
  soon();
};
if (typeof window !== 'undefined') { window.addEventListener('popstate', popped); if (depth()) soon(); /* reloaded with a dialog open */ }
/** A dialog opened. Returns what to call when it is gone. */
export function layer(close: () => void) {
  const l: Layer = { close };
  layers.push(l); soon();
  return () => { const i = layers.indexOf(l); if (i > -1) layers.splice(i, 1); soon(); };
}
const calmly = (f: () => void) => { if (going || depth()) { waiting.push(f); soon(); } else f(); };

export const go = (to: string, replace = false) => calmly(() => {
  if (!replace && read() === to) return;
  if (!replace) { here++; trail = trail.slice(0, here); }
  history[replace ? 'replaceState' : 'pushState']({ i: here }, '', '#' + to);
  now = trail[here] = read(); note(); tell();
});
/** Closes a pop-up: one step back when `to` is right behind us, so the phone's Back button never meets the pop-up twice. */
export const back = (to: string) => calmly(() => { if (leaving) return; if (trail[here - 1] === to) { leaving = true; history.back(); } else go(to, true); });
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
