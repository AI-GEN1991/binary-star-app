export function shuffle<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const newId = () => crypto.getRandomValues(new Uint8Array(9)).reduce((s, b) => s + b.toString(16).padStart(2, '0'), '');
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const smooth = (): ScrollBehavior => (calm() ? 'auto' : 'smooth');
export const many = (n: number, one: string, more = one + 's') => n + ' ' + (n === 1 ? one : more);

export const DAY = 864e5;
export function monday(now = new Date()) { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
export function dayNo(now = new Date()) { return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY); }
export function ago(at?: number | null) {
  if (!at) return '—';
  const s = (Date.now() - at) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
  return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
/** A length as people say it: "3 min", "1½ min". */
export function mins(time: string) {
  const s = time.split(':').reduce((a, b) => a * 60 + +b, 0), half = Math.max(1, Math.round(s / 30));
  return half === 1 ? '½ min' : (half >> 1) + (half % 2 ? '½' : '') + ' min';
}
