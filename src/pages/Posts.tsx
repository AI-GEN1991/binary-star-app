import { useState } from 'react';
import { INSTAGRAM_URL } from '../config';
import { lessonOf } from '../lib/path';
import { findPosts } from '../lib/posts';
import { Icon } from '../ui/icons';
const STEP = 12;

/** Links in an Instagram caption cannot be tapped, so the link in the bio leads here. The video plays in this app with its quiz and worksheet; the other buttons open it on YouTube and Instagram. */
export function Posts() {
  const [q, setQ] = useState(''), [n, setN] = useState(STEP), found = findPosts(q);
  return (
    <main id="main" tabIndex={-1} className="lib posts">
      <header className="lib-h"><h1>From our posts</h1>
        <label className="search">{Icon.search}<input type="search" aria-label="Find a post" placeholder="What did the post ask?" value={q} onChange={(e) => { setQ(e.target.value); setN(STEP); }} /></label></header>
      <ul>
        {found.slice(0, n).map(([title, id, reel]) => (
          <li className="card" key={id}><h2>{title}</h2>
            <div>
              <a className="btn btn-solid" href={'#' + lessonOf(id)} aria-label={'Watch ' + title}>{Icon.play}Watch</a>
              <a className="btn yt-red" href={'https://youtu.be/' + id} target="_blank" rel="noopener" aria-label={`${title} on YouTube (opens a new tab)`}>YouTube</a>
              {reel && <a className="btn" href={`https://www.instagram.com/reel/${reel}/`} target="_blank" rel="noopener" aria-label={`${title}, the Reel on Instagram (opens a new tab)`}>Instagram</a>}
            </div></li>
        ))}
      </ul>
      {!found.length && <p className="note" role="status">No post with those words. Try just one, or <a href={INSTAGRAM_URL} target="_blank" rel="noopener">look on Instagram</a>.</p>}
      {found.length > n && <button type="button" className="btn" onClick={() => setN(n + STEP)}>Show more</button>}
    </main>
  );
}
