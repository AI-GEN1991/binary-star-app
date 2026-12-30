/* A made-up class for trying the dashboard. Every record is marked "sample", uses example.com, and is removed in one tap. */
import { CLASS_COURSES, COURSES, question } from '../data/content';
import { forget } from '../lib/actions';
import { NICK_A, NICK_B, taken } from '../lib/board';
import { DB, freshLearn, update } from '../lib/store';
import { DAY } from '../lib/util';

const FIRST = 'Aarav Diya Kabir Meera Rohan Sara Vikram Anaya Ishaan Priya Leo Mina Omar Tara Noah Zoya Arjun Lina Dev Nila Sam Ira Yusuf Maya'.split(' ');
const LAST = 'Rao Shah Iyer Khan Das Nair Roy Sen Bose Jain Paul Gill'.split(' ');
const TALK: [string, string][] = [['Feedback', 'The Fourier worksheet finally made it click. Thank you!'], ['Question', 'Is there a video coming for the video transformers sheet?'], ['Idea', 'Could we get one more practice set on camera calibration?']];

export const hasSample = (d: DB) => Object.values(d.users).some((u) => u.sample);
export function buildSample(d: DB, now = Date.now()) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, no = taken(d), parts = COURSES.flatMap((c) => c.parts).filter((p) => p.pool?.length);
  FIRST.forEach((f, i) => {
    const uid = 'sample-' + i, name = `${f} ${LAST[(i * 5) % 12]}`, course = CLASS_COURSES[i % 3 === 2 ? 1 : 0], n = i % 11 === 10 ? 0 : i === 0 ? course.sheets.length : Math.floor(rnd() ** 1.6 * course.sheets.length * 0.8) + 1;
    const calm = i % 4 === 3, seen = now - (calm ? 9 + rnd() * 20 : rnd() * 4) * DAY, done: Record<string, number> = {}, reacts: Record<string, number> = {};
    course.sheets.slice(0, n).forEach((s, k) => {
      done[s.id] = seen - (n - 1 - k) * (0.3 + rnd() * 1.2) * DAY;
      if (s.videos[0] && rnd() > 0.6) reacts['v_' + s.videos[0].id] = done[s.id];
    });
    if (rnd() > 0.4) reacts.channel = seen;
    d.users[uid] = { uid, name, email: `${f}.${i}@example.com`.toLowerCase(), role: 'student', created: seen - 40 * DAY, seen, done, reacts, learn: freshLearn(), sample: true };
    if (n && course.key === 'cv') { let k = i; while (no.has(`${NICK_A[k % 24]} ${NICK_B[(k * 7) % 32]}`)) k++; const nick = `${NICK_A[k % 24]} ${NICK_B[(k * 7) % 32]}`; no.add(nick); d.nicks[uid] = nick; }
    if (n && i % 2 === 0) {
      const p = parts[Math.floor(rnd() * parts.length)];
      d.results.push({ id: uid + '-q', uid, quiz: p.quizTitle, at: seen, answers: p.pool!.slice(0, 5).map((id) => { const q = question(id)!, ok = rnd() > 0.3; return { id, ok, q: q.text, a: q.options[ok ? 0 : 1 + Math.floor(rnd() * 3)] }; }) });
    }
  });
  TALK.forEach(([topic, text], i) => { const u = d.users['sample-' + i * 3]; d.messages.push({ id: 'sample-m' + i, uid: u.uid, name: u.name, email: u.email, topic, text, at: now - (i + 1) * 0.7 * DAY }); });
}
export const addSample = () => update((d) => { if (!hasSample(d)) buildSample(d); });
export const removeSample = () => update((d) => Object.values(d.users).filter((u) => u.sample).forEach((u) => forget(d, u.uid)));
