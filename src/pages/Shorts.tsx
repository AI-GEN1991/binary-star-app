import { useState } from 'react';
import { chosen, reelGroups } from '../lib/learn';
import { learnOf, useDB } from '../lib/store';
import { smooth } from '../lib/util';
import { Cover } from '../ui/Cover';
import { Icon } from '../ui/icons';
import { Scope, ShortTile, Subjects } from '../ui/Tiles';

/** The Shorts of the chosen courses, or every Short by subject and topic. A tap opens the full-screen feed. */
export function Shorts({ all }: { all: boolean }) {
  const l = learnOf(useDB()), own = chosen(l).map((c) => ({ c, subs: reelGroups(l, [c]).flatMap((g) => g.subs) })).filter((x) => x.subs.length), mine = own.length > 0 && !all, groups = reelGroups(l), [on, setOn] = useState(groups[0]?.hue || '');
  const done = (id: string) => { const subs = groups.find((g) => g.hue === id)?.subs || []; return (100 * subs.reduce((n, x) => n + x.been.length, 0)) / Math.max(1, subs.reduce((n, x) => n + x.ids.length, 0)); };
  return (
    <main id="main" tabIndex={-1} className="wrap view shorts">
      <h1 className="view-t">Shorts</h1>{own.length > 0 && <Scope page="/reels" all={all} />}
      {mine ? own.map(({ c, subs }) => <section key={c.id}><h2>{c.title}</h2><div className="cts">{subs.map((x) => <ShortTile key={x.id} sub={x} hue={c.cat} />)}</div></section>) : <>
      <Subjects label="Subjects" only={groups.map((g) => g.hue)} on={[on]} done={done} onPick={(id) => { setOn(id); document.getElementById('s-' + id)?.scrollIntoView({ behavior: smooth() }); }} />
      <a className="mix" href="#/reels/mix" data-hue="computer-vision"><Cover art="film" hue="computer-vision" /><b>Surprise me</b><i className="go-i" aria-hidden="true">{Icon.play}</i></a>
      {groups.map((g) => <section key={g.hue} id={'s-' + g.hue}><h2>{g.title}</h2><div className="row">{g.subs.map((x) => <ShortTile key={x.id} sub={x} hue={g.hue} />)}</div></section>)}</>}
    </main>
  );
}
