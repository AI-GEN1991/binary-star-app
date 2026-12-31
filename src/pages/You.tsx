import { PAID_PRACTICE, YOUTUBE_URL } from '../config';
import { alone, deleteMe, hasSteps, leave } from '../lib/actions';
import { chosen } from '../lib/learn';
import { go } from '../lib/router';
import { learnOf, meOf, useDB, User } from '../lib/store';
import { HUES, setHue, useHue } from '../lib/theme';
import { monday } from '../lib/util';
import { useApp } from '../ui/app-context';
import { Ember } from '../ui/Ember';
import { Hues } from '../ui/Hues';
import { Icon } from '../ui/icons';
import { ShareSwitch } from '../ui/Share';
import { Subscribe } from '../ui/Social';
import { Board } from './Board';

/** One light for each day of this week with a finished worksheet. A quiet day is just a quiet day. */
function Week({ me }: { me: User }) {
  const hits = new Set(Object.values(me.done).map((t) => new Date(t).toDateString())), today = new Date().toDateString(), start = monday();
  const days = [...'MTWTFSS'].map((name, i) => { const d = new Date(start); d.setDate(d.getDate() + i); const k = d.toDateString(); return { name, hit: hits.has(k), now: k === today, full: d.toLocaleDateString('en', { weekday: 'long' }) }; });
  return (
    <section className="week" aria-labelledby="week"><h2 id="week">This week</h2>
      <ol className="card">{days.map((d) => <li key={d.full} className={(d.hit ? 'hit' : '') + (d.now ? ' now' : '')}><i>{d.hit && Icon.check}</i><span aria-hidden="true">{d.name}</span><span className="sr">{d.full}{d.now ? ', today' : ''}{d.hit ? ': learned' : ''}</span></li>)}</ol>
      <p className="note">{days.some((d) => d.now && d.hit) ? 'You learned something today.' : 'A finished worksheet lights up a day.'}</p>
    </section>
  );
}

export function You() {
  const db = useDB(), app = useApp(), me = meOf(db), l = learnOf(db), hue = useHue();
  const remove = () => { if (confirm((me ? 'Delete your profile and everything saved with it' : 'Delete everything saved') + ' on this device? This cannot be undone.')) { if (alone(db)) setHue('coral'); deleteMe(); go('/'); } };
  return (
    <main id="main" tabIndex={-1} className="you">
      <header className="you-h">
        <span className="face">{me ? (me.name.trim()[0] || '?').toUpperCase() : Icon.brand}</span>
        <div><h1>{me ? me.name : 'You'}</h1>{me?.email && <p>{me.email}</p>}</div>
      </header>
      <div className="you-a">
        {me ? <><Week me={me} /><Board me={me} /></> : (
          <section className="card hello"><Ember size="lg" mood="happy" /><h2>Keep your progress</h2><p>Add a name to save worksheets, likes and your place on the leaderboard. It stays on this device.</p><button type="button" className="btn btn-solid" onClick={() => app.askProfile()}>Add my name</button></section>
        )}
      </div>
      <section className="you-b" aria-labelledby="settings"><h2 id="settings">Settings</h2>
        <div className="card rows">
          <a href="#/choose">{Icon.library}<span>My courses</span>{!chosen(l).length && <small>Choose</small>}{Icon.next}</a>
          <div className="hue-row"><span>{Icon.colour}Colour</span><Hues /></div>
          {me && <ShareSwitch me={me} />}
          {PAID_PRACTICE && me && <button type="button" onClick={app.askPlan}>{Icon.lock}<span>Full practice</span><small>{me.plan ? 'Open' : me.asked ? 'Asked' : 'See what’s inside'}</small>{Icon.next}</button>}
          <a href="#/contact">{Icon.talk}<span>Contact us</span>{Icon.next}</a>
          <a href="#/privacy">{Icon.lock}<span>Privacy</span>{Icon.next}</a>
          {me && <button type="button" onClick={() => { leave(); go('/'); }}>{Icon.you}<span>Switch person</span>{Icon.next}</button>}
        </div>
        {YOUTUBE_URL && <Subscribe big />}
        {(me || hasSteps(db) || hue !== HUES[0]) && <button type="button" className="txt quiet" onClick={remove}>Delete my data</button>}
      </section>
    </main>
  );
}
