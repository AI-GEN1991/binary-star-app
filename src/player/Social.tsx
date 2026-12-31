import { useEffect, useRef, useState } from 'react';
import { setReact } from '../lib/actions';
import { meOf, useDB } from '../lib/store';
import { calm } from '../lib/util';
import { brief, onYouTube, useLive } from '../lib/youtube';
import { useApp } from '../ui/app-context';
import { Icon } from '../ui/icons';

export function Like({ vid }: { vid: string }) {
  const key = 'v_' + vid, me = meOf(useDB()), app = useApp(), ref = useRef<HTMLButtonElement>(null), on = !!me?.reacts[key], [bad, setBad] = useState(false);
  const save = (yes: boolean) => {
    const ok = setReact(key, yes);
    setBad(!ok);
    if (ok && yes && !calm()) ref.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 450);      // no sparks here: they would fly over the video
  };
  return <><button ref={ref} type="button" className="act" aria-pressed={on} onClick={() => (me ? save(!on) : app.askProfile(() => save(true)))}>{Icon.heart}<span>{bad ? 'Not saved' : 'Like'}</span></button><span className="sr" role="status">{bad ? 'That did not save. Try again.' : ''}</span></>;
}
export function Talk({ vid, open, onOpen }: { vid: string; open: boolean; onOpen: (on: boolean) => void }) {
  const db = useDB(), app = useApp(), some = db.comments.some((c) => c.vid === vid), ref = useRef<HTMLButtonElement>(null), was = useRef(open);
  useEffect(() => { if (was.current && !open) ref.current?.focus({ preventScroll: true }); was.current = open; }, [open]);
  return <button ref={ref} type="button" className="act" aria-expanded={open} onClick={() => (meOf(db) ? onOpen(!open) : app.askProfile(() => onOpen(true)))}>{Icon.talk}<span>{some ? 'Comments' : 'Comment'}</span></button>;
}
/** What YouTube shows for this video, always named as YouTube's; without numbers, a way there. */
export function OnYouTube({ vid }: { vid: string }) {
  const [n, more] = brief(useLive(), vid);
  return <a className="on-yt" href={onYouTube(vid)} target="_blank" rel="noopener">{Icon.video}<span>{n ? <>{n}{more && <span className="sr"> and {more}</span>} on{'\u00a0'}YouTube</> : 'Open on YouTube'}</span></a>;
}
