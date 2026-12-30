import { YOUTUBE_URL } from '../config';
import { subscribed } from '../lib/actions';
import { useDB } from '../lib/store';
const YT = <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10.2 9.3v5.4l4.6-2.7z" /></svg>;
/** The address ends in ?sub_confirmation=1, so YouTube itself asks "Subscribe to this channel?". A link without an address stays hidden.
    Never tie it to anything in the app: YouTube does not allow a reward for subscribing (API policies, "incentives"). */
export const SOCIAL = [
  { key: 'youtube', name: 'Subscribe on YouTube', url: YOUTUBE_URL && YOUTUBE_URL + '?sub_confirmation=1', icon: YT }
].filter((x) => x.url);
/** The Subscribe button: it opens YouTube's own "Subscribe to this channel?" in a new tab. Once tapped, it is gone everywhere in the app. */
export function Subscribe({ big }: { big?: boolean }) {
  if (useDB().yt) return null;
  return <>{SOCIAL.map((x) => <a key={x.key} className={big ? 'btn yt-red' : 'yt-sub yt-red'} href={x.url} target="_blank" rel="noopener" title={x.name} aria-label={x.name + ' (opens a new tab)'}
    onClick={() => setTimeout(subscribed, 600) /* after the browser has followed the link */}>{x.icon}<span className="t">{big ? x.name : 'Subscribe'}</span></a>)}</>;
}
