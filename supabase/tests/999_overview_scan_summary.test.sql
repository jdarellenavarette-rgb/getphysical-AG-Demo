\set ON_ERROR_STOP on
begin;

select tests.create_user('1c000000-0000-0000-0000-0000000000a1', 'Owner Odette');
select tests.create_user('1c000000-0000-0000-0000-0000000000a2', 'Member Milo');
select tests.create_user('1c000000-0000-0000-0000-0000000000a3', 'Outsider Otto');

select tests.act_as('1c000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_busy', auth.uid(), 'Busy Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select tests.reset_actor();

insert into public.passes (id, owner_id, facility_id, sku_id, pass_type, valid_until) values
  ('1c000000-0000-0000-0000-00000000b001', '1c000000-0000-0000-0000-0000000000a2', 'fac_busy', 'MONTHLY', 'MONTHLY', now() + interval '30 days'),
  ('1c000000-0000-0000-0000-00000000b002', '1c000000-0000-0000-0000-0000000000a2', 'fac_busy', 'COMP_PASS', 'COMP_PASS', now() + interval '30 days');

-- 1,200 paid entries in the last 5 days: more than the API returns in one request.
insert into public.access_scans (facility_id, user_id, pass_id, member_name, status, totp_window, created_at)
select 'fac_busy', '1c000000-0000-0000-0000-0000000000a2', '1c000000-0000-0000-0000-00000000b001',
       'Member Milo', 'GRANTED', n, now() - interval '3 hours' - (n * interval '5 minutes')
from generate_series(1, 1200) n;
-- 3 free entries in the period, 40 entries in the period before, 2 turned away (1 today), 1 just now.
insert into public.access_scans (facility_id, user_id, pass_id, member_name, status, totp_window, created_at)
select 'fac_busy', '1c000000-0000-0000-0000-0000000000a2', '1c000000-0000-0000-0000-00000000b002',
       'Member Milo', 'GRANTED', n, now() - interval '1 day' - (n * interval '1 hour')
from generate_series(1, 3) n;
insert into public.access_scans (facility_id, user_id, pass_id, member_name, status, totp_window, created_at)
select 'fac_busy', '1c000000-0000-0000-0000-0000000000a2', '1c000000-0000-0000-0000-00000000b001',
       'Member Milo', 'GRANTED', 5000 + n, now() - interval '9 days' - (n * interval '1 hour')
from generate_series(1, 40) n;
insert into public.access_scans (facility_id, user_id, member_name, status, reason, created_at) values
  ('fac_busy', '1c000000-0000-0000-0000-0000000000a2', 'Member Milo', 'DENIED', 'Pass ended', now() - interval '1 minute'),
  ('fac_busy', '1c000000-0000-0000-0000-0000000000a2', 'Member Milo', 'DENIED', 'Pass ended', now() - interval '3 days');
insert into public.access_scans (facility_id, user_id, pass_id, member_name, status, totp_window, created_at) values
  ('fac_busy', '1c000000-0000-0000-0000-0000000000a2', '1c000000-0000-0000-0000-00000000b001', 'Member Milo', 'GRANTED', 9001, now() - interval '10 minutes');

create temp table summary on commit drop as
select null::jsonb as s;
grant select, update on summary to authenticated;

select tests.act_as('1c000000-0000-0000-0000-0000000000a1');
update summary set s = public.facility_scan_summary(
  'fac_busy', now() - interval '7 days', now() - interval '14 days', now() - interval '30 days',
  now() - interval '2 minutes');
select tests.ok((select (s ->> 'current')::int = 1204 from summary), 'every entry in the period is counted, past 1,000');
select tests.ok((select (s ->> 'previous')::int = 40 from summary), 'the period before is counted separately');
select tests.ok((select (s ->> 'denied')::int = 2 from summary), 'people turned away in the period are counted');
select tests.ok((select (s ->> 'denied_today')::int = 1 from summary), 'people turned away today are counted');
select tests.ok((select (s ->> 'inside')::int = 1 from summary), 'entries in the last two hours estimate who is inside');
select tests.ok((select (s ->> 'free_entries')::int = 3 from summary), 'entries on free passes are counted');
select tests.ok((select (s ->> 'free_members')::int = 1 from summary), 'free entries are counted per person too');
select tests.ok(
  (select sum((h ->> 1)::int) = 1244 from summary, jsonb_array_elements(s -> 'hours') h),
  'the hourly breakdown covers every granted entry since the earliest date asked for');
select tests.ok(
  (select jsonb_array_length(s -> 'hours') < 1000 from summary),
  'the breakdown is by hour, not one row per scan');

select tests.act_as('1c000000-0000-0000-0000-0000000000a3');
select tests.ok(
  public.facility_scan_summary('fac_busy', now() - interval '7 days', now() - interval '14 days',
    now() - interval '30 days', now() - interval '1 day') is null,
  'someone outside the team gets no figures');
select tests.reset_actor();

rollback;
