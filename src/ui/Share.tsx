import { COUNTING } from '../config';
import { setShare } from '../lib/actions';
import { User } from '../lib/store';

const asks = (me: User) => COUNTING && me.role === 'student';
/** The one question before anything is counted. Yes and No weigh the same, and everything works after either. */
export function ShareCard({ me }: { me: User }) {
  if (!asks(me) || me.learn.share !== undefined) return null;
  return (
    <section className="ask" aria-labelledby="ask-t">
      <h2 id="ask-t">Help improve the lessons?</h2>
      <p>We’d count which lessons and questions are used. No name, no email. If you’re under 18, ask a parent first. <a href="#/privacy">What is counted</a></p>
      <div><button type="button" className="btn" onClick={() => setShare(true)}>Yes</button><button type="button" className="btn" onClick={() => setShare(false)}>No</button></div>
    </section>
  );
}
/** The same choice on the You page, to change at any time. */
export const ShareSwitch = ({ me }: { me: User }) => (asks(me) ? <button type="button" aria-pressed={!!me.learn.share} onClick={() => setShare(!me.learn.share)}>Help improve lessons<small>{me.learn.share ? 'On' : 'Off'}</small></button> : null);
