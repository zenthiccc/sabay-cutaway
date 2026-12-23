-- sabay: initial schema (members, to-do lists, to-dos, countdowns).
-- Run once in the Supabase SQL editor, or with `supabase db push`.

-- The two people who use the tracker. Rows are added by hand (see README),
-- never from the app, so this table doubles as the members list.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  theme text not null default 'sea' check (theme in ('sea', 'mango')),
  created_at timestamptz not null default now()
);

-- True when the signed-in user is on the members list. Security definer so the
-- policies below can call it without recursing into the profiles policy.
create function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid())
  );
$$;

revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.todos (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  title text not null,
  notes text,
  subject text,
  due_date date,
  done boolean not null default false,
  done_at timestamptz,
  links jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index todos_list_id_idx on public.todos (list_id);

create table public.countdowns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  target_date date not null,
  created_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger todos_set_updated_at
  before update on public.todos
  for each row execute function public.set_updated_at();

-- Access: members can read and write everything; everyone else gets nothing.
alter table public.profiles enable row level security;
alter table public.lists enable row level security;
alter table public.todos enable row level security;
alter table public.countdowns enable row level security;

create policy "members read profiles" on public.profiles
  for select to authenticated using (public.is_member());

create policy "members manage lists" on public.lists
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

create policy "members manage todos" on public.todos
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

create policy "members manage countdowns" on public.countdowns
  for all to authenticated
  using (public.is_member()) with check (public.is_member());

revoke all on public.profiles, public.lists, public.todos, public.countdowns from anon;
grant select on public.profiles to authenticated;
grant select, insert, update, delete
  on public.lists, public.todos, public.countdowns to authenticated;

-- Live updates between devices.
alter publication supabase_realtime
  add table public.lists, public.todos, public.countdowns;
