import { YOUTUBE_URL } from '../config';
import { subscribed } from '../lib/actions';
import { useDB } from '../lib/store';
import { Icon } from './icons';

/** The Subscribe button: it opens YouTube's own "Subscribe to this channel?" in a new tab. Once tapped, it is gone everywhere in the app.
    Never tie it to anything in the app: YouTube does not allow a reward for subscribing (API policies, "incentives"). */
export function Subscribe({ big }: { big?: boolean }) {
  if (useDB().yt || !YOUTUBE_URL) return null;
  return <a className={'yt-red ' + (big ? 'btn' : 'sub-s')} href={YOUTUBE_URL + '?sub_confirmation=1'} target="_blank" rel="noopener" aria-label="Subscribe on YouTube (opens a new tab)"
    onClick={() => setTimeout(subscribed, 600) /* after the browser has followed the link */}>{Icon.video}<span>{big ? 'Subscribe on YouTube' : 'Subscribe'}</span></a>;
}
