import { FormEvent, useState } from 'react';
import { MENTOR, mentorEmail } from '../config';
import { addMessage } from '../lib/actions';
import { meOf, useDB } from '../lib/store';
import { Ember, Mood } from '../ui/Ember';
import { Icon } from '../ui/icons';

const MAX = 2000, TOPICS = ['Feedback', 'Question', 'Problem', 'Idea'];
const mailto = (subject: string, body: string) => `mailto:${mentorEmail()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export function Contact() {
  const me = meOf(useDB()), [topic, setTopic] = useState(TOPICS[0]), [text, setText] = useState(''), [sent, setSent] = useState(false), [note, setNote] = useState(''), [mood, setMood] = useState<Mood>('idle');
  function send(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 3) { setNote('Please write a little more.'); setMood('wow'); return; }
    if (me) addMessage(topic, text.trim());                                            // a copy on this device; the email is what counts
    setNote(''); setSent(true); setMood('happy');
    location.href = mailto(topic + (me ? ' from ' + me.name : ''), text.trim());
  }
  return (
    <main id="main" tabIndex={-1} className="text">
      <a className="ico-b" href="#/you" aria-label="Back to You">{Icon.back}</a>
      <header className="text-h"><h1>Contact us</h1><Ember size="md" mood={mood} /></header>
      <form className="write" onSubmit={send} noValidate>
        <fieldset className="chips"><legend className="sr">Topic</legend>{TOPICS.map((t) => <label key={t}><input type="radio" name="topic" checked={topic === t} onChange={() => setTopic(t)} /><span>{t}</span></label>)}</fieldset>
        <textarea aria-label="Your message" rows={7} maxLength={MAX} placeholder="What helped, what didn’t, or what you’d like next" value={text} onChange={(e) => { setText(e.target.value); setNote(''); setSent(false); setMood(e.target.value.trim().length > 2 ? 'happy' : 'idle'); }} />
        <p className="err" role="alert">{note}</p>
        <button className="btn btn-solid" type="submit">Email it</button>
        <p className="note" role="status">{sent && `Your email app opens with the message. Press send there, and ${MENTOR} gets it.`}</p>
      </form>
    </main>
  );
}
