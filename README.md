# Sabay: follow one tick through a working app

[![Tests](https://github.com/zenthiccc/sabay-cutaway/actions/workflows/tests.yml/badge.svg)](https://github.com/zenthiccc/sabay-cutaway/actions/workflows/tests.yml)

**An interactive page that follows one database write through a real React and Postgres app, from a tick on one phone to
the same tick on another. All of it runs in the browser, Postgres included.**

**[Open the live page](https://sabay-cutaway.vercel.app)**

[![Scrolling ticks a to-do on Mika's phone, the phone comes apart into nine layers, and a light carries the save down through them until it shows on Theo's phone](docs/clip.webp)](https://sabay-cutaway.vercel.app)

Sabay is the public showcase of a private project of mine: a shared planner that two people use every day, with to-dos,
reminders, a calendar, a weekly schedule and countdowns. That repository stays private, so this page takes the app apart
instead, running its code under another name, with another look and made-up data. The tick is a small light, and it
leads from each moment to the next.

**Built with** React 19, TypeScript, Postgres (PGlite), TanStack Query, Zustand, Tailwind CSS and Vite.
**Tested with** 111 unit tests in Vitest and 48 browser runs in Playwright, across Chromium, WebKit and an iPhone-sized screen.

## Decisions worth a look

- **The access rules are real, not imitated.** Postgres runs in the page with the app's own migrations, and every request
  runs as the signed-in person. A stranger gets no rows and a refused write because the database says so.
  See `request` in [`server.ts`](src/backend/server.ts), the [rules](app/supabase/migrations/0001_init.sql) and
  [their tests](tests/backend.test.ts).
- **A tick shows before it is saved, and is taken back if the save fails.** One hook does this for every table: it keeps
  the old rows, changes the screen, and puts them back with a message on an error. See `useRowMutations` in
  [`db.ts`](app/src/lib/db.ts). You can make a save fail yourself in "Break it".
- **Scrolling holds a real save open.** The backend waits at each stage until the reader gets there, so what is on screen
  is that save and not an animation of one. Going back up, or jumping past, has to leave the data right.
  See [`trip.ts`](src/page/trip.ts) and [`trace.ts`](src/backend/trace.ts).
- **The animation stays out of React.** One loop reads the scroll position and sections write their own styles, so
  React renders at moments such as a new step, not on every frame. Where each layer stands is worked out by plain
  functions, tested without a browser.
  See [`scroll.ts`](src/page/scroll.ts) and [`timeline.ts`](src/page/timeline.ts).
- **The diagrams are drawn from the code.** A script parses the source into a map of 159 parts and 337 connections before
  every build, and tests fail if an explanation points at something that is gone.
  See [`atlas.mjs`](scripts/atlas.mjs) and [`content.test.ts`](tests/content.test.ts).

## The chapters

| Chapter | What happens |
|---|---|
| The tick | Scrolling presses a real checkbox, then holds the real save at each of nine stages until you reach it |
| Break it | Both phones are yours. Make a save fail or cut the signal, and see how the app copes. Requests are slowed by about a second here so you can follow them |
| The system | The seven services behind it, with live traffic between them |
| The code | The optimistic write and its rollback, one idea at a time |
| The morning | Scroll from 5 AM to 9 AM and the daily message arrives at eight |
| Every part | All 159 parts and the 337 connections between them, each with its source |

A switch at the top changes every explanation between plain words and technical ones. Scroll back to the top and the
data is put back, ready to be followed again.

*Sabay* is Tagalog for "together" or "at the same time".

## What is real

Nothing here is a video or a mock-up, but it does run without a server, so some things are stand-ins.

| Real | Stand-in |
|---|---|
| The planner's own React and TypeScript code, in `app/` | Supabase's hosted API, replaced by `src/backend/` |
| Postgres, running in the browser through PGlite | Realtime: Postgres `NOTIFY` passed between the two phones |
| Seven of the app's eight migrations, with its row-level security rules | Sign-in: each phone is already signed in |
| The morning message, written by the server's own code | Push delivery: the message is shown, not sent. The eighth migration only sets its hourly timer |

Only one file of the app is swapped: `app/src/lib/supabase.ts`. The app behind this is private and used daily by two
people. Its name, colours, typeface, icon and data are changed here, and Mika, Theo and their week are made up.

## How it works

- `scripts/atlas.mjs` parses the source with oxc and writes a map of every component, hook, helper, server function,
  SQL function and table, with the connections between them. The part and code views are drawn from it, so they cannot
  drift from the code.
- `src/backend/` starts Postgres, runs the migrations, and answers the same calls as `supabase-js`. Every request runs
  as the signed-in person, so the access rules decide what comes back. Each step is traced, and the story pauses
  on those steps.
- `src/phone/` runs the app in an iframe per person and reads React's own tree to find where each component is on screen.
- `src/page/` is the page. `timeline.ts` turns a scroll position into where every layer stands, as plain functions.
  `scroll.ts` calls each section with its progress, and sections write their own styles, so React renders at moments
  such as a new step, not on every frame. `trip.ts` is the save that the scroll position holds and lets go. `screen.ts`
  fixes the height of one screen, so nothing moves when a phone's browser hides its toolbar.
- `light.ts` draws the travelling light on one canvas. Each section says where it should be, and live saves fly it along a path.
- `Device.tsx` is the phone: a 393 by 852 point screen with the status bar, island and home indicator where an installed web
  app would have them, in a Space Black body with real sides. The status bar is drawn to the measurements of iOS 27.3.
- The page never takes over scrolling. With reduced motion switched on it shows resting positions only.

## Run it

```
npm install
npx playwright install chromium-headless-shell webkit   # only for the browser tests
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests: the app's own, the in-browser backend, and checks that what the cutaway says matches the code |
| `npm run build && npm run e2e` | Browser tests in Chromium, WebKit and an iPhone-sized screen |
| `node scripts/shots.mjs OUT` | Screenshots along the page at five sizes, with `npm run preview -- --port 4199` running |
| `node scripts/film.mjs OUT split,dive` | Twelve frames across a transition, to judge how it moves |
| `node scripts/closeup.mjs OUT` | The phones up close at double resolution |
| `node scripts/movie.mjs OUT` | The whole scroll as numbered frames, ready for a video |
| `node scripts/smooth.mjs` | Scrolls the whole page in Chrome and reports how evenly frames arrive |
| `node scripts/preview.mjs` | Redraws the link preview picture |
| `node scripts/clip.mjs docs/clip.webp` | Records the clip at the top of this page. Needs `img2webp` |
| `npm run lint` | oxlint |

The first visit downloads Postgres (about 16 MB before compression). After that it is cached.

GitHub runs the lint, the unit tests, the build and the browser tests on every push.

## Deploy

It is a static site. On Vercel, import the repository and keep the defaults; `vercel.json` has the rest. Elsewhere, run
`SITE_URL=https://your-address npm run build` and serve `dist`. `SITE_URL` is only used for link previews.

Designed and built by [Joseph Duron Jr.](https://josephduronjr.vercel.app)
