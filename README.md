# Sabay: follow one tick through a working app

Sabay is a shared planner for two people: to-dos, reminders, a calendar, a weekly schedule and countdowns.
This page takes it apart. As you scroll, a real to-do is ticked on Mika's phone, and you follow the save down through
every layer of the app until it shows up on Theo's. The tick is a small light, and it leads from each moment to the next.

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
| The app's own migrations and row-level security rules | Sign-in: each phone is already signed in |
| The morning message, written by the server's own code | Push delivery: the message is shown, not sent |

Only one file of the app is swapped: `app/src/lib/supabase.ts`. The app behind this is private and used daily by two
people. Its name, colours, typeface, icon and data are changed here, and Mika, Theo and their week are made up.
