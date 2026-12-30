import { useRef } from 'react';
import { likes, setReact } from '../lib/actions';
import { burst } from '../lib/fx';
import { useDB, meOf } from '../lib/store';
import { useApp } from './app-context';
import { Icon } from './icons';

function useToggle(key: string, onSaved?: (on: boolean) => void) {
  const db = useDB(), me = meOf(db), app = useApp(), ref = useRef<HTMLButtonElement>(null), on = !!me?.reacts[key];
  const toggle = (many = 14) => {
    if (!me) { app.askProfile(); return; }
    if (!on) { burst(ref.current, 'like', many); ref.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(.9)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 450); }
    if (setReact(key, !on)) onSaved?.(!on); else app.say('That did not save. Try again?', 'sad');
  };
  return { db, on, ref, toggle };
}
export function Like({ vid, onSaved }: { vid: string; onSaved?: (on: boolean) => void }) {
  const { db, on, ref, toggle } = useToggle('v_' + vid, onSaved), n = likes(db, vid);
  return <button ref={ref} type="button" className="yt-like" aria-pressed={on} onClick={() => toggle()}>{Icon.heart}<span className="t">{on ? 'Liked' : 'Like'}</span><span className="n">{n || ''}</span></button>;
}
export function Subscribe({ onSaved }: { onSaved?: (on: boolean) => void }) {
  const { on, ref, toggle } = useToggle('channel', onSaved);
  return <button ref={ref} type="button" className="yt-sub" aria-pressed={on} title="Free membership of this app (separate from YouTube)" onClick={() => toggle()}>{Icon.tick}<span className="t">{on ? 'Subscribed' : 'Subscribe'}</span></button>;
}
