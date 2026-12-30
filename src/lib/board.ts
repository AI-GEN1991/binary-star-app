/* Leaderboard: nicknames only. Names are built from two word lists, so nobody can type their own,
   and one nickname belongs to one student. */
import { SHEETS } from '../data/content';
import type { DB, User } from './store';
import { monday } from './util';

export const NICK_A = 'Pixel Turbo Cosmic Neon Sigma Lucky Hyper Quiet Brave Clever Solar Lunar Swift Sunny Mighty Gentle Golden Silver Crimson Atomic Magic Rapid Electric Curious'.split(' ');
export const NICK_B = 'Otter Panda Falcon Tiger Gecko Koala Comet Kernel Dolphin Penguin Fox Owl Lynx Turtle Robin Rocket Vector Tensor Matrix Photon Quasar Nebula Dragon Phoenix Badger Heron Lemur Bison Raven Orca Sparrow Puffin'.split(' ');
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export const taken = (d: DB) => new Set([...Object.values(d.nicks), ...d.blocked]);
/** Names nobody holds; a number is added only once plain names run short. */
export function freeNicks(d: DB, count = 6): string[] {
  const no = taken(d), out: string[] = [];
  for (let tries = 0; out.length < count && tries < 5000; tries++) {
    const n = pick(NICK_A) + ' ' + pick(NICK_B) + (tries > 200 ? ' ' + (2 + Math.floor(Math.random() * 98)) : '');
    if (!no.has(n)) { no.add(n); out.push(n); }
  }
  return out;
}
export function score(u: User, now = new Date()) {
  const from = monday(now).getTime(), at = SHEETS.map((s) => u.done[s.id]).filter(Boolean);
  return { all: at.length, week: at.filter((t) => t >= from).length };
}
export type Row = { uid: string; nick: string; s: number; rank: number };
export function ranking(d: DB, by: 'week' | 'all'): Row[] {
  const rows = Object.entries(d.nicks).filter(([uid]) => d.users[uid]).map(([uid, nick]) => { const s = score(d.users[uid]); return { uid, nick, s: s[by], all: s.all, rank: 0 }; })
    .filter((r) => r.s > 0).sort((a, b) => b.s - a.s || b.all - a.all || (a.nick < b.nick ? -1 : 1));
  rows.forEach((r, i) => { r.rank = i && rows[i - 1].s === r.s ? rows[i - 1].rank : i + 1; });      // equal scores share a place
  return rows;
}
