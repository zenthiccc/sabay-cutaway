-- sabay: seeing when the other person has the tracker open.
-- Run once in the Supabase SQL editor, after 0005_reminders_without_date.sql.
--
-- Nothing is stored. Each open tracker announces itself on a Realtime channel
-- named "online", and the channel is private, so these two rules decide who
-- may join it: members only, like every table.

create policy "members see who is online" on realtime.messages
  for select to authenticated
  using (
    public.is_member()
    and (select realtime.topic()) = 'online'
    and extension = 'presence'
  );

create policy "members show as online" on realtime.messages
  for insert to authenticated
  with check (
    public.is_member()
    and (select realtime.topic()) = 'online'
    and extension = 'presence'
  );
