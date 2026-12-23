-- sabay: reminders (things that come round again, or once).
-- Run once in the Supabase SQL editor, after 0001_init.sql.

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  repeat text not null check (repeat in ('once', 'weekly', 'monthly', 'yearly')),
  -- The date the schedule is counted from. It keeps "the 31st" meaning the
  -- 31st after a short month has pulled one occurrence back to the 28th.
  anchor_date date not null,
  -- The occurrence that is currently waiting to be ticked off.
  due_date date not null,
  amount numeric(12, 2) check (amount >= 0),
  currency text check (currency in ('PHP', 'USD')),
  notes text,
  url text,
  -- One-time reminders only: when it was ticked off.
  done_at timestamptz,
  -- Repeating reminders only: the occurrence that was last ticked off and
  -- when, so a tick can be undone.
  last_due date,
  last_done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reminders_owner_id_idx on public.reminders (owner_id);

create trigger reminders_set_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;

create policy "members manage reminders" on public.reminders
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

revoke all on public.reminders from anon;
grant select, insert, update, delete on public.reminders to authenticated;

alter publication supabase_realtime add table public.reminders;
