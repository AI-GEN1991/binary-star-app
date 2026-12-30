import { useEffect } from 'react';
import { MENTOR, PLAN_PAY_URL, PLAN_PRICE, mentorEmail } from '../config';
import { askPlan, setReact } from '../lib/actions';
import { hasPlan, joined } from '../lib/access';
import { burst } from '../lib/fx';
import { meOf, useDB } from '../lib/store';
import { useApp } from './app-context';
import { Ember } from './Ember';
import { Modal } from './Modal';
import { Subscribe } from './Social';
import { pauseVideos } from './YouTube';

/** The free step after the first session. The YouTube button comes first, but it is optional: only "Continue for free" opens the sessions, subscribed or not. */
export function JoinSheet({ onClose, then }: { onClose: () => void; then?: () => void }) {
  const db = useDB(), me = meOf(db), app = useApp(), on = joined(db);
  useEffect(() => { pauseVideos(); }, []);
  return (
    <Modal className="sheet offer" label="Continue" onClose={onClose}><div className="sheet-b">
      <Ember size="lg" mood={on ? 'fire' : 'happy'} />
      <h2>{on ? 'You’re in!' : 'Enjoying the lessons?'}</h2>
      {on ? <>
        <p>Your practice is open. Take it one small step at a time.</p>
        <button type="button" className="btn btn-solid" onClick={() => { onClose(); if (then) setTimeout(then); }}>Continue</button>
      </> : <>
        <p>{db.yt ? 'The quizzes and worksheets are free.' : 'Like the videos? Subscribe on YouTube. The quizzes and worksheets are free either way.'}</p>
        <Subscribe big />
        <button type="button" className={db.yt ? 'btn btn-solid' : 'btn'} onClick={(e) => { if (!me) { app.askProfile(); return; }      // the sheet comes back once there is a name
          burst(e.currentTarget, 'like', 40); setReact('channel', true); }}>{me ? 'Continue for free' : 'Choose a name and continue'}</button>
        <button type="button" className="txt" onClick={onClose}>Not now</button>
      </>}
    </div></Modal>
  );
}
/** Full practice: the second half of every series, only while PAID_PRACTICE is on. The videos themselves are never sold. */
export function PlanSheet({ onClose }: { onClose: () => void }) {
  const db = useDB(), me = meOf(db), app = useApp(), on = hasPlan(db), asked = !!me?.asked;
  useEffect(() => { pauseVideos(); }, []);
  const mail = me && `mailto:${mentorEmail()}?subject=${encodeURIComponent('Full practice for ' + me.name)}&body=${encodeURIComponent(`Hi ${MENTOR},\n\nPlease open Full practice for me.\n\n${me.name}`)}`;
  return (
    <Modal className="sheet offer" label="Full practice" onClose={onClose}><div className="sheet-b">
      <Ember size="lg" mood={on ? 'fire' : 'happy'} />
      <h2>{on ? 'Full practice is open' : 'Full practice'}</h2>
      {on ? <p>Every quiz and worksheet is yours.</p> : <>
        <ul className="offer-l"><li>Quizzes for every lecture</li><li>A one-page worksheet for every lecture</li></ul>
        <p>Every video is free, always. So is half of the practice.</p>
        {PLAN_PRICE && <p className="offer-p">{PLAN_PRICE}</p>}
      </>}
      {on ? <button type="button" className="btn btn-solid" onClick={onClose}>Continue</button>
        : !me ? <button type="button" className="btn btn-solid" onClick={app.askProfile}>Choose a name first</button>
        : asked ? <><p role="status"><strong>One more step.</strong> Your request is saved on this device. Email it, so {MENTOR} sees it.</p><a className="btn btn-solid" href={mail!}>Email {MENTOR}</a></>
        : <>{PLAN_PAY_URL && <a className="btn btn-solid" href={PLAN_PAY_URL} target="_blank" rel="noopener">Pay{PLAN_PRICE && ' ' + PLAN_PRICE}</a>}
            <button type="button" className={'btn' + (PLAN_PAY_URL ? '' : ' btn-solid')} onClick={() => askPlan()}>{PLAN_PAY_URL ? 'I have paid' : 'Ask for access'}</button></>}
      {!on && <button type="button" className="txt" onClick={onClose}>Keep going with the free half</button>}
    </div></Modal>
  );
}
