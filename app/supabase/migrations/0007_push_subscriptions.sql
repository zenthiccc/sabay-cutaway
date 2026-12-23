-- sabay: the devices that receive push notifications.
-- Run once in the Supabase SQL editor, after 0006_presence.sql.
--
-- One row per device that has notifications switched on with the bell in the
-- header. The endpoint and keys come from the browser's push service; the
-- time zone is the device's, so "8:00 AM" and "today" are its own. Each person
-- sees and manages only their own devices. The hourly sender reads every row
-- with the service-role key, which bypasses these rules.
--
-- Not added to the realtime publication: nothing on screen shows this table.

create table public.push_subscriptions (
  endpoint text primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  time_zone text not null,
  -- The device's local date of the last morning it was handled, so it gets
  -- at most one notification a day.
  last_sent_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index push_subscriptions_profile_id_idx on public.push_subscriptions (profile_id);

alter table public.push_subscriptions enable row level security;

create policy "members manage their own devices" on public.push_subscriptions
  for all to authenticated
  using (public.is_member() and profile_id = (select auth.uid()))
  with check (public.is_member() and profile_id = (select auth.uid()));

grant select, insert, update, delete on public.push_subscriptions to authenticated;
