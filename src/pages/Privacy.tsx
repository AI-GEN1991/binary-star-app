import { COUNTING, MENTOR } from '../config';
import { Icon } from '../ui/icons';

export function Privacy() {
  return (
    <main id="main" tabIndex={-1} className="text">
      <a className="ico-b" href="#/you" aria-label="Back to You">{Icon.back}</a>
      <article>
        <h1>Privacy</h1>
        {COUNTING ? <p>What you do here stays in this browser, on this device. Only if you say yes, anonymous counts are shared too.</p>
          : <p>In this version everything stays in this browser, on this device. Nothing you do here is sent to a server.</p>}
        <h2>What is stored</h2>
        <ul>
          <li>The <strong>name</strong> you type, if you add one. Older versions also asked for an <strong>email</strong>; if you gave it, it is still here, on this device only.</li>
          <li>The worksheets you <strong>mark as done</strong>, and when.</li>
          <li>Your <strong>chosen courses, lectures, likes, quiz scores and first answers</strong>, and the questions to practice again.</li>
          <li>Whether you <strong>unlocked</strong> the quizzes.</li>
          <li>That you <strong>tapped Subscribe</strong>, so the button goes away. It opens YouTube, and we don’t see what you do there.</li>
          <li>Your <strong>comments, messages, nickname and colour</strong>.</li>
        </ul>
        <h2>Who can see it</h2>
        <p>Anyone who uses this browser: profiles have no password. {MENTOR} cannot see what is stored here. The leaderboard shows nicknames and scores only.</p>
        {COUNTING && <>
          <h2>Anonymous counts, only if you say yes</h2>
          <p>They show {MENTOR}, who runs this app, which lessons need work. The app adds 1 to a total when you:</p>
          <ul>
            <li><strong>start or finish</strong> a video</li>
            <li><strong>answer</strong> a question for the first time, and whether you missed it</li>
          </ul>
          <p>It also adds 1 to that day of the week. No name, email, nickname or device number is sent, and nothing links your counts to each other or to you.</p>
          <p>The totals are kept in Google’s Firebase database. Like any website, Google receives your internet address when a count is sent. We do not save it with the totals.</p>
          <p>Only the mentor can read the totals. A result shows after at least 10 counts. They are kept until the mentor starts a fresh count.</p>
          <p>Said yes and changed your mind? Open You and switch off “Help improve lessons”. Counting stops at once. Earlier counts cannot be taken out, because nothing shows which ones were yours.</p>
          <p>If you are under 18, ask a parent before you say yes. The app works the same if you say no.</p>
        </>}
        <h2>Videos</h2>
        <p>Lectures play through YouTube’s privacy-enhanced player (youtube-nocookie.com). When you play one, YouTube’s own privacy policy applies.</p>
        <p>The likes and comments marked “on YouTube” are the public ones from YouTube, read with YouTube API Services. By using them you agree to the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms of Service</a>; see also the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a>. They come to you through GitHub, which receives your internet address. Your likes and comments in this app stay in this browser, unless you post them on YouTube yourself.</p>
        <h2>Removing your data</h2>
        <p>Open You and choose “Delete my data”. If nobody else has a name on this device, nothing stays. Clearing this browser’s site data removes everything for everyone here. Questions? Write to us on the <a href="#/contact">Contact page</a>.</p>
        <h2>Fonts and code by others</h2>
        <p>The app uses open fonts and code. <a href="licences.txt">Read their licences</a>.</p>
      </article>
    </main>
  );
}
