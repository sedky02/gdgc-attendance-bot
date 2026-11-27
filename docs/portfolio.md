# Portfolio pack

Everything here is built from features that were run during the portfolio pass on 11 Nov 2026. Numbers come from those runs: 215 tests (130 API, 63 bot, 21 dashboard, 1 end-to-end).

All screenshots and the video can be captured from the Discord-free demo:

```bash
docker compose -f infra/docker-compose.yml up -d --wait
pnpm demo:setup && pnpm --filter api seed
pnpm demo                      # terminal 1
pnpm --filter api demo:live    # terminal 2, when a shot needs a live meeting
```

Use a 1600 px wide browser window at 100% zoom, light theme, bookmarks bar hidden.

## 1. Screenshot list

Three are already in `docs/screenshots/` (marked "have"). Retake them if the UI changes.

| # | Screen | State it must be in | File |
|---|---|---|---|
| 1 | Live meeting page | Simulator running for at least 30 seconds, so Karim has joined and Lina shows a grey dot. Header reads "5 in the channel now · 6 attended · 2 not yet seen". Mouse out of frame | `live-meeting.png` (have) |
| 2 | Overview | A meeting live, so "Active now" is 1 and the "Live now" card has a row. Four meetings under "Recent meetings" | `overview.png` (have) |
| 3 | Completed meeting | The 06 Jul meeting: stat cards 3/4, 0, 1h35; a summary with an editor name; Ahmed under Absentees | `meeting-report.png` (have) |
| 4 | Login page | Demo mode on, both buttons visible | `login.png` |
| 5 | Manual correction | On the 06 Jul meeting, click "Add attendance" next to ahmed so the form is open, times filled in, not yet saved | `manual-correction.png` |
| 6 | After the correction | Same page after saving: Ahmed in the table with the amber "edited by demo-lead" badge, Present now 4/4 | `manual-correction-saved.png` |
| 7 | API docs | `http://localhost:3001/docs` with the "attendance" group expanded | `api-docs.png` |
| 8 | Terminal: test suite | Output of `pnpm test`, cropped to the four "Tests … passed" lines and the turbo summary | `tests.png` |
| 9 | Terminal: outage test | Output of `pnpm --filter @meeting-system/e2e test`, showing the full test name and "1 passed" | `e2e-test.png` |
| 10 | Terminal: simulator | The simulator after its story finishes, showing the timestamped join and leave lines | `simulator.png` |
| 11 | Discord: roster and report | From your real server: the live roster message during a meeting, and the report embed after `/end-meeting`. Blur member names if they are real people | `discord-roster.png`, `discord-report.png` |

Shot 11 is the only one that needs Discord. It is worth having: it is the half of the product the demo cannot show.

For the Upwork cover image use shot 1.

## 2. Demo video script (about 80 seconds)

Record at 1080p. Left two-thirds of the screen: browser. Right third: terminal. No music needed; a voiceover or captions with the lines below.

| Time | On screen | Say or caption |
|---|---|---|
| 0:00–0:08 | README top with the banner, then the live screenshot | "Clubs take attendance by hand. This takes it from the Discord voice channel they are already in." |
| 0:08–0:16 | Login page. Click **Continue with demo data**. Overview loads | "This is the dashboard, running locally on seeded data. No Discord account needed to try it." |
| 0:16–0:24 | Terminal: run `pnpm --filter api demo:live`. The "Started…" and "Replayed…" lines appear | "A simulator plays the bot. It sends the same events the real bot sends, through the same API." |
| 0:24–0:30 | Overview: the "Live now" card shows the meeting. Click it | "The meeting is live." |
| **0:30–0:52** | **Live meeting page beside the terminal. Hold still. In the terminal "Karim joined", "Lina left", "Ali left", "Ali joined" appear ten seconds apart; in the table Karim's row appears, Lina's dot goes grey, Ali's session count goes from 1 to 2, the header count changes** | **"Nobody is touching the page. Each join and leave becomes a timed session. Lateness, time present and who is in the channel right now update on their own."** |
| 0:52–1:00 | Terminal: press Ctrl-C. "Ended the meeting: … attended, … absent". Refresh the page: status COMPLETED, stat cards appear | "Ending the meeting freezes the report." |
| 1:00–1:10 | Click "Add attendance" next to an absentee, enter times, save. The "edited by demo-lead" badge appears | "A lead can correct the record. Every edit is attributed, and only members with the Manage Events permission can make one." |
| 1:10–1:20 | Terminal: `pnpm --filter @meeting-system/e2e test`, then the passing line | "The hard part is lost events. This test stops the bot while people come and go, restarts it, and checks the record matches the channel after one sync. 215 tests in total." |

If you have Discord footage, replace 0:08–0:16 with five seconds of `/start-meeting` and the roster message appearing, and keep the rest.

## 3. Upwork portfolio item

**Title** (66 characters)

> Discord Attendance Bot with NestJS API and Live Next.js Dashboard

**Role**

> Sole developer: design, backend, bot, dashboard, tests and deployment

**Description**

> A university developer club was taking meeting attendance by hand and losing the first minutes of every session to it, with records in a spreadsheet nobody trusted. Everyone was already in a Discord voice channel, so the data existed; it just was not being captured.
>
> I built a Discord bot, a NestJS REST API on MongoDB, and a Next.js dashboard, in one TypeScript monorepo with shared Zod contracts. A lead starts a meeting with a slash command; the system records each member's joins and leaves as timed sessions, works out lateness and absentees against the roles expected to attend, and posts a report at the end. Discord events get lost when a bot restarts, so every live meeting is also re-synced against the real channel roster every 60 seconds and on startup, through one idempotent, atomic write path. The dashboard shows meetings live and lets authorised leads correct a record, with every edit attributed.
>
> The repository has 215 automated tests, including one that runs the real API and the bot's reconciler against a fake Discord gateway, stops the bot while members come and go, and checks the record matches the channel after a single sync on restart. Anyone can run the dashboard locally on demo data in a few commands, without a Discord account. It is deployed as Docker services with healthchecks. Honest limits: it runs as a single bot instance, sync-reconstructed times are accurate to the sync interval, and scheduling and exports are not built.

**Skills** (8)

> TypeScript · Node.js · NestJS · Discord Bot Development · MongoDB · Next.js · Docker · Automated Testing

## 4. Short version (portfolio site and CV)

> Built a Discord bot, NestJS API and Next.js dashboard that take meeting attendance automatically from voice-channel presence, with a reconciliation loop that repairs the record after dropped events or a bot restart. Covered by 215 automated tests, including an end-to-end bot-outage scenario, and runnable locally on demo data without a Discord account.

## 5. GitHub

**Description** (the current one is fine but generic)

> Discord bot, NestJS API and Next.js dashboard that take meeting attendance from voice channels, with self-correcting records. Demo runs without Discord.

**Website**: keep `https://gdgc-attendance-bot.vercel.app` only if a visitor who is not in your server sees something useful there. Otherwise clear it; a login wall is a dead end for a reviewer.

**Topics**

> discord-bot, discordjs, nestjs, nextjs, mongodb, typescript, attendance, monorepo, turborepo, zod, docker, vitest

To apply:

```bash
gh repo edit --description "Discord bot, NestJS API and Next.js dashboard that take meeting attendance from voice channels, with self-correcting records. Demo runs without Discord." \
  --add-topic discord-bot,discordjs,nestjs,nextjs,mongodb,typescript,attendance,monorepo,turborepo,zod,docker,vitest
```
