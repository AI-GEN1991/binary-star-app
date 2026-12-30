import { go, keep } from '../lib/router';
export const JUMP = 'bs-jump';
/** Open Worksheets at one worksheet: its topic opens and the row lights up. */
export function jumpTo(id: string) { keep('jump', id); go('/worksheets'); dispatchEvent(new Event(JUMP)); }
