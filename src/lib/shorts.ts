/* The line of Shorts behind an address: a topic, one Short, or a mix. */
import { isLecture, isReel } from '../data/content';
import { chosen, reelGroups } from './learn';
import { Learn } from './store';
import { shuffle } from './util';

export type Plan = { title: string; ids: string[] };
export function plan(want: string, l: Learn): Plan | null {
  const all = reelGroups(l).flatMap((g) => g.subs), own = chosen(l).flatMap((c) => reelGroups(l, [c]).flatMap((g) => g.subs));
  const newFirst = (title: string, ids: string[], been: string[]): Plan => ({ title, ids: [...ids.filter((v) => !been.includes(v)), ...ids.filter((v) => been.includes(v))] });
  const sub = [...own, ...all].find((x) => x.id === want);
  if (sub) return newFirst(sub.title, sub.ids, sub.been);
  const one = want.replace(/^one-/, '');
  if (one !== want && isLecture(one) && isReel(one)) return { title: 'Short', ids: [one] };
  if (want === 'mix') return newFirst('Surprise me', shuffle(all.flatMap((x) => x.ids)).slice(0, 20), all.flatMap((x) => x.been));
  return null;
}
