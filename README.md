# Binary Star app

React version of the Binary Star site: lectures that each come with a quiz and a one-page worksheet, Shorts, a leaderboard and an admin dashboard.
Everything a person does is saved in their own browser. The only thing that can leave it is an anonymous count, and only after the person says yes (see Admin dashboard).

## What is open

- **Nothing is paid.** Videos and Shorts always play. YouTube's rules do not allow a paid step or a "subscribe first" step in front of an embedded video.
- **Before Unlock:** the quiz and the worksheet of the first session someone watches are open. The others show a lock.
- **Unlock** opens everything, for free and at once. It asks for a name if there is none yet, then goes straight on to the quiz or worksheet that was tapped.
- **Subscribe** is the YouTube channel: the red button opens YouTube's own "Subscribe to this channel?". It shows beside a video and on You, not on Home, and never opens anything in the app, because YouTube does not allow rewards for subscribing. Once tapped, the button is gone on that device (`yt` in the saved record).
- **Likes and comments from YouTube** are read once an hour by `youtube.py` on the mentor's computer and published as `youtube.json` on the `youtube` branch (replaced each time, no history). The app shows them as YouTube's, next to its own, and hides them after 30 days without an update.
- **Four places.** Home is the chosen course: its next session on a lit screen, one Play button, then the path. Shorts are one-minute videos, those of the chosen courses first. The library holds every course, with one search that also finds single sessions. You has the week, the leaderboard and the settings. On wide screens the places and the chosen courses are in a side bar.
- **Chosen courses.** A learner picks one or more courses first (`src/pages/Choose.tsx`); the name of the course at the top of Home switches between them. Nothing else is locked: any course in the library opens the same way. When all are finished, the app asks what comes next.
- **Three arcs** around a session are its video (played to the end), quiz and worksheet. Each lights up when it is done.
- **A name is optional.** The app asks only when something needs one (a like, a comment, Mark as done, Unlock), on top of the screen, and then does what was asked. It never asks for an email. "Delete my data" on You also works without a name.
- **Every video plays on the full screen** (`src/player`), on top of the page it was opened from. The address changes with it, so the phone's Back button closes it. Back also closes any dialog on top of it, one at a time (`layer` in `src/lib/router.ts`). One session is one page: swipe, the up and down keys or the button lead to the next. Our own controls (10 seconds back or on, speed, full screen) are under YouTube's player; nothing is ever drawn over it, and it is never smaller than the 200 x 200 YouTube asks for. A quiz or worksheet on top pauses the video; under a sheet, which leaves part of the page in sight, the video is taken away and comes back where it was (`src/player/Video.tsx`, `useCover` in `src/ui/Modal.tsx`).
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
    npm run deploy     # tests, builds and replaces the gh-pages branch (the files of the version before stay one round, for tabs still open on it)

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
| `src/App.tsx` | The addresses, what lies on top of what, and scroll places |
| `src/data` | Lectures, questions, short names, the words of the worksheets (`sheets.json`) and their pictures (`drawings/`, one file per course, fetched when needed), plus `content.ts`, which reads them |
| `src/lib` | Everything without a screen: saving (`store.ts`, `actions.ts`), learning rules (`learn.ts`), what is open (`access.ts`), paths, quizzes, search, leaderboard, addresses, colours |
| `src/pages` | One file per page: a course (also Home), Choose, Library, Shorts, You and the text pages |
| `src/player` | The full screen: YouTube's player, our controls, the swipe feed, comments |
| `src/practice` | Quiz, questions, worksheet, Unlock |
| `src/ui` | Shared parts: side bar and tabs, drawings (`Diagram` for sessions, `Glyph` for courses), rings, sheets, Ember, icons |
| `src/styles` | `base.css` has every colour, size and curve; the other files follow the folders above |
| `src/admin` | The admin dashboard: sign-in and lock, analysis, charts |
| `database` | Rules for the anonymous totals |
| `scripts/worksheets` | The text and pictures of every worksheet |
| `public` | Icons |

A new course needs a drawing in `src/ui/Glyph.tsx`; until then it shows a plain path. The colour of a subject is one line in `src/styles/base.css`.

## New videos on the channel

Add the video to `scripts/channel-videos.json`, give it a place in `scripts/channel.mjs` and three questions in `scripts/channel-questions.txt`, then run `npm run channel`. Add its worksheet as below.
Each session has one line on the idea and one on why it is worth it (`src/data/reads.json`). Every part opens with its full lectures in teaching order, then the topics that only have a Short. A session plays its lecture first; its Short and music-only version are one tap away at the top. All versions share three questions and count as one step.

## Worksheets

There is no separate worksheet section. Every session has its own page: one concept, one picture, one example and three questions. It opens next to the quiz and prints on one A4 sheet with room to write.

One line in `scripts/worksheets/*.txt` is one page: `number|concept|picture|example|question => answer|question => answer|question => answer`. The session of each number is in `order.json`. Pictures are written in a few words, such as `bars Tea 96; Coffee 98*`; `scripts/worksheets-draw.mjs` explains each kind. The concept is also the session's name everywhere in the app (`src/data/names.json`), and `scripts/worksheets-frame.mjs` works out how tightly each drawing can be framed. `scripts/worksheets-small.mjs` draws simple versions for small pictures, and `scripts/worksheets-words.mjs` writes what a picture shows, for people who use a screen reader. A sum after `~~` is worked out while building, and the build stops if the answer is wrong. Then run `npm run worksheets`.

`npm run import -- ../site` copies lectures and questions again from the original site's folder.
