import type { ReactNode } from 'react';
import { isReel, versions } from '../data/content';
import { Learn, User } from '../lib/store';
import { sessionStatus } from '../lib/learn';

/** What a session is made of, and what this person has done of it. */
export type Three = { video: boolean; quiz: boolean; sheet: boolean };
/** The video counts once one of its versions was played to the end. Older records did not say how far; there, a finished session is enough. */
const played = (l: Learn, vid: string) => { const p = versions(vid).map((v) => l.plays[v.id]).filter(Boolean); return p.length ? p.includes(2) : sessionStatus(l, vid) === 'Watched'; };
export const threeOf = (l: Learn, me: User | null, vid: string): Three => ({ video: played(l, vid), quiz: !!l.best[vid], sheet: !!me?.done[vid] });
export const partsText = (t: Three, vid: string) => [t.video && (isReel(vid) ? 'Short' : 'video'), t.quiz && 'quiz', t.sheet && 'worksheet'].filter(Boolean).join(', ');

const R = 18, LENGTH = 2 * Math.PI * R, GAP = 6.4, ARC = (LENGTH - 3 * GAP) / 3;
/** Three arcs: the video, the quiz and the worksheet. Each one lights up when it is done. */
export function Ring({ on, className = '', children }: { on: Three; className?: string; children?: ReactNode }) {
  return (
    <span className={'ring ' + className}>
      <svg viewBox="0 0 40 40" aria-hidden="true">{[on.video, on.quiz, on.sheet].map((lit, i) => <circle key={i} className={lit ? 'on' : ''} cx="20" cy="20" r={R} strokeDasharray={`${ARC} ${LENGTH - ARC}`} strokeDashoffset={-(ARC + GAP) * i - GAP / 2} />)}</svg>
      {children}
    </span>
  );
}
/** How far a course is: one arc that fills. No numbers. */
export function Dial({ part }: { part: number }) {
  return <span className="ring dial"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r={R} />{part > 0 && <circle className="on" cx="20" cy="20" r={R} strokeDasharray={`${Math.max(part * LENGTH, 4)} ${LENGTH}`} />}</svg></span>;
}
