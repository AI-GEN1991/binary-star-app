import { FormEvent, useState } from 'react';
import { MENTOR, mentorEmail } from '../config';
import { addMessage } from '../lib/actions';
import { User } from '../lib/store';
import { Ember, Mood } from '../ui/Ember';

const MAX = 2000, TOPICS = ['Feedback', 'Question', 'Problem', 'Idea'];
const mailto = (subject: string, body: string) => `mailto:${mentorEmail()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export function Contact({ me }: { me: User }) {
  const [topic, setTopic] = useState(TOPICS[0]), [text, setText] = useState(''), [sent, setSent] = useState(false), [note, setNote] = useState('');
  const [say, setSay] = useState<{ t: string; m: Mood }>({ t: 'Tell me what helped, what didn’t, or what you’d like next.', m: 'idle' });
  function send(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 3) { setNote('Please write a little more.'); setSay({ ...say, m: 'wow' }); return; }
    if (!addMessage(topic, text.trim())) { setNote('That did not save. Please try again, or use the email link below.'); setSay({ t: 'Oh no, my wings got tangled.', m: 'sad' }); return; }
    setNote(''); setSent(true); setSay({ t: 'Message received. You are awesome!', m: 'fire' });
  }
  return (
    <main id="main" tabIndex={-1} className="wrap contact">
      <a className="back" href="#/you">You</a>
      <section className="contact-card">
        <div className="contact-hero"><Ember size="lg" mood={say.m} /><p className="px-bubble">{say.t}</p></div>
        <h1 className="contact-title">Contact us</h1>
        {sent ? (
          <div className="contact-done"><p className="contact-done-t">Thanks! Your message is on the class dashboard.</p><p className="contact-done-s">Want it in {MENTOR}’s inbox too? Send it by email.</p>
            <div className="contact-done-b"><a className="btn btn-solid" href={mailto(`${topic} from ${me.name}`, text)}>Email it</a><button type="button" className="btn" onClick={() => { setSent(false); setText(''); setSay({ t: 'What else is on your mind?', m: 'idle' }); }}>Write another</button></div></div>
        ) : (
          <form onSubmit={send} noValidate>
            <fieldset className="topics"><legend className="sr">Topic</legend>{TOPICS.map((t) => <label key={t}><input type="radio" name="topic" checked={topic === t} onChange={() => setTopic(t)} /><span>{t}</span></label>)}</fieldset>
            <textarea id="msg" aria-label="Your message" rows={6} maxLength={MAX} placeholder="Write your message here" value={text} onChange={(e) => { setText(e.target.value); setNote(''); if (e.target.value.trim().length > 2 && say.m === 'idle') setSay({ ...say, m: 'happy' }); }} />
            <div className="contact-row"><span className="count">{text.length} / {MAX}</span><button className="gate-btn contact-send" type="submit">Send</button></div>
            <p className="contact-status" role="status">{note}</p>
          </form>
        )}
        <p className="contact-alt"><a href="#/privacy">How your data is used</a> · Prefer email? <a href={mailto('Short Practice Sprints', '')}>Write to {MENTOR} directly</a>.</p>
      </section>
    </main>
  );
}
