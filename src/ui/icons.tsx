import type { ReactNode } from 'react';
const line = (d: ReactNode) => <svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>;
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
export const Icon = {
  home: line(<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />),
  lectures: line(<><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10.2 9.2 4.8 2.8-4.8 2.8z" /></>),
  worksheets: line(<><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" /><path d="m8.5 9 1.3 1.3L12.2 8M8.5 15l1.3 1.3 2.4-2.3M14.5 9.5h2M14.5 15.5h2" /></>),
  you: line(<><circle cx="12" cy="8.2" r="3.9" /><path d="M4.5 20c.8-3.9 3.8-6 7.5-6s6.7 2.1 7.5 6" /></>),
  colour: line(<><path d="M12 3.5a8.5 8.500 0 1 0 0 17c1.500 0 2-.9 2-1.800 0-1.300-1-1.600-1-2.700 0-.9.700-1.500 1.700-1.500h2.300a3.500 3.500 0 0 0 3.500-3.500c0-4.200-3.800-7.500-8.500-7.500z" /><path d="M7.700 12h.01M9.500 8h.01M14.200 7.500h.01" /></>),
  search: line(<><circle cx="11" cy="11" r="7" {...stroke} /><path d="M16.500 16.500 21 21" {...stroke} /></>),
  sheet: line(<path d="M6 2h8l6 6v14H6z M14 2v6h6" {...stroke} />),
  play: line(<path d="M8 5v14l11-7z" />),
  check: line(<path d="M5 12.500l4.200 4.200L19 7" {...stroke} strokeWidth={3} />),
  download: line(<path d="M12 3v12m0 0l-5-5m5 5l5-5M4 21h16" {...stroke} />),
  filter: line(<path d="M4 7h16M7 12h10M10 17h4" {...stroke} />),
  talk: line(<path d="M4 5h16v11H9l-4 4v-4H4z" {...stroke} />),
  map: line(<path d="M8.500 6h12M8.500 12h12M8.500 18h12M3.700 6h.01M3.700 12h.01M3.700 18h.01" {...stroke} />),
  close: line(<path d="M6 6l12 12M18 6 6 18" {...stroke} />),
  next: line(<path d="M9 5l7 7-7 7" {...stroke} />),
  down: line(<path d="M5 9l7 7 7-7" {...stroke} />),
  again: line(<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v4.500h4.500" {...stroke} />),
  shorts: line(<><rect x="6.500" y="3" width="11" height="18" rx="3" /><path d="m10.600 9.300 3.900 2.700-3.900 2.700z" /></>),
  quiz: line(<><path d="M9 9.200a3 3 0 1 1 4.300 2.700c-.9.500-1.300 1-1.300 2.100M12 17.500h.01" {...stroke} /><circle cx="12" cy="12" r="9.200" {...stroke} /></>),
  full: line(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" {...stroke} />),
  heart: <svg className="ic-heart" viewBox="0 0 7 6" shapeRendering="crispEdges" aria-hidden="true"><path className="h-fill" d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" /><path className="h-line" d="M1 0h2v1H1zM4 0h2v1H4zM0 1h1v2H0zM6 1h1v2H6zM3 1h1v1H3zM1 3h1v1H1zM5 3h1v1H5zM2 4h1v1H2zM4 4h1v1H4zM3 5h1v1H3z" /></svg>,
  lock: <svg className="lock" viewBox="0 0 9 10" width="18" height="20" shapeRendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 1h1V0h3v1h1v3h1v6H1V4h1zM3 1v3h3V1zM4 6v2h1V6z" /></svg>,
  brand: <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="13" r="5.200" /><circle cx="21.500" cy="20.500" r="3.400" opacity=".75" /></svg>
};
