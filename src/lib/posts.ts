import DATA from '../data/posts.json';
/** What a poster asked, its YouTube video, its Instagram Reel ('' when there is none), and 1 for a full lesson or 0 for a Short. Made by posters/make_all.py. */
export const POSTS = DATA as [string, string, string, number][];
const plain = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[’'‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const findPosts = (q: string) => { const ws = plain(q).split(' ').filter(Boolean); return POSTS.filter(([t]) => ws.every((w) => plain(t).includes(w))); };
