-- =============================================================================
-- Run every business's automations on a schedule.
--
-- Welcome messages, pass-ending reminders, win-backs and event reminders were
-- only checked when a team member opened Home. With the scheduler extension
-- they run every hour whether or not anyone has the suite open.
--
-- The extension exists on Supabase but not on a plain Postgres (the database
-- tests), so the schedule is created only where it is available. If it cannot
-- be created, the migration still succeeds and says so; automations then keep
-- running when Home is opened, as before.
-- =============================================================================
do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron is not available here; automations are not scheduled';
    return;
  end if;
  create extension if not exists pg_cron;
  -- Named, so applying this again replaces the job instead of adding a second one.
  perform cron.schedule('run-automations-hourly', '7 * * * *', 'select public.run_all_automations()');
exception when others then
  raise warning 'Could not schedule automations (%). They still run when a team member opens Home.', sqlerrm;
end;
$$;
