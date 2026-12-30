import { useState } from 'react';
import DATA from '../data/posts.json';
import { INSTAGRAM_URL } from '../config';
import { COURSES, sessionOf } from '../data/content';
import { Icon } from '../ui/icons';

/** What a poster asked, its YouTube video, its Instagram Reel ('' when there is none), and 1 for a full lesson or 0 for a Short. Made by posters/make_all.py. */
export const POSTS = DATA as [string, string, string, number][];
const plain = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[’'‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const findPosts = (q: string) => { const ws = plain(q).split(' ').filter(Boolean); return POSTS.filter(([t]) => ws.every((w) => plain(t).includes(w))); };
/** The session the video belongs to, with its quiz and worksheet. */
export const lessonOf = (id: string) => { const v = sessionOf(id), c = COURSES.find((x) => x.ids.includes(v)); return c && `/course/${c.id}/${v}`; };
const STEP = 12;

/** Links in an Instagram caption cannot be tapped, so the link in the bio leads here. The video plays in this app, on the full screen, with its quiz and worksheet; the other buttons open it on YouTube and Instagram. */
export function Posts() {
  const [q, setQ] = useState(''), [n, setN] = useState(STEP), found = findPosts(q);
  return (
    <main id="main" tabIndex={-1} className="wrap view posts">
      <h1>From our posts</h1>
      <label className="search">{Icon.search}<input type="search" aria-label="Find a post" placeholder="What did the post ask?" value={q} onChange={(e) => { setQ(e.target.value); setN(STEP); }} /></label>
      <ul>
        {found.slice(0, n).map(([title, id, reel]) => (
          <li key={id}><h2>{title}</h2>
            <div className="posts-b">
              <a className="btn btn-solid" href={'#' + lessonOf(id)} aria-label={'Watch ' + title}>{Icon.play}Watch</a>
              <a className="btn yt-red" href={'https://youtu.be/' + id} target="_blank" rel="noopener" aria-label={`${title} on YouTube (opens a new tab)`}>YouTube</a>
              {reel && <a className="btn" href={`https://www.instagram.com/reel/${reel}/`} target="_blank" rel="noopener" aria-label={`${title}, the Reel on Instagram (opens a new tab)`}>Instagram</a>}
            </div></li>
        ))}
      </ul>
      {!found.length && <p className="posts-0" role="status">No post with those words. Try just one, or <a href={INSTAGRAM_URL} target="_blank" rel="noopener">look on Instagram</a>.</p>}
      {found.length > n && <button type="button" className="btn" onClick={() => setN(n + STEP)}>Show more</button>}
    </main>
  );
}
