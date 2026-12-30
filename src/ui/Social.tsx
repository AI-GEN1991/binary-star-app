import { INSTAGRAM_URL, YOUTUBE_URL } from '../config';
export const SOCIAL = [['YouTube', 'Binary Star on YouTube', YOUTUBE_URL], ['Instagram', 'Instagram', INSTAGRAM_URL]].filter((x) => x[2]);
export const SocialLinks = () => <p className="social">{SOCIAL.map(([k, name, url]) => <a key={k} className="btn" href={url} target="_blank" rel="noopener">{name}</a>)}</p>;
