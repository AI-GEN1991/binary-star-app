import { useState } from 'react';
import { MENTOR, PLAN_PAY_URL, PLAN_PRICE, mentorEmail } from '../config';
import { askPlan, setReact } from '../lib/actions';
import { hasPlan } from '../lib/access';
import { meOf, useDB } from '../lib/store';
import { useApp } from '../ui/app-context';
import { Ember } from '../ui/Ember';
import { Sheet } from '../ui/Modal';
import { Subscribe } from '../ui/Social';

/** The free step after the first session. The red YouTube button comes first, as the owner wants it, but it is optional and opens nothing here. In this window it only shows beside a video, never on Home. */
export function JoinSheet({ watching, onClose, then }: { watching: boolean; onClose: () => void; then?: () => void }) {
  const db = useDB(), me = meOf(db), app = useApp(), [err, setErr] = useState(false), sub = watching && !db.yt;
  const unlock = () => { if (!setReact('channel', true)) { setErr(true); return; } onClose(); if (then) setTimeout(then); };
  return (
    <Sheet className="offer" label="Unlock all practice" onClose={onClose}>
      <Ember size="lg" mood="happy" />
      <h2 tabIndex={-1} data-focus="">Unlock all practice</h2>
      <p>{sub ? 'Every quiz and worksheet. Free, subscribed or not.' : 'Every quiz and worksheet. Free.'}</p>
      {sub && <Subscribe big />}
      <button type="button" className="btn btn-solid" onClick={() => (me ? unlock() : app.askProfile(unlock))}>Unlock for free</button>
      <p className="err" role="alert">{err && 'That did not save. Try again.'}</p>
    </Sheet>
  );
}
/** Full practice: the second half of every series, only while PAID_PRACTICE is on. The videos themselves are never sold. */
export function PlanSheet({ onClose }: { onClose: () => void }) {
  const db = useDB(), me = meOf(db), app = useApp(), on = hasPlan(db), asked = !!me?.asked;
  const mail = me && `mailto:${mentorEmail()}?subject=${encodeURIComponent('Full practice for ' + me.name)}&body=${encodeURIComponent(`Hi ${MENTOR},\n\nPlease open Full practice for me.\n\n${me.name}`)}`;
  return (
    <Sheet className="offer" label="Full practice" onClose={onClose}>
      <Ember size="lg" mood={on ? 'fire' : 'happy'} />
      <h2>{on ? 'Full practice is open' : 'Full practice'}</h2>
      {on ? <p>Every quiz and worksheet is yours.</p> : <>
        <ul><li>Quizzes for every lecture</li><li>A one-page worksheet for every lecture</li></ul>
        <p>Every video is free, always. So is half of the practice.</p>
        {PLAN_PRICE && <p>{PLAN_PRICE}</p>}
      </>}
      {on ? <button type="button" className="btn btn-solid" onClick={onClose}>Continue</button>
        : !me ? <button type="button" className="btn btn-solid" onClick={() => app.askProfile()}>Choose a name first</button>
        : asked ? <><p role="status"><strong>One more step.</strong> Your request is saved on this device. Email it, so {MENTOR} sees it.</p><a className="btn btn-solid" href={mail!}>Email {MENTOR}</a></>
        : <>{PLAN_PAY_URL && <a className="btn btn-solid" href={PLAN_PAY_URL} target="_blank" rel="noopener">Pay{PLAN_PRICE && ' ' + PLAN_PRICE}</a>}
            <button type="button" className={'btn' + (PLAN_PAY_URL ? '' : ' btn-solid')} onClick={() => askPlan()}>{PLAN_PAY_URL ? 'I have paid' : 'Ask for access'}</button></>}
      {!on && <button type="button" className="txt" onClick={onClose}>Keep going with the free half</button>}
    </Sheet>
  );
}
