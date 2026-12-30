import { useEffect, useRef, useState } from 'react';
import { BOOK, sheetById } from '../data/content';
import { setDone } from '../lib/actions';
import { User } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Icon } from '../ui/icons';
import { DoneBox } from './Worksheets';

function Page({ src, label, eager }: { src: string; label: string; eager: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [show, setShow] = useState(eager);
  useEffect(() => {
    if (show) return;
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setShow(true); }, { rootMargin: '800px 0px' });
    o.observe(ref.current!);
    return () => o.disconnect();
  }, [show]);
  return <div ref={ref} className="sheet-page" role="img" aria-label={label} style={show ? { backgroundImage: `url("./${src}")` } : undefined} />;
}
/** Worksheet pages, full screen. The address opens it, so Back closes it. */
export function Viewer({ id, me, onClose }: { id: string; me: User; onClose: () => void }) {
  const app = useApp(), [from] = useState(() => document.activeElement as HTMLElement | null), close = useRef<HTMLButtonElement>(null), sheet = id === 'practice' ? null : sheetById(id), pages = sheet ? sheet.pages : BOOK.pages, pdf = sheet ? sheet.pdf : BOOK.pdf, done = !!sheet && !!me.done[sheet.id];
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onClose(); };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); setTimeout(() => { if (from?.isConnected) from.focus({ preventScroll: true }); }); };
  }, [onClose, from]);
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-labelledby="viewer-title">
      <div className="viewer-bar">
        <strong id="viewer-title">{sheet ? `${sheet.no}  ${sheet.title}` : 'Practice Book'}</strong>
        <span className="viewer-tools">
          {sheet && <button type="button" className="btn done" aria-pressed={done} aria-label={done ? 'Done' : 'Mark done'} onClick={() => { if (!setDone(sheet.id, !done)) app.say('That did not save. Try again?', 'sad'); }}><DoneBox /><span className="t">{done ? 'Done' : 'Mark done'}</span></button>}
          {pdf && <a className="btn" href={'./' + pdf} download aria-label="Download PDF">{Icon.download}PDF</a>}
          <button type="button" className="btn btn-solid" ref={close} onClick={onClose}>Close</button>
        </span>
      </div>
      <div className="viewer-pages" tabIndex={0} style={BOOK.ratio && !sheet ? ({ '--page-ratio': BOOK.ratio } as React.CSSProperties) : undefined}>{pages.map((p, i) => <Page key={p} src={p} eager={i < 3} label={`Page ${i + 1} of ${pages.length}`} />)}</div>
    </div>
  );
}
