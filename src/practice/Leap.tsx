import { Course, nameOf } from '../data/content';
import { Diagram, Screen } from '../ui/Diagram';
import { Icon } from '../ui/icons';

/** The moment a session is finished: a line runs from its stop to the next one, and the next one lights up. */
export function Leap({ course, to }: { course: Course; to: string }) {
  return <div className="leap" data-hue={course.cat}><i className="tick on">{Icon.check}</i><i className="leap-l" /><Screen lit className="thumb"><Diagram vid={to} course={course.id} small /></Screen><p><small>Next</small>{nameOf(to)}</p></div>;
}
