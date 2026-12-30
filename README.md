# Binary Star app

React version of the Binary Star site: lectures that each come with a quiz and a one-page worksheet, Reels, a leaderboard and an admin dashboard.
Everything a person does is saved in their own browser. The only thing that can leave it is an anonymous count, and only after the person says yes (see Admin dashboard).

## What is open

- **Nothing is paid.** Videos and Shorts always play. YouTube's rules do not allow a paid step or a "subscribe first" step in front of an embedded video.
- **Before Unlock:** the quiz and the worksheet of the first session someone watches are open. The others show a lock.
- **Unlock** opens everything, for free.
- **Subscribe** is the YouTube channel: the button opens YouTube's own "Subscribe to this channel?". It never opens anything in the app, because YouTube does not allow rewards for subscribing. Once tapped, the button is gone on that device (`yt` in the saved record).
- **Likes and comments from YouTube** are read once an hour by `youtube.py` on the mentor's computer and published as `youtube.json` on the `youtube` branch (replaced each time, no history). The app shows them as YouTube's, next to its own, and hides them after 30 days without an update.
- **Chosen courses.** After typing a name, a learner picks one or more courses (`src/pages/Choose.tsx`). Home, Shorts and Lectures then show only those; with several, a row of buttons switches between them. "All" shows the rest, and nothing is locked. When all are finished, the app asks what comes next.
- **Every video plays on the full screen** (`src/ui/Clip.tsx`), on top of the page it was opened from. The address changes with it, so the phone's Back button closes it. Nothing is drawn over YouTube's player.
- **Lectures and Shorts work the same way** (`src/ui/feed.ts`): swipe or tap the arrow for the next one. A lecture is followed by a card with its quiz and worksheet.
- The rules are in `src/lib/access.ts`. The Instagram link is in `src/config.ts`.
- To sell half of the practice later, set `PAID_PRACTICE` to `true` in `src/config.ts`. That first needs a server with sign-in: everything the app shows is in files that anyone can open.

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

## Admin dashboard

`#/admin` opens for one Google account only. Nothing links to it. Any other account is signed out at once, and the database rules refuse it too, so the page alone is never the lock.

- **Overview**: what to do next, this week's activity, worksheets by day and busy days.
- **Lessons** (anonymous totals from the app): courses, sessions where people stop, video length, videos and questions.
- **Students** (accounts on the website): who is active or quiet, when they practice, how far they get.
- **Messages**: feedback and comments from the website.
- **YouTube**: YouTube's own likes and comments, kept apart from our numbers.

How the anonymous totals work:

- Learners are asked first (`src/ui/Share.tsx`) and can switch it off on the You page. After a yes, the app adds 1 to a total. No name, email, nickname, device number or list of steps is sent (`src/lib/insights.ts`).
- The totals are in Firestore under `insights`. `database/insights.rules` lets anyone add 1 to a total that exists, and lets only the mentor read or set them. Put the mentor's address in place of `mentor@example.com` in the Firebase console, never here.
- Results counted fewer than 10 times stay hidden (`src/admin/report.ts`).
- To start: publish the rules, open `#/admin/lessons`, press "Set up", then set `COUNTING` to `true` in `src/config.ts` and publish the app.
- Try it without the real totals: `npm run totals` (or `npm run totals sample`) next to `npm run dev`, then "Practice sign-in". The tests and the practice server run the real rules file.
- After adding videos or questions, open `#/admin/lessons` and press "Add them".

## What "local" means

- Each device has its own data. The mentor cannot see app profiles, answers or progress; only the anonymous totals.
- Profiles have no password, so nobody can enter the app as the mentor.
- To share one class across devices, connect `src/lib/store.ts` and `src/lib/actions.ts` to a database and add real sign-in. Pages only use those two files to read and change data.

## Where things are

| Folder | What is in it |
|---|---|
| `src/data` | Lectures, questions and worksheets, plus `content.ts`, which reads them |
| `src/lib` | Saving (`store.ts`, `actions.ts`), learning rules (`learn.ts`), leaderboard, addresses, colours |
| `src/pages` | Home, You, Contact, Privacy |
| `src/lectures` | Course list, course map, the full-screen player (`Watch`), Shorts feed (`Reels`), quiz, worksheet |
| `src/admin` | The admin dashboard: sign-in and lock, analysis, charts |
| `database` | Rules for the anonymous totals |
| `src/ui` | Shared parts: player, comments, Ember, dialogs |
| `scripts/worksheets` | The text and pictures of every worksheet |
| `public` | Icons |

## New videos on the channel

Add the video to `scripts/channel-videos.json`, give it a place in `scripts/channel.mjs` and three questions in `scripts/channel-questions.txt`, then run `npm run channel`. Add its worksheet as below.
Before a new session starts, people see one line on the idea, one on why it is worth it, and what to do (`src/data/reads.json`). Every part opens with its full lectures in teaching order, then the topics that only have a Short. A session plays its lecture first; its Short and music-only version are one tap away at the top. All versions share three questions and count as one step, and every step ends with that quiz.

## Worksheets

There is no separate worksheet section. Every session has its own page: one concept, one picture, one example and three questions. It opens next to the quiz and prints on one A4 sheet with room to write.

One line in `scripts/worksheets/*.txt` is one page: `number|concept|picture|example|question => answer|question => answer|question => answer`. The session of each number is in `order.json`. Pictures are written in a few words, such as `bars Tea 96; Coffee 98*`; `scripts/worksheets-draw.mjs` explains each kind. A sum after `~~` is worked out while building, and the build stops if the answer is wrong. Then run `npm run worksheets`.

`npm run import -- ../site` copies lectures and questions again from the original site's folder.
