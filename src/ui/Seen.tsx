/** "Watched", in words or only as a tick beside a label. */
export const Seen = ({ mark }: { mark?: boolean }) => <span className={'seen' + (mark ? ' seen-mark' : '')}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.4 3.4L13 5" /></svg><span className={mark ? 'sr' : ''}>{mark ? ', watched' : 'Watched'}</span></span>;
