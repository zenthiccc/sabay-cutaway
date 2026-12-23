-- sabay: the hourly call that sends the morning notifications.
-- Run once in the Supabase SQL editor, after 0007_push_subscriptions.sql and
-- only once the site with /api/send-notifications is deployed. Before running
-- it, store the shared secret in the Vault (README, "Push notifications"):
--
--   select vault.create_secret('<the CRON_SECRET value>', 'push_cron_secret');
--
-- The secret is read from the Vault when the job runs, so it is never in this
-- file or in git.
--
-- Every hour, on the hour, the database asks the deployed site to send. The
-- site sends to each device whose local time has just reached 8:00 AM (or a
-- later morning hour, if a run was missed), once a day.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'send-due-notifications',
  '0 * * * *',
  $$
  select net.http_post(
    url := 'https://sabay.example/api/send-notifications',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret'
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
