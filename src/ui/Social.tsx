import { INSTAGRAM_URL, YOUTUBE_URL } from '../config';
const YT = <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10.2 9.3v5.4l4.6-2.7z" /></svg>;
const IG = <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17 7h.01" /></svg>;
/** The address ends in ?sub_confirmation=1, so YouTube itself asks "Subscribe to this channel?". A link without an address stays hidden. */
export const SOCIAL = [
  { key: 'youtube', name: 'Subscribe on YouTube', url: YOUTUBE_URL && YOUTUBE_URL + '?sub_confirmation=1', icon: YT },
  { key: 'instagram', name: 'Follow on Instagram', url: INSTAGRAM_URL, icon: IG }
].filter((x) => x.url);
export const SocialLinks = () => <div className="social">{SOCIAL.map((x) => <a key={x.key} className="btn" href={x.url} target="_blank" rel="noopener">{x.icon}{x.name}</a>)}</div>;
