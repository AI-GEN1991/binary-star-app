import type { ReactNode } from 'react';
import { INSTAGRAM_URL } from '../config';
import { focus } from '../lib/actions';
import { chosen, current, progressMap } from '../lib/learn';
import { go, usePath } from '../lib/router';
import { learnOf, useDB } from '../lib/store';
import { smooth } from '../lib/util';
import { Icon } from './icons';
import { Dial } from './Ring';

export type Place = 'home' | 'shorts' | 'library' | 'you';
const PLACES: [Place, string, string][] = [['home', 'Home', '/'], ['shorts', 'Shorts', '/reels'], ['library', 'Library', '/lectures'], ['you', 'You', '/you']];

/** The four places. A tap on the one you are in goes back to its top. */
function Places({ at }: { at: Place }) {
  const here = usePath();
  return PLACES.map(([id, name, to]) => (
    <a key={id} href={'#' + to} aria-current={at === id ? 'page' : undefined} onClick={(e) => { if (here === to) { e.preventDefault(); window.scrollTo({ top: 0, behavior: smooth() }); } }}>{Icon[id]}<span>{name}</span></a>
  ));
}
/** Tabs at the bottom on phones; on wide screens a side bar with the chosen courses. `bare`: only the page, for choosing courses. */
export function Shell({ at, bare, children }: { at: Place; bare: boolean; children: ReactNode }) {
  const l = learnOf(useDB()), map = progressMap(l), mine = chosen(l), now = at === 'home' ? current(l, map) : undefined;
  return (
    <div className={'app' + (bare ? ' bare' : '')}>
      <button type="button" className="skip" onClick={() => document.getElementById('main')?.focus()}>Skip to content</button>
      {!bare && <aside className="side">
        <a className="brand" href="#/">{Icon.brand}Binary Star</a>
        <nav aria-label="Main"><Places at={at} /></nav>
        {mine.length > 0 && <div className="side-c" role="group" aria-label="My courses"><h2>My courses</h2>
          {mine.map((c) => <button type="button" key={c.id} aria-current={c === now ? 'true' : undefined} onClick={() => { if (map[c.id].next) { focus(c.id); go('/'); } else go('/course/' + c.id); }}><Dial part={map[c.id].done / map[c.id].all} />{c.title}</button>)}</div>}
        <a className="side-add" href="#/choose">{Icon.plus}{mine.length ? 'Add a course' : 'Choose your courses'}</a>
      </aside>}
      <div className="page">
        {children}
        <footer className="foot">
          <p>{INSTAGRAM_URL && <a href={INSTAGRAM_URL} target="_blank" rel="noopener">Follow on Instagram</a>}<a href="#/posts">Videos from our posts</a><a href="#/privacy">Privacy</a></p>
          <p>&copy; 2026 Ashwini Kumar Mathur. All rights reserved.</p>
        </footer>
      </div>
      {!bare && <nav className="tabs" aria-label="Main"><Places at={at} /></nav>}
    </div>
  );
}
