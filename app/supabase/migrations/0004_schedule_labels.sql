-- sabay: a short label and a longer note for a person's whole
-- timetable or routine, such as the term it is for and where it comes from.
-- Run once in the Supabase SQL editor, after 0003_schedule_and_events.sql.

create table public.schedule_labels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  layer text not null check (layer in ('timetable', 'routine')),
  -- A row exists only while it has a label or a note.
  label text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One row per person per view.
  unique (owner_id, layer),
  check (label is not null or note is not null)
);

create trigger schedule_labels_set_updated_at
  before update on public.schedule_labels
  for each row execute function public.set_updated_at();

alter table public.schedule_labels enable row level security;

create policy "members manage schedule labels" on public.schedule_labels
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

revoke all on public.schedule_labels from anon;
grant select, insert, update, delete on public.schedule_labels to authenticated;

alter publication supabase_realtime add table public.schedule_labels;
