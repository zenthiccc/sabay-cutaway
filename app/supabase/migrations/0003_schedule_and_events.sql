-- sabay: weekly schedule blocks and one-off calendar events.
-- Run once in the Supabase SQL editor, after 0002_reminders.sql.

-- A block of time that repeats every week on one weekday. The timetable shows
-- classes, review, work and other blocks; the daily routine is its own kind.
create table public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('class', 'review', 'work', 'other', 'routine')),
  day_of_week smallint not null check (day_of_week between 0 and 6), -- 0 = Sunday
  start_time time not null,
  -- Null for a moment with no length ("Wake up"). Earlier than start_time
  -- when the block runs past midnight.
  end_time time,
  title text not null,
  location text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index schedule_blocks_owner_id_idx on public.schedule_blocks (owner_id);

-- Something that happens on one date. Anything that repeats is a reminder.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  date date not null,
  start_time time,
  end_time time,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_date_idx on public.events (date);

create trigger schedule_blocks_set_updated_at
  before update on public.schedule_blocks
  for each row execute function public.set_updated_at();

create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

alter table public.schedule_blocks enable row level security;
alter table public.events enable row level security;

create policy "members manage schedule blocks" on public.schedule_blocks
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

create policy "members manage events" on public.events
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

revoke all on public.schedule_blocks, public.events from anon;
grant select, insert, update, delete
  on public.schedule_blocks, public.events to authenticated;

alter publication supabase_realtime
  add table public.schedule_blocks, public.events;
