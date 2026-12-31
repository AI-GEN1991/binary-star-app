import { sessionOf } from '../data/content';
import { chosen, ReelGroup, reelGroups } from '../lib/learn';
import { useKept } from '../lib/router';
import { useDrawings } from '../lib/sheets';
import { learnOf, useDB } from '../lib/store';
import { Diagram, Screen } from '../ui/Diagram';
import { Icon } from '../ui/icons';
import { Dial } from '../ui/Ring';
import { Subjects } from '../ui/Subjects';

type Sub = ReelGroup['subs'][number];
/** A topic of Shorts, shown by the drawing of one of the next in it. A tap plays them on the full screen. */
function Topic({ sub, hue, course, from }: { sub: Sub; hue: string; course: string; from?: string }) {
  const pics = useDrawings(sessionOf(sub.ids[0])), all = sub.been.length === sub.ids.length, drawn = (v: string) => !!pics && pics !== 'failed' && !!(pics[sessionOf(v)]?.s || pics[sessionOf(v)]?.m);
  const line = [...sub.ids.filter((v) => !sub.been.includes(v)), ...sub.been], next = line.find(drawn) || line[0];                    // the first one whose drawing still reads when small
  return (
    <a className="tile topic" data-hue={hue} href={'#/reels/' + sub.id}>
      <Screen><Diagram vid={sessionOf(next)} course={course} small /><i className="topic-p">{all ? Icon.check : Icon.play}</i></Screen>
      <span className="tile-t"><b>{sub.title}{from && <small>{from}</small>}</b>{sub.been.length > 0 && <>{!all && <Dial part={sub.been.length / sub.ids.length} />}<span className="sr">, {all ? 'watched' : 'started'}</span></>}</span>
    </a>
  );
}
const courseIn = (id: string) => id.replace(/\.\d+$/, '');                                             // a part is named after its course

/** One-minute videos: those of the chosen courses first, then everything by subject. */
export function Shorts() {
  const l = learnOf(useDB()), own = chosen(l).map((c) => ({ c, subs: reelGroups(l, [c]).flatMap((g) => g.subs) })).filter((x) => x.subs.length), groups = reelGroups(l);
  const [on, setOn] = useKept('shorts-on', own[0]?.c.cat || groups[0].hue), shown = groups.find((g) => g.hue === on) || groups[0];
  return (
    <main id="main" tabIndex={-1} className="lib shorts">
      <header className="lib-h"><h1>Shorts</h1><a className="btn" href="#/reels/mix">{Icon.play}Surprise me</a></header>
      {own.length > 0 && <section aria-labelledby="own"><h2 id="own">My courses</h2><div className="tiles">{own.flatMap(({ c, subs }) => subs.map((x) => <Topic key={x.id} sub={x} hue={c.cat} course={c.id} from={own.length > 1 && x.title !== c.title ? c.title : undefined} />))}</div></section>}
      <section aria-labelledby="every"><h2 id="every">{own.length ? 'Everything' : 'By subject'}</h2>
        <Subjects on={shown.hue} only={groups.map((g) => g.hue)} onPick={setOn} />
        <div className="tiles">{shown.subs.map((x) => <Topic key={x.id} sub={x} hue={shown.hue} course={courseIn(x.id)} />)}</div></section>
    </main>
  );
}
