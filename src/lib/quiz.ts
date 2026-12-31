/* Which questions a quiz asks. */
import { Course, Part, Question, nameOf, question, questionsOf, topicQuestions } from '../data/content';
import { shuffle } from './util';

export type QuizSpec =
  | { kind: 'review'; ids: string[] }                                              // missed questions that are due again
  | { kind: 'part'; part: Part; from?: string[] }                                  // a recap of a whole part
  | { kind: 'lecture'; vid: string; part: Part; course: Course; skip?: boolean };  // one session; skip: tried before the video

const ask = (ids: string[]) => ids.map((id) => question(id)!);

export function pickQuestions(spec: QuizSpec): Question[] {
  if (spec.kind === 'review') return ask(spec.ids);
  if (spec.kind === 'lecture') return ask(questionsOf(spec.vid));
  const { part, from } = spec;
  if (from) return ask(shuffle([...new Set(from.flatMap(questionsOf))]).slice(0, part.count));       // the free half only
  if (part.pool) return ask(shuffle(part.pool).slice(0, part.count));
  // take turns between topics, so a mixed quiz covers all of them
  const groups = part.topics!.map((t) => shuffle(topicQuestions(t))), out: string[] = [];
  for (let i = 0; out.length < part.count && groups.some((g) => g[i]); i++) for (const g of groups) if (g[i] && out.length < part.count) out.push(g[i]);
  return ask(shuffle(out));
}
export const quizTitle = (s: QuizSpec) => (s.kind === 'review' ? 'Quick recall' : s.kind === 'part' ? s.part.quizTitle : nameOf(s.vid));
