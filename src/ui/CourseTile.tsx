import type { ReactNode } from 'react';
import type { Course } from '../data/content';
import type { Progress } from '../lib/learn';
import { coursePath } from '../lib/path';
import { Screen } from './Diagram';
import { Glyph } from './Glyph';
import { Icon } from './icons';
import { Dial } from './Ring';

/** A course as a picture with its name: a link in the library, a switch when choosing. */
export function CourseTile({ c, p, lit, pick, name }: { c: Course; p: Progress; lit: boolean; pick?: () => void; name?: ReactNode }) {
  const inside = (mark: ReactNode) => <><Screen lit={lit}><Glyph course={c.id} /></Screen><span className="tile-t"><b>{name || c.title}</b>{mark}</span></>;
  if (pick) return <button type="button" className="tile" data-hue={c.cat} aria-pressed={lit} onClick={pick}>{inside(<i className="tick">{lit && Icon.check}</i>)}</button>;
  return <a className="tile" data-hue={c.cat} href={'#' + coursePath(c)}>{inside(p.done > 0 && <>{p.next ? <Dial part={p.done / p.all} /> : <i className="tick on">{Icon.check}</i>}<span className="sr">, {p.next ? 'started' : 'finished'}</span></>)}</a>;
}
