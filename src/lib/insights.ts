/* Anonymous totals for better lessons. Nothing is sent until a learner says yes. Then the app adds 1 to a total, such as "video X finished":
   no name, email, nickname, device number or list of one person's steps goes with it. The rules are in database/insights.rules. */
import { COUNTING, FIREBASE, INSIGHTS_API } from '../config';

/** [total, add to a, add to b]. v_<video>: started, finished. q_<question>: answered, missed on the first try. t_<weekday>: videos, questions. */
export type Plus = [string, 0 | 1, 0 | 1];
export type Sent = Record<string, 1 | 2>;               // kept on the device, so nothing counts twice: 1 is a, 2 is a and b

/** What one event adds. A video counts once when it starts and once when it ends; a question counts on its first try only. */
export function plus(sent: Sent, id: string, b: boolean, now = new Date()): Plus[] {
  const was = sent[id] || 0;
  if (was === 2 || (was === 1 && (!b || id.startsWith('q_')))) return [];
  if (was === 1) return [[id, 0, 1]];
  return [[id, 1, b ? 1 : 0], ['t_' + now.getDay(), id.startsWith('v_') ? 1 : 0, id.startsWith('q_') ? 1 : 0]];
}

export const DOCS = `projects/${FIREBASE.projectId}/databases/(default)/documents`;
export const totalsUrl = (path: string) => `${INSIGHTS_API}/${DOCS}${path}${path.includes('?') ? '&' : '?'}key=${FIREBASE.apiKey}`;
const one = (fieldPath: string, n: number) => ({ fieldPath, increment: { integerValue: String(n) } });
export const commitBody = (list: Plus[]) => JSON.stringify({ writes: list.map(([id, a, b]) => ({
  update: { name: `${DOCS}/insights/${id}`, fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: [one('a', a), one('b', b)], currentDocument: { exists: true }
})) });

/** Losing a count now and then is fine; counting twice is not. So there is no retry. */
export function send(list: Plus[]) {
  if (!COUNTING || !list.length) return;
  fetch(totalsUrl(':commit'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: commitBody(list), keepalive: true, credentials: 'omit' }).catch(() => {});
}
