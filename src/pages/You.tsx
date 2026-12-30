import { PAID_PRACTICE } from '../config';
import { deleteMe, leave } from '../lib/actions';
import { chosen } from '../lib/learn';
import { go } from '../lib/router';
import { User } from '../lib/store';
import { useHue } from '../lib/theme';
import { useApp } from '../ui/app-context';
import { Face } from '../ui/Face';
import { Icon } from '../ui/icons';
import { ShareSwitch } from '../ui/Share';
import { Subscribe } from '../ui/Social';
import { Board } from './Board';
import { Week } from './Week';

export function You({ me }: { me: User }) {
  const app = useApp(), hue = useHue(), mentor = me.role === 'mentor';
  return (
    <main id="main" tabIndex={-1} className="wrap view you">
      <div className="you-h"><span className="you-face"><Face name={me.name} /></span><div><h1 className="view-t">{me.name}</h1>{(me.email || mentor) && <p>{me.email || 'Mentor'}</p>}</div></div>
      {!mentor && <Week me={me} />}
      <Board me={me} />
      <div className="you-sub"><Subscribe big /></div>
      <div className="links">
        {!mentor && <button type="button" onClick={() => go('/choose')}>{Icon.lectures}My courses<small>{chosen(me.learn).map((c) => c.title).join(', ') || 'Choose'}</small></button>}
        <button type="button" onClick={app.pickColour}>{Icon.colour}Colour<small>{hue[1]}</small></button>
        {PAID_PRACTICE && !mentor && <button type="button" onClick={app.askPlan}>Full practice<small>{me.plan ? 'Open' : me.asked ? 'Asked' : 'See what’s inside'}</small></button>}
        <ShareSwitch me={me} />
        <a href="#/contact">Contact us</a>
        <a href="#/privacy">Privacy</a>
        <button type="button" onClick={() => { leave(); go('/'); }}>Switch person</button>
        {!mentor && <button type="button" onClick={() => { if (confirm('Delete your profile and everything saved with it on this device? This cannot be undone.')) { deleteMe(); go('/'); } }}>Delete my data</button>}
      </div>
    </main>
  );
}
