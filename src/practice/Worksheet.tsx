import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { COURSES, Course, nameOf, readOf } from '../data/content';
import { setDone } from '../lib/actions';
import { burst } from '../lib/fx';
import { loadDrawings, loadSheets, Page, useDrawings, useSheets } from '../lib/sheets';
import { useMe } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Diagram, Screen } from '../ui/Diagram';
import { Icon } from '../ui/icons';
import { Modal } from '../ui/Modal';
import { Leap } from './Leap';

/** Text with small matrices: "2 1 / 1 3" becomes two rows in brackets. */
function Words({ t }: { t: string }) {
  const num = '[−-]?\\d+(?:\\.\\d+)?', row = `${num}(?: ${num})+`;
  return t.split(new RegExp(`(${row}(?: / ${row})+)`)).map((x, i) => (i % 2 ? <span className="mx" key={i}>{x.split(' / ').map((l, k) => <span key={k}>{l.split(' ').map((v, j) => <i key={j}>{v}</i>)}</span>)}</span> : x));
}
/** The same page on A4, with room to write and the answers upside down at the bottom. Only the printer sees it. */
function Paper({ page, name, idea, picture }: { page: Page; name: string; idea: string; picture: string }) {
  return (
    <article className="paper">
      <header><b>Binary Star</b><span>Name <i /></span><span>Date <i /></span></header>
      <h1>{name}</h1><p className="paper-i">{idea}</p>
      {picture && <div className="pic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: picture }} />}
      <p className="paper-x"><b>Example</b> <Words t={page.x} /></p>
      <ol>{page.q.map(([q]) => <li key={q}><p><Words t={q} /></p><i /></li>)}</ol>
      <footer>{page.q.map(([q, a], i) => <span key={q}><b>{i + 1}</b> <Words t={a} /></span>)}</footer>
    </article>
  );
}
/** An answer takes the place of its button, and the focus with it. */
function Shown({ t }: { t: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return <p className="ws-s" tabIndex={-1} ref={ref}><Words t={t} /></p>;
}
/** The worksheet of a session: one page, one concept. It opens over the session and closes back to it. */
export function Worksheet({ vid, course = COURSES.find((c) => c.ids.includes(vid))!, next, onNext, onClose }: { vid: string; course?: Course; next?: string; onNext?: () => void; onClose: () => void }) {
  const me = useMe(), app = useApp(), sheets = useSheets(), pics = useDrawings(vid), page = sheets && sheets !== 'failed' ? sheets[vid] : null, [shown, setShown] = useState<number[]>([]), [fresh, setFresh] = useState(false), [err, setErr] = useState('');
  const top = useRef<HTMLHeadingElement>(null), idea = readOf(vid)?.idea || '', done = !!me?.done[vid];
  useEffect(() => { top.current?.focus({ preventScroll: true }); }, [page]);
  const leave = (then?: () => void) => { onClose(); if (then) setTimeout(then); };
  const mark = useRef<HTMLButtonElement>(null);
  function tick(on: boolean) {
    if (!setDone(vid, on)) { setErr('That did not save. Try again.'); return; }
    setErr(''); setFresh(on);
    if (on) burst(mark.current, 40);
  }
  async function print() {                                                            // the file is named after the page
    if (!pics || pics === 'failed') { await loadDrawings(vid); await new Promise((f) => setTimeout(f, 50)); }      // the picture first
    const was = document.title;
    addEventListener('afterprint', () => { document.title = was; }, { once: true });
    document.title = 'Binary Star - ' + nameOf(vid);
    window.print();
  }
  return (
    <Modal className="paper-w sheet1" label={'Worksheet: ' + nameOf(vid)} onClose={onClose} backdrop={false}>
      <header className="top"><button type="button" className="ico-b" aria-label="Close" onClick={onClose}>{Icon.close}</button><strong>Worksheet</strong><span className="top-e" /></header>
      {!page ? <div className="fin" role="status">{sheets === 'failed' ? <><p>The worksheet did not load. Check your connection.</p><button type="button" className="btn" onClick={() => { loadSheets(); loadDrawings(vid); }}>Try again</button></> : <p>One moment…</p>}</div> : (
        <div className="ws" data-hue={course.cat}>
          <div className="ws-a">
            <h2 ref={top} tabIndex={-1}>{nameOf(vid)}</h2><p className="ws-i">{idea}</p>
            <Screen lit className="ws-p" label={page.a}><Diagram vid={vid} course={course.id} /></Screen>
            <p className="ws-x"><b>Example</b><Words t={page.x} /></p>
          </div>
          <div className="ws-b">
            <h3>Your turn</h3>
            <ol>{page.q.map(([q, a], i) => (
              <li key={q}><p><Words t={q} /></p>{shown.includes(i) ? <Shown t={a} /> : <button type="button" className="txt" aria-label={'Show the answer to question ' + (i + 1)} onClick={() => setShown([...shown, i])}>Show answer</button>}</li>
            ))}</ol>
            {done && fresh && next && <Leap course={course} to={next} />}
            <div className="ws-e">
              <button type="button" className={'btn' + (done ? ' is-done' : ' btn-solid')} ref={mark} aria-pressed={done} onClick={() => (me ? tick(!done) : app.askProfile(() => tick(true)))}>{done && Icon.check}{done ? 'Done' : 'Mark as done'}</button>
              {done && <button type="button" className="btn btn-solid" onClick={() => leave(next ? onNext : undefined)}>{next ? 'Next' : 'Back'}</button>}
              <p className="err" role="alert">{err}</p>
              <button type="button" className="txt" onClick={print}>Print or save as PDF</button>
            </div>
          </div>
        </div>
      )}
      {page && createPortal(<Paper page={page} name={nameOf(vid)} idea={idea} picture={(pics && pics !== 'failed' && pics[vid]?.p) || ''} />, document.body)}
    </Modal>
  );
}
