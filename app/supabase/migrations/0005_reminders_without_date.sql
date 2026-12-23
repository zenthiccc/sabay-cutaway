-- sabay: a reminder no longer needs a date.
-- Run once in the Supabase SQL editor, after 0004_schedule_labels.sql.
--
-- A one-time reminder with no date just waits to be ticked off. A repeating
-- one with no date gets its dates the first time it is ticked: the schedule
-- then counts from that day.

alter table public.reminders
  alter column anchor_date drop not null,
  alter column due_date drop not null;
