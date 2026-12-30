import { useState } from 'react';
import { reelGroups } from '../lib/learn';
import { learnOf, useDB } from '../lib/store';
import { smooth } from '../lib/util';
import { Cover } from '../ui/Cover';
import { Icon } from '../ui/icons';
import { ShortTile, Subjects } from '../ui/Tiles';

/** Every Short, by subject and topic. A tap opens the full-screen feed. */
export function Shorts() {
  const groups = reelGroups(learnOf(useDB())), [on, setOn] = useState(groups[0]?.hue || '');
  const done = (id: string) => { const subs = groups.find((g) => g.hue === id)?.subs || []; return (100 * subs.reduce((n, x) => n + x.been.length, 0)) / Math.max(1, subs.reduce((n, x) => n + x.ids.length, 0)); };
  return (
    <main id="main" tabIndex={-1} className="wrap view shorts">
      <h1 className="view-t">Shorts</h1>
      <Subjects label="Subjects" only={groups.map((g) => g.hue)} on={[on]} done={done} onPick={(id) => { setOn(id); document.getElementById('s-' + id)?.scrollIntoView({ behavior: smooth() }); }} />
      <a className="mix" href="#/reels/mix" data-hue="computer-vision"><Cover art="film" hue="computer-vision" /><b>Surprise me</b><i className="go-i" aria-hidden="true">{Icon.play}</i></a>
      {groups.map((g) => <section key={g.hue} id={'s-' + g.hue}><h2>{g.title}</h2><div className="row">{g.subs.map((x) => <ShortTile key={x.id} sub={x} hue={g.hue} />)}</div></section>)}
    </main>
  );
}
