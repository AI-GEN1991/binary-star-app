import { useSyncExternalStore } from 'react';
export const HUES = [['coral', 'Coral', '#ff9a7b'], ['gold', 'Gold', '#eec05b'], ['mint', 'Mint', '#6bddb5'], ['sky', 'Sky', '#7cc2fd'], ['violet', 'Violet', '#c1a6fa'], ['rose', 'Rose', '#ff96b4']] as const;
const KEY = 'bs-hue', subs = new Set<() => void>();
const read = () => { let k = ''; try { k = localStorage.getItem(KEY) || ''; } catch { /* private mode */ } return HUES.find((h) => h[0] === k) || HUES[0]; };
let hue = read();
function paint() {
  const root = document.documentElement;
  if (hue[0] === 'coral') delete root.dataset.theme; else root.dataset.theme = hue[0];
  const m = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (m && bg) m.content = bg;
  subs.forEach((f) => f());
}
export function setHue(k: string) { try { localStorage.setItem(KEY, k); } catch { /* not saved, still shown */ } hue = HUES.find((h) => h[0] === k) || HUES[0]; paint(); }
export function startTheme() { paint(); window.addEventListener('storage', (e) => { if (e.key === KEY) { hue = read(); paint(); } }); }
export const useHue = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => hue);
