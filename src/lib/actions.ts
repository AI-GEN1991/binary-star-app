import { Answer, DB, Learn, emptyDB, freshLearn, getDB, learnOf, meOf, update } from './store';
import { COUNTING } from '../config';
import { begin, firstSession } from './access';
import { remember } from './learn';
import { taken } from './board';
import { plus, send } from './insights';
import { sessionOf } from '../data/content';
import { dayNo, newId } from './util';

const learn = (change: (l: Learn) => void) => update((d) => change(learnOf(d)));

/* ---------- profiles ---------- */
export function enter(uid: string) {
  return update((d) => {
    const u = d.users[uid];
    if (!u) return;
    d.me = null;
    const first = firstSession(d);
    d.me = uid; u.seen = Date.now();
    if (u.role === 'student') {                         // keep the steps taken before choosing a profile
      const g = d.guest, l = u.learn, own = firstSession(d) || first;
      if (own) l.first = own;
      l.trail = { ...g.trail, ...l.trail }; for (const [v, p] of Object.entries(g.plays)) if (p > (l.plays[v] || 0)) l.plays[v] = p; l.seen = [...new Set([...l.seen, ...g.seen])]; l.mem = { ...g.mem, ...l.mem }; l.pace = { ...g.pace, ...l.pace }; l.best = { ...g.best, ...l.best };
      l.day ??= g.day; l.last ||= g.last; l.goals = [...new Set([...l.goals, ...g.goals])]; l.goal ||= g.goal; l.met ||= g.met; l.told ||= g.told;
      d.guest = freshLearn();
    }
  });
}
export function addProfile(name: string) {
  const uid = newId();
  const ok = update((d) => { d.users[uid] = { uid, name: name.trim().slice(0, 60), email: '', role: 'student', created: Date.now(), seen: Date.now(), done: {}, reacts: {}, learn: freshLearn() }; });
  return ok && enter(uid);
}
export const leave = () => update((d) => { d.me = null; });
export function forget(d: DB, uid: string) {
  delete d.users[uid]; delete d.nicks[uid];
  d.comments = d.comments.filter((c) => c.uid !== uid); d.messages = d.messages.filter((m) => m.uid !== uid); d.results = d.results.filter((r) => r.uid !== uid);
  if (d.me === uid) d.me = null;
}
/** Deletes this person, and the steps taken without a name. When nobody else is left here, nothing stays behind. */
export const deleteMe = () => update((d) => { if (d.me) forget(d, d.me); if (alone(d)) Object.assign(d, emptyDB(), { yt: undefined }); d.guest = freshLearn(); });
/** Nobody else who can be picked has a name here. Profiles of the mentor from old versions do not count: nobody can open them. */
export const alone = (d: DB) => Object.values(d.users).every((u) => u.uid === d.me || u.role !== 'student' || u.sample);
export const hasSteps = (d: DB) => !!d.yt || JSON.stringify(d.guest) !== JSON.stringify(freshLearn());
export const touch = () => update((d) => { const u = meOf(d); if (u) u.seen = Date.now(); });

/* ---------- worksheets, likes, comments, messages ---------- */
export const setDone = (id: string, on: boolean) => update((d) => { const u = meOf(d); if (!u) return; if (on) { begin(d, id); u.done[id] = Date.now(); } else delete u.done[id]; });
export const setReact = (key: string, on: boolean) => update((d) => { const u = meOf(d); if (!u) return; if (on) u.reacts[key] = Date.now(); else delete u.reacts[key]; });
/** YouTube does not tell us who subscribed, so the tap is what counts. It only hides the button; it never opens anything. */
export const subscribed = () => update((d) => { d.yt = true; });
export const addComment = (vid: string, text: string) => update((d) => { const u = meOf(d); if (u) d.comments.push({ id: newId(), vid, uid: u.uid, name: u.name, text: text.slice(0, 500), at: Date.now() }); });
export const removeComment = (id: string) => update((d) => { d.comments = d.comments.filter((c) => c.id !== id); });
export const addMessage = (topic: string, text: string) => update((d) => { const u = meOf(d); if (u) d.messages.push({ id: newId(), uid: u.uid, name: u.name, email: u.email, topic, text: text.slice(0, 2000), at: Date.now() }); });

/* ---------- leaderboard ---------- */
export function takeNick(nick: string) {
  let got = false;
  update((d) => { if (d.me && !taken(d).has(nick)) { d.nicks[d.me] = nick; got = true; } });
  return got;
}
export const leaveBoard = () => update((d) => { if (d.me) delete d.nicks[d.me]; });

/* ---------- anonymous totals: only after a yes ---------- */
export const setShare = (on: boolean) => learn((l) => { l.share = on; });
function count(id: string, b: boolean) {
  const me = meOf(getDB()), l = me?.learn;
  if (!COUNTING || !l?.share || me?.role !== 'student') return;
  const list = plus(l.sent || {}, id, b);
  if (list.length && learn((x) => { (x.sent ??= {})[id] = b ? 2 : 1; })) send(list);
}

/* ---------- lectures and quizzes ---------- */
export const visit = (vid: string) => learn((l) => { l.trail[sessionOf(vid)] = 1; });
/** A video started playing. Its short and music versions count as the same lecture. */
export const watched = (vid: string) => { const s = sessionOf(vid), now = learnOf(getDB()); if (!now.plays[vid] || !now.seen.includes(s)) update((d) => { begin(d, s); const l = learnOf(d); l.plays[vid] ??= 1; if (!l.seen.includes(s)) l.seen.push(s); }); count('v_' + vid, false); };
/** A video played to its end. */
export const ended = (vid: string) => { if (learnOf(getDB()).plays[vid] !== 2) learn((l) => { l.plays[vid] = 2; }); count('v_' + vid, true); };
export const met = () => { if (!learnOf(getDB()).met) learn((l) => { l.met = true; }); };
export const opened = (course: string) => learn((l) => { l.last = course; l.met = true; if (l.goals.includes(course)) l.goal = course; });
/** The chosen courses. Home shows one of them; the library always has all. */
export const pick = (courses: string[]) => learn((l) => { l.goals = [...new Set(courses)]; if (!l.goals.includes(l.goal)) l.goal = l.goals[0] || ''; });
/** Puts one chosen course on screen, and adds it if it was not chosen yet. */
export const focus = (course: string) => learn((l) => { if (!l.goals.includes(course)) l.goals.push(course); l.goal = course; });
export const told = () => learn((l) => { l.told = true; });
export const recall = (a: Answer) => { learn((l) => remember(l, a)); count('q_' + a.id, !a.ok); };
export function finishQuiz(o: { key: string; score: number; total: number; course?: string; lecture?: string; count: boolean; first: boolean }) {
  update((d) => {
    const l = learnOf(d);
    if (o.lecture && o.count) begin(d, o.lecture);
    if (o.lecture && o.course && o.first) l.pace[o.course] = [...(l.pace[o.course] || []), o.score].slice(-3);
    if (!o.count) return;
    if (o.lecture && o.first) { const t = dayNo(); l.day = [t, l.day && l.day[0] === t ? l.day[1] + 1 : 1]; }
    const b = l.best[o.key];
    if (!b || o.score / o.total > b[0] / b[1]) l.best[o.key] = [o.score, o.total];
    if (o.lecture) l.trail[o.lecture] = 1;
  });
}
/** First answers, kept on this device. The same id adds to one result (Reels add one by one). */
export const saveResult = (id: string, quiz: string, answers: Answer[]) => update((d) => {
  if (!d.me) return;
  const r = d.results.find((x) => x.id === id);
  if (r) { r.answers.push(...answers); r.at = Date.now(); } else d.results.push({ id, uid: d.me, quiz, answers, at: Date.now() });
});

/* ---------- Full practice: a student asks ---------- */
export const askPlan = () => update((d) => { const u = meOf(d); if (u) u.asked = Date.now(); });
