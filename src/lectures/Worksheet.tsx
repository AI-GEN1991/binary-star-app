import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lecture, readOf } from '../data/content';
import { setDone } from '../lib/actions';
import { burst } from '../lib/fx';
import { useMe } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { pauseVideos } from '../ui/YouTube';

/** One concept: its name, a picture, a worked example, and three questions with answers. Written in scripts/worksheets. */
export type Page = { t: string; x: string; q: [string, string][]; p: string };
let pages: Record<string, Page> | null = null;
const load = async () => (pages ||= (await import('../data/sheets.json')).default as unknown as Record<string, Page>);

const Picture = ({ svg }: { svg: string }) => <div className="pic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;

/** Text with small matrices: "2 1 / 1 3" becomes two rows in brackets. */
function Words({ t }: { t: string }) {
  const num = '[−-]?\\d+(?:\\.\\d+)?', row = `${num}(?: ${num})+`;
  return t.split(new RegExp(`(${row}(?: / ${row})+)`)).map((x, i) => (i % 2 ? <span className="mx" key={i}>{x.split(' / ').map((l, k) => <span key={k}>{l.split(' ').map((v, j) => <i key={j}>{v}</i>)}</span>)}</span> : x));
}
/** The same page on A4, with room to write and the answers upside down at the bottom. Only the printer sees it. */
export function Paper({ page, idea }: { page: Page; idea: string }) {
  return (
    <article className="paper">
      <header><b>Binary Star</b><span>Name <i /></span><span>Date <i /></span></header>
      <h1>{page.t}</h1><p className="paper-i">{idea}</p>
      <Picture svg={page.p} />
      <p className="paper-x"><b>Example</b> <Words t={page.x} /></p>
      <ol>{page.q.map(([q]) => <li key={q}><p><Words t={q} /></p><i /></li>)}</ol>
      <footer>{page.q.map(([q, a], i) => <span key={q}><b>{i + 1}</b> <Words t={a} /></span>)}</footer>
    </article>
  );
}
/** The worksheet of a session: one page, one concept. It opens over the session and closes back to it. */
export function Worksheet({ vid, next, onClose }: { vid: string; next: (() => void) | null; onClose: () => void }) {
  const me = useMe(), app = useApp(), [page, setPage] = useState<Page | null>(pages?.[vid] || null), [failed, setFailed] = useState(false), [shown, setShown] = useState<number[]>([]);
  const top = useRef<HTMLHeadingElement>(null), idea = readOf(vid)?.idea || '', title = lecture(vid).title, done = !!me?.done[vid];
  useEffect(() => { pauseVideos(); if (!pages) load().then((all) => setPage(all[vid]), () => setFailed(true)); }, [vid]);
  useEffect(() => { top.current?.focus(); }, [page]);
  const leave = (then?: (() => void) | null) => { onClose(); if (then) setTimeout(then); };
  function tick(el: Element) {
    if (!me) { leave(app.askProfile); return; }
    if (!setDone(vid, !done)) { app.say('That did not save. Try again?', 'sad'); return; }
    if (!done) burst(el, 'right', 40);
  }
  function print() {                                    // the file is named after the page
    const was = document.title;
    addEventListener('afterprint', () => { document.title = was; }, { once: true });
    document.title = 'Binary Star - ' + page!.t;
    window.print();
  }
  return (
    <Modal className="quiz sheet1" label={'Worksheet: ' + title} onClose={onClose} backdrop={false}>
      <div className="qz-top"><button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button><strong>{title}</strong></div>
      {!page ? <p className="s1-wait" role="status">{failed ? 'The worksheet did not load. Check your connection and open it again.' : 'One moment…'}</p> : (
        <div className="s1">
          <h2 ref={top} tabIndex={-1}>{page.t}</h2><p className="s1-i">{idea}</p>
          <Picture svg={page.p} />
          <p className="s1-x"><b>Example</b><Words t={page.x} /></p>
          <h3>Your turn</h3>
          <ol>{page.q.map(([q, a], i) => (
            <li key={q}><p><Words t={q} /></p>{shown.includes(i) ? <p className="s1-a" role="status"><Words t={a} /></p> : <button type="button" className="btn" aria-label={'Show the answer to question ' + (i + 1)} onClick={() => setShown([...shown, i])}>Show answer</button>}</li>
          ))}</ol>
          <div className="s1-end">
            <button type="button" className={'btn done1' + (done ? '' : ' btn-solid')} aria-pressed={done} onClick={(e) => tick(e.currentTarget)}>{done && Icon.check}{done ? 'Done' : 'Mark as done'}</button>
            {done && (next ? <button type="button" className="btn btn-solid" onClick={() => leave(next)}>Next</button> : <button type="button" className="btn btn-solid" onClick={onClose}>Back</button>)}
            <button type="button" className="txt" onClick={print}>Print or save as PDF</button>
          </div>
        </div>
      )}
      {page && createPortal(<Paper page={page} idea={idea} />, document.body)}
    </Modal>
  );
}
