import type { ReactNode } from 'react';
/* One set of icons: 24 x 24, one stroke width, round ends. `f` is a filled one. */
const line = (d: ReactNode) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{d}</svg>;
const fill = (d: string) => <svg className="ic f" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export const Icon = {
  /* places */
  home: line(<path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20.5V15h5v5.5" />),
  shorts: line(<><rect x="6" y="3" width="12" height="18" rx="3.5" /><path className="fl" d="M10.4 9.2v5.6l4.4-2.8z" /></>),
  library: line(<path d="M5 4.5v15M9.5 4.5v15M14 5.2l4.6 14" />),
  you: line(<><circle cx="12" cy="8.2" r="3.9" /><path d="M4.8 20c.9-3.7 3.7-5.6 7.2-5.6s6.3 1.9 7.2 5.6" /></>),
  /* learning */
  play: fill('M7 4.6c0-1 1-1.6 1.9-1.1l11.3 7.2c.8.5.8 1.7 0 2.2L8.9 20.5c-.9.5-1.9-.1-1.9-1.1z'),
  pause: fill('M7 4.5h3.2a.8.8 0 0 1 .8.8v13.400a.8.8 0 0 1-.8.8H7a.8.8 0 0 1-.8-.8V5.300a.8.8 0 0 1 .8-.8zM13.8 4.500H17a.8.8 0 0 1 .8.8v13.400a.8.8 0 0 1-.8.8h-3.200a.8.8 0 0 1-.8-.8V5.300a.8.8 0 0 1 .8-.8z'),
  less: line(<><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.500M4.5 4v4.500H9" /><text x="12.3" y="15" textAnchor="middle">10</text></>),
  more: line(<><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.500M19.5 4v4.500H15" /><text x="11.7" y="15" textAnchor="middle">10</text></>),
  quiz: line(<><circle cx="12" cy="12" r="9" /><path d="M9.3 9.4a2.8 2.8 0 1 1 4.2 2.6c-1 .6-1.5 1.1-1.5 2.1M12 17h.01" /></>),
  sheet: line(<path d="M7 3h7l5 5v11.5A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3H7M14 3v5h5M8.5 13h7M8.5 17h4" />),
  again: line(<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.5H9" />),
  lectures: line(<><rect x="3" y="5" width="18" height="14" rx="3" /><path className="fl" d="m10.3 9.2 4.7 2.8-4.7 2.8z" /></>),
  /* moving about */
  search: line(<><circle cx="11" cy="11" r="6.3" /><path d="m16 16 4 4" /></>),
  close: line(<path d="m6 6 12 12M18 6 6 18" />),
  back: line(<path d="m14.5 6-6 6 6 6" />),
  next: line(<path d="m9.5 6 6 6-6 6" />),
  down: line(<path d="m6 9.5 6 6 6-6" />),
  map: line(<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />),
  plus: line(<path d="M12 5.5v13M5.5 12h13" />),
  check: line(<path d="m5.5 12.5 4.3 4.3 8.7-9.3" />),
  full: line(<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />),
  /* the rest */
  heart: line(<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />),
  talk: line(<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z" />),
  colour: line(<path d="M12 3.8s6 6.2 6 10.4a6 6 0 0 1-12 0C6 10 12 3.8 12 3.8z" />),
  lock: line(<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>),
  chart: line(<path d="M5 20v-6h4.5v6M9.5 20V8h5v12M14.5 20v-8.5H19V20M3.5 20h17" />),
  download: line(<path d="M12 4v11m0 0-5-5m5 5 5-5M4.5 20h15" />),
  video: line(<><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path className="fl" d="M10.2 9.3v5.4l4.6-2.7z" /></>),
  brand: <Logo />
};
/** Two stars that circle each other: the big one stays, the small one takes the learner's colour. */
export function Logo() { return <svg className="logo" viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="18.5" r="9" /><circle className="logo-b" cx="26" cy="7.5" r="4" /></svg>; }
