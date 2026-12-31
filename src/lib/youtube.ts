import { useEffect, useSyncExternalStore } from 'react';

/** What YouTube shows everyone: likes, number of comments, and the newest comments as [id, author, text, time].
    A script on the mentor's computer writes it every hour (~/BinaryStarPosts/youtube.py), so visitors' phones ask YouTube nothing.
    YouTube's rules: name YouTube as the source, never mix these numbers with our own, and show nothing older than 30 days. */
export type YtComment = [string, string, string, number];
export type Live = { at: number; likes: Record<string, number>; count: Record<string, number>; comments: Record<string, YtComment[]> };
const FROM = 'https://raw.githubusercontent.com/AI-GEN1991/binary-star-app/youtube/youtube.json', MONTH = 30 * 86400e3;
export const fresh = (d: Live | null, now = Date.now()) => (d && d.likes && d.count && d.comments && now - d.at < MONTH ? d : null);

let live: Live | null = null, asked = false;
const subs = new Set<() => void>();
async function ask() {
  asked = true;
  try { const r = await fetch(FROM); if (r.ok) { live = fresh(await r.json()); subs.forEach((f) => f()); } } catch { /* offline, or not set up yet: the link to YouTube is enough */ }
}
export function useLive() {
  useEffect(() => { if (!asked) ask(); }, []);
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => live);
}
export const onYouTube = (vid: string, comment = '') => `https://www.youtube.com/watch?v=${vid}${comment && '&lc=' + encodeURIComponent(comment)}`;
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
/** The one number there is room for beside a video, "1.2K likes", and what is left for a screen reader. */
export const brief = (d: Live | null, vid: string): [string, string] => {
  const l = d?.likes[vid], c = d?.count[vid], say = (n: number, what: string) => `${short.format(n)}\u00a0${what}${n === 1 ? '' : 's'}`;
  return l !== undefined ? [say(l, 'like'), c !== undefined ? many(c, 'comment') : ''] : c !== undefined ? [say(c, 'comment'), ''] : ['', ''];
};
const many = (n: number, what: string) => `${n.toLocaleString('en-IN')} ${what}${n === 1 ? '' : 's'}`;
/** "12 likes · 3 comments"; empty when YouTube shows neither. */
export const counts = (d: Live | null, vid: string) => [d?.likes[vid] !== undefined && many(d.likes[vid], 'like'), d?.count[vid] !== undefined && many(d.count[vid], 'comment')].filter(Boolean).join(' · ');
