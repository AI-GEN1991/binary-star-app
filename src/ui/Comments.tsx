import { FormEvent, useState } from 'react';
import { addComment, removeComment } from '../lib/actions';
import { meOf, useDB } from '../lib/store';
import { ago } from '../lib/util';

export function Comments({ vid, onPosted }: { vid: string; onPosted: () => void }) {
  const db = useDB(), me = meOf(db), [text, setText] = useState(''), [note, setNote] = useState('');
  const list = db.comments.filter((c) => c.vid === vid).sort((a, b) => b.at - a.at);
  function post(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) { setNote('Write something first.'); return; }
    if (!addComment(vid, text.trim())) { setNote('That did not post. Please try again.'); return; }
    setText(''); setNote(''); onPosted();
  }
  return (
    <div className="cmt">
      <form onSubmit={post}>
        <textarea aria-label="Write a comment" maxLength={500} rows={2} placeholder="Ask a question or share what helped..." value={text} onChange={(e) => { setText(e.target.value); setNote(''); }} autoFocus />
        <div className="cmt-row"><span className="cmt-count">{text ? text.length + ' / 500' : 'Shown with your name'}</span><button className="btn btn-solid cmt-post" type="submit">Post</button></div>
      </form>
      <p className="cmt-status" role="status">{note}</p>
      <ol className="cmt-list" aria-live="polite">
        {!list.length && <li className="cmt-empty">No comments yet. Be the first to ask or share!</li>}
        {list.map((c) => (
          <li className="cmt-item" key={c.id}>
            <div className="cmt-head"><strong>{c.name}</strong><span className="cmt-when">{ago(c.at)}</span>
              {(c.uid === me?.uid || me?.role === 'mentor') && <button type="button" className="cmt-del" onClick={() => { if (confirm('Delete this comment?')) removeComment(c.id); }}>Delete</button>}</div>
            <p className="cmt-text">{c.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
