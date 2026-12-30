# Binary Star app

React version of the Binary Star site: worksheets, lectures with quizzes, Reels, leaderboard and the class dashboard.
Everything a person does is saved in their own browser. There is no server, no sign-in service and no Google Sheet.

## What is open

- **Nothing is paid.** Videos and Shorts always play. YouTube's rules do not allow a paid step or a "subscribe first" step in front of an embedded video.
- **Before Subscribe:** the quiz of the first session someone watches, and the first worksheet, are open. Every other quiz, worksheet and PDF shows a lock.
- **Subscribe** opens everything. It is a free membership of this app, not of the YouTube channel.
- The rules are in `src/lib/access.ts`. The Instagram link is in `src/config.ts`.
- To sell half of the practice later, set `PAID_PRACTICE` to `true` in `src/config.ts`. That first needs a server with sign-in: files in `public` can be opened by anyone who knows their address.

## Run it

    npm install
    npm run dev        # http://localhost:5173
    npm test
    npm run build      # static files in dist/

## Publish it

Live at https://ai-gen1991.github.io/binary-star-app/

Commit your changes, then:

    git push
    npm run deploy     # tests, builds and replaces the gh-pages branch

GitHub Pages serves the `gh-pages` branch.

All paths are relative and pages use `#` addresses, so it works at any address, such as `https://name.github.io/repo/`.

## What "local" means

- Each device has its own data. The mentor's dashboard shows students who used the same browser, not a whole class across devices.
- Profiles have no password, so the published app has no "I am the mentor" button. It appears only with `npm run dev` (`MENTOR_ENTRY` in `src/config.ts`).
- To share one class across devices, connect `src/lib/store.ts` and `src/lib/actions.ts` to a database and add real sign-in. Pages only use those two files to read and change data.

## Where things are

| Folder | What is in it |
|---|---|
| `src/data` | Worksheets, lectures and questions, plus `content.ts`, which reads them |
| `src/lib` | Saving (`store.ts`, `actions.ts`), learning rules (`learn.ts`), leaderboard, addresses, colours |
| `src/pages` | Home, Worksheets, You, Contact, Privacy |
| `src/lectures` | Course list, course map, quiz, Reels |
| `src/dash` | Class dashboard and the sample class |
| `src/ui` | Shared parts: player, comments, Ember, dialogs |
| `public` | Worksheet pages and PDFs |

## New videos on the channel

Add the video to `scripts/channel-videos.json`, give it a place in `scripts/channel.mjs` and three questions in `scripts/channel-questions.txt`, then run `npm run channel`.
Before a new session starts, people see one line on the idea, one on why it is worth it, and what to do (`src/data/reads.json`). Every part opens with its Shorts, then the lectures in teaching order. A lecture that has a Short plays the Short first, then moves on to the lecture. A music-only version may follow. All versions share three questions and count as one step, and every step ends with that quiz.

`npm run import -- ../site` copies worksheets, lectures and questions again from the original site's folder.
