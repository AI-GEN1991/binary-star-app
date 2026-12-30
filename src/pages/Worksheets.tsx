import { useCallback, useEffect, useRef, useState } from 'react';
import { MODULES, Module, SHEETS, Sheet, moduleOf } from '../data/content';
import { FREE_SHEETS, hasPlan, sheetAccess } from '../lib/access';
import { videoStatus } from '../lib/learn';
import { Seen } from '../ui/Seen';
import { setDone } from '../lib/actions';
import { go, keep, kept, useKept } from '../lib/router';
import { getDB, meOf, useDB, User } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Cover } from '../ui/Cover';
import { Ember } from '../ui/Ember';
import { Flyer } from '../ui/Flyer';
import { Icon } from '../ui/icons';
import { Player, useSay } from '../ui/Player';
import { JUMP, jumpTo } from './jump';

type Filter = 'all' | 'todo' | 'done';
const mine = () => (hasPlan(getDB()) ? SHEETS : SHEETS.filter((s) => FREE_SHEETS.has(s.id))), nextOf = (me: User) => mine().find((s) => !me.done[s.id]);
export const DoneBox = () => <span className="box" aria-hidden="true">{Icon.check}</span>;

export function Worksheets({ me, quiet }: { me: User; quiet: boolean }) {
  const app = useApp(), db = useDB(), [q, setQ] = useKept('ws-q', ''), [filter, setFilter] = useKept<Filter>('ws-filter', 'all');
  const [open, setOpen] = useKept<string[]>('ws-open', nextOf(me) ? [moduleOf(nextOf(me)!.id).id] : []);      // opens on the topic with the next one to do
  const [playing, setPlaying] = useState(''), [flash, setFlash] = useState(''), [cheer, setCheer] = useState<{ id: string; text: string } | null>(null), [line, say] = useSay(), timer = useRef(0);
  const [wide, setWide] = useState(innerWidth >= 1100);

  const jump = useCallback(() => {
    const id = kept('jump', '');
    if (!id) return;
    keep('jump', '');
    setCheer(null); setQ(''); setFilter('all');
    setOpen((o) => [...new Set([...o, moduleOf(id).id])]);
    setFlash(id);
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'center' }), 60);
    setTimeout(() => setFlash(''), 1700);
  }, [setFilter, setOpen, setQ]);
  useEffect(() => { jump(); addEventListener(JUMP, jump); return () => removeEventListener(JUMP, jump); }, [jump]);
  useEffect(() => { const f = () => setWide(innerWidth >= 1100); addEventListener('resize', f); return () => { removeEventListener('resize', f); clearTimeout(timer.current); }; }, []);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean), narrowed = words.length > 0 || filter !== 'all';
  const fits = (s: Sheet) => { const t = `${s.no} ${s.title} ${s.text}`.toLowerCase(); return words.every((w) => t.includes(w)) && (filter === 'all' || (filter === 'done') === !!me.done[s.id]); };
  const shown = MODULES.map((m) => ({ m, list: m.sheets.filter(fits) })).filter((x) => x.list.length), next = nextOf(me);
  const nextButton = (s: Sheet) => <button type="button" className="row-next" onClick={() => jumpTo(s.id)}>Next: {s.no} {s.title} →</button>;

  function tick(s: Sheet) {
    const on = !me.done[s.id];
    if (!setDone(s.id, on)) { app.say('Oh no, that did not save. Try again?', 'sad'); return; }
    setCheer(null);
    if (!on) return;
    const now = meOf(getDB())!, n = mine().filter((x) => now.done[x.id]).length, nx = nextOf(now);
    const text = !nx ? 'All done. You are on fire!' : moduleOf(s.id).sheets.every((x) => now.done[x.id]) ? 'Topic complete!' : ['Fired up!', 'Boom! Nice work.', 'One more down!', 'Brain +10!'][n % 4];
    if (playing === s.id) { say(text, 'fire', 7000, nx && nextButton(nx)); return; }
    setCheer({ id: s.id, text });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCheer(null), 7800);
  }
  const seen = (s: Sheet) => s.videos.every((v) => videoStatus(me.learn, v.id) === 'Watched');
  const row = (s: Sheet, m: Module) => {
    const done = !!me.done[s.id], access = sheetAccess(db, s.id);
    return (
      <li key={s.id} id={s.id} data-module={m.id} className={'ws' + (done ? ' is-done' : '') + (flash === s.id ? ' flash' : '')}>
        <div className="ws-no" aria-hidden="true">{s.no}</div>
        <div className="ws-main"><h3>{s.title}</h3><p>{s.text}</p></div>
        <div className="ws-actions">
          {access === 'plan' ? <button type="button" className="btn" aria-label={'Full practice worksheet: ' + s.title} onClick={app.askPlan}>{Icon.lock}Unlock</button>
            : access === 'join' ? <button type="button" className="btn" aria-label={'Unlock with free Subscribe: ' + s.title} onClick={() => go('/view/' + s.id)}>{Icon.lock}Unlock</button>
            : <button type="button" className="btn btn-solid" aria-label={'Open worksheet: ' + s.title} onClick={() => go('/view/' + s.id)}>{Icon.sheet}Open</button>}
          {s.videos.length ? <button type="button" className="btn" aria-expanded={playing === s.id} aria-label={(seen(s) ? 'Watched, watch again: ' : 'Watch lecture: ') + s.title} onClick={() => setPlaying(playing === s.id ? '' : s.id)}>{seen(s) ? <Seen /> : <>{Icon.play}Watch{s.videos.length > 1 && ` (${s.videos.length})`}</>}</button>
            : <span className="btn novideo">{Icon.play}Video soon</span>}
          {(access === 'open' || done) && <button type="button" className="btn done" aria-pressed={done} aria-label={(done ? 'Done: ' : 'Mark done: ') + s.title} onClick={() => tick(s)}><DoneBox /><span className="t">{done ? 'Done' : 'Mark done'}</span></button>}
        </div>
        {playing === s.id && <Player videos={s.videos} showTitle line={line} say={say} onEnd={() => (me.done[s.id] || access !== 'open' ? say(access !== 'open' ? 'Lecture done!' : 'Lecture done! You already finished this one.', 'fire', 8000)
          : say('Lecture done! Now try the worksheet.', 'fire', 14000, <button type="button" className="row-next" onClick={() => go('/view/' + s.id)}>Open worksheet →</button>))} />}
        {cheer?.id === s.id && <div className="row-buddy" role="status"><div className="px-bubble row-say"><span>{cheer.text}</span>{next && nextButton(next)}</div><Ember size="sm" pip mood="fire" /></div>}
      </li>
    );
  };
  return (
    <main id="main" tabIndex={-1} className="wrap view">
      <div className="toolbar">
        <h1 className="view-t">Worksheets</h1>
        <label className="search"><span className="sr">Search worksheets</span>{Icon.search}<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topics, e.g. YOLO" autoComplete="off" /></label>
        <div className="seg" role="group" aria-label="Show">{([['all', 'All'], ['todo', 'To do'], ['done', 'Done']] as [Filter, string][]).map(([k, t]) => <button type="button" key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{t}</button>)}</div>
      </div>
      {!shown.length && <p className="empty">{words.length ? 'No worksheet matches that search.' : filter === 'done' ? 'Nothing ticked off yet. Mark a worksheet done when you finish it.' : 'All done. Well played!'}</p>}
      {shown.map(({ m, list }) => {
        const isOpen = narrowed || open.includes(m.id), n = m.sheets.filter((s) => me.done[s.id]).length;
        return (
          <section key={m.id} className={'module'}>
            <details open={isOpen}>
              <summary className="module-head" onClick={(e) => { e.preventDefault(); if (!narrowed) setOpen(isOpen ? open.filter((x) => x !== m.id) : [...open, m.id]); }}>
                <Cover art={m.art} hue={m.hue} /><h2>{m.title}</h2>
                <span className="module-count">{m.sheets.length} worksheets{n > 0 && <span className="module-mine"> · {n === m.sheets.length ? 'All done' : n + ' done'}</span>}</span><span className="module-chev" aria-hidden="true" />
              </summary>
              {isOpen && <ul className="ws-list">{list.map((s) => row(s, m))}</ul>}
            </details>
          </section>
        );
      })}
      {!narrowed && <section className="pbook"><div><h2>Practice Book</h2><p>All practice sets in one place.</p></div><button type="button" className="btn btn-solid" onClick={() => go('/view/practice')}>{{ plan: 'See Full practice', join: <>{Icon.lock}Unlock</>, open: 'Open the book' }[sheetAccess(db, 'practice')]}</button></section>}
      {wide && !quiet && next && next !== SHEETS[0] && !playing && !cheer && <Flyer next={`Next: ${next.no} ${next.title}`} onNext={() => jumpTo(next.id)} />}
    </main>
  );
}
