import { FormEvent, useRef, useState } from 'react';
import { addComment, removeComment } from '../lib/actions';
import { useKept } from '../lib/router';
import { meOf, useDB } from '../lib/store';
import { ago } from '../lib/util';
import { onYouTube, useLive } from '../lib/youtube';
import { Icon } from '../ui/icons';

/** Comments of this device, and under their own title the newest ones on YouTube. They open beside or below the video, never over it. A comment that is not posted yet waits until the app is closed. */
export function Comments({ vid, onClose }: { vid: string; onClose: () => void }) {
  const db = useDB(), me = meOf(db), [text, setText] = useKept('draft-' + vid, ''), top = useRef<HTMLHeadingElement>(null), [note, setNote] = useState(''), [sent, setSent] = useState(''), theirs = useLive()?.comments[vid] || [];
  const list = db.comments.filter((c) => c.vid === vid).sort((a, b) => b.at - a.at);
  function post(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) { setNote('Write something first.'); return; }
    if (!addComment(vid, text.trim())) { setNote('That did not post. Please try again.'); return; }
    setSent(text.trim()); setText(''); setNote('');
  }
  return (
    <section className="talk" aria-label="Comments">
      <header><h2 ref={top} tabIndex={-1}>Comments</h2><button type="button" className="ico-b" aria-label="Close comments" onClick={onClose}>{Icon.close}</button></header>
      <form onSubmit={post}>
        <textarea aria-label="Write a comment" maxLength={500} rows={2} autoFocus placeholder={`Comment as ${me?.name || 'you'}`} value={text} onChange={(e) => { setText(e.target.value); setNote(''); }} />
        <div><span>{text.length > 400 ? 500 - text.length + ' left' : ''}</span><button className="btn btn-solid" type="submit">Post</button></div>
      </form>
      <p className="err" role="status">{note}</p>
      {sent && <p className="note"><a href={onYouTube(vid)} target="_blank" rel="noopener" onClick={() => { navigator.clipboard?.writeText(sent).catch(() => {}); }}>Copy and post it on YouTube too</a></p>}
      <ol aria-live="polite">
        {!list.length && !theirs.length && <li className="note">No comments yet</li>}
        {list.map((c) => (
          <li key={c.id}><p className="talk-w"><strong>{c.name}</strong><small>{ago(c.at)}</small>{c.uid === me?.uid && <button type="button" className="txt" onClick={() => { if (confirm('Delete this comment?')) { removeComment(c.id); top.current?.focus(); } }}>Delete</button>}</p><p>{c.text}</p></li>
        ))}
      </ol>
      {theirs.length > 0 && <><h3>On YouTube</h3><ol>{theirs.map(([id, by, words, at]) => <li key={id}><p className="talk-w"><strong>{by}</strong><small>{ago(at)}</small><a href={onYouTube(vid, id)} target="_blank" rel="noopener">Reply</a></p><p>{words}</p></li>)}</ol></>}
    </section>
  );
}
