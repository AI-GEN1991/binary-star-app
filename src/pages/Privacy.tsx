export function Privacy() {
  return (
    <main id="main" tabIndex={-1} className="wrap contact">
      <a className="back" href="#/you">You</a>
      <article className="contact-card privacy">
        <h1 className="contact-title">Privacy</h1>
        <p>In this version everything stays in this browser, on this device. Nothing you do here is sent to a server.</p>
        <h2>What is stored</h2>
        <ul>
          <li>The <strong>name</strong> you type, and your <strong>email</strong> if you add one.</li>
          <li>The worksheets you <strong>mark as done</strong>, and when.</li>
          <li>Your <strong>lectures, likes, quiz scores and first answers</strong>, and the questions to practise again.</li>
          <li>Whether you <strong>subscribed</strong> here.</li>
          <li>Your <strong>comments, messages, nickname and colour</strong>.</li>
        </ul>
        <h2>Who can see it</h2>
        <p>Anyone who uses this browser: profiles have no password. The mentor’s dashboard shows names, progress, quiz answers and messages. The leaderboard shows nicknames and scores only.</p>
        <h2>Videos</h2>
        <p>Lectures play through YouTube’s privacy-enhanced player (youtube-nocookie.com). When you play one, YouTube’s own privacy policy applies.</p>
        <h2>Removing your data</h2>
        <p>Open You and choose “Delete my data”. Clearing this browser’s site data removes everything.</p>
        <h2>Fonts and code by others</h2>
        <p>The app uses open fonts and code. <a href="licences.txt">Read their licences</a>.</p>
      </article>
    </main>
  );
}
