// The app's database, running inside this browser tab: real Postgres (compiled
// to WebAssembly by PGlite) with the app's own migration files.
import type { PGlite } from '@electric-sql/pglite'
import m1 from '../../app/supabase/migrations/0001_init.sql?raw'
import m2 from '../../app/supabase/migrations/0002_reminders.sql?raw'
import m3 from '../../app/supabase/migrations/0003_schedule_and_events.sql?raw'
import m4 from '../../app/supabase/migrations/0004_schedule_labels.sql?raw'
import m5 from '../../app/supabase/migrations/0005_reminders_without_date.sql?raw'
import m6 from '../../app/supabase/migrations/0006_presence.sql?raw'
import m7 from '../../app/supabase/migrations/0007_push_subscriptions.sql?raw'
import { MIKA, seedRows, STRANGER, THEO } from './seed'

/** 0008 schedules the hourly call with pg_cron, which a browser cannot run. */
export const MIGRATIONS = [m1, m2, m3, m4, m5, m6, m7]

// What Supabase provides before the first migration runs, cut down to the parts
// the migrations refer to. auth.uid() is Supabase's own definition.
export const PLATFORM = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    )::uuid
  $$;
  create schema realtime;
  create table realtime.messages (id bigserial primary key, extension text, topic text);
  alter table realtime.messages enable row level security;
  create function realtime.topic() returns text language sql stable as $$
    select nullif(current_setting('realtime.topic', true), '')
  $$;
  create publication supabase_realtime;
  grant usage on schema public, auth, realtime to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to service_role;
`

// Supabase reads changes from the write-ahead log. Here a trigger announces
// them, on exactly the tables the migrations added to supabase_realtime.
export const ANNOUNCE = `
  create function public.announce_change() returns trigger language plpgsql as $$
  begin
    perform pg_notify('changes', json_build_object('table', tg_table_name, 'eventType', tg_op)::text);
    return null;
  end $$;
  do $$ declare t record; begin
    for t in select schemaname, tablename from pg_publication_tables where pubname = 'supabase_realtime' loop
      execute format('create trigger announce after insert or update or delete on %I.%I for each statement execute function public.announce_change()', t.schemaname, t.tablename);
    end loop;
  end $$;
`

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`

export async function fill(db: Pick<PGlite, 'query'>, today?: string) {
  for (const [table, rows] of seedRows(today)) {
    for (const row of rows) {
      const names = Object.keys(row)
      await db.query(
        `insert into public.${quote(table)} (${names.map(quote).join(', ')}) values (${names.map((_, i) => `$${i + 1}`).join(', ')})`,
        Object.values(row),
      )
    }
  }
}

export async function openDatabase(): Promise<PGlite> {
  const { PGlite } = await import('@electric-sql/pglite')
  const db = new PGlite()
  await db.exec(PLATFORM)
  await db.query('insert into auth.users (id, email) values ($1, $2), ($3, $4), ($5, $6)', [
    MIKA, 'mika@example.com', THEO, 'theo@example.com', STRANGER, 'stranger@example.com',
  ])
  for (const sql of MIGRATIONS) await db.exec(sql)
  await db.transaction((tx) => fill(tx as unknown as PGlite))
  await db.exec(ANNOUNCE)
  return db
}
