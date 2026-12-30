import { ReactNode } from 'react';
import { INSTAGRAM_URL } from '../config';
import { useMe } from '../lib/store';
import { smooth } from '../lib/util';
import { useApp } from './app-context';
import { Face } from './Face';
import { Icon } from './icons';

export type Place = 'home' | 'shorts' | 'lectures' | 'you';
const PLACES: [Place, string, string][] = [['home', 'Home', '/'], ['shorts', 'Shorts', '/reels'], ['lectures', 'Lectures', '/lectures'], ['you', 'You', '/you']];

function Links({ at, icons }: { at: Place; icons?: boolean }) {
  return PLACES.map(([id, name, to]) => (
    <a key={id} href={'#' + to} aria-current={at === id ? 'page' : undefined}
      onClick={(e) => { if (location.hash.replace(/^#/, '') === to || (to === '/' && !location.hash)) { e.preventDefault(); window.scrollTo({ top: 0, behavior: smooth() }); } }}>
      {icons && Icon[id]}{name}
    </a>
  ));
}
export function Shell({ at, inert, children }: { at: Place; inert: boolean; children: ReactNode }) {
  const me = useMe(), app = useApp();
  return (
    <div inert={inert}>
      <button type="button" className="skip" onClick={() => document.getElementById('main')?.focus()}>Skip to content</button>
      <div className="brandbar"><div className="wrap brandbar-in">
        <a className="brand" href="#/">{Icon.brand}<span>Binary Star</span></a>
        <nav aria-label="Main"><Links at={at} /></nav>
        <div className="bar-r">
          <button type="button" className="ico-b" aria-label="Change colour" onClick={app.pickColour}>{Icon.colour}</button>
          <div className="auth">{me ? <a className="me" href="#/you" aria-label="You" aria-current={at === 'you' ? 'page' : undefined}><Face name={me.name} /></a> : <button type="button" className="btn" onClick={app.askProfile}>Start</button>}</div>
        </div>
      </div></div>
      {children}
      <nav className="tabs" aria-label="Sections"><Links at={at} icons /></nav>
      <footer className="footer"><div className="wrap footer-in">
        <p>&copy; 2026 Ashwini Kumar Mathur. All rights reserved.</p>
        <p>{INSTAGRAM_URL && <><a href={INSTAGRAM_URL} target="_blank" rel="noopener">Follow on Instagram</a> · </>}<a href="#/posts">Videos from our posts</a> · <a href="#/privacy">Privacy</a></p>
      </div></footer>
    </div>
  );
}
