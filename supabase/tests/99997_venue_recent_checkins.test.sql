\set ON_ERROR_STOP on
begin;

select tests.create_user('91000000-0000-0000-0000-0000000000a1', 'Owner Ola');
select tests.create_user('91000000-0000-0000-0000-0000000000a2', 'Member Mia');
select tests.create_user('91000000-0000-0000-0000-0000000000a3', 'Member Max');

select tests.act_as('91000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_busy', auth.uid(), 'Busy Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select public.grant_complimentary_pass('fac_busy', '91000000-0000-0000-0000-0000000000a2', 30);
select public.grant_complimentary_pass('fac_busy', '91000000-0000-0000-0000-0000000000a3', 30);
select public.manual_check_in('fac_busy', '91000000-0000-0000-0000-0000000000a2');
select tests.reset_actor();
-- Someone who came in three hours ago has most likely left.
insert into public.access_scans (facility_id, user_id, member_name, status, created_at)
values ('fac_busy', '91000000-0000-0000-0000-0000000000a3', 'Member Max', 'GRANTED', now() - interval '3 hours');

select tests.act_as_anon();
select tests.ok(
  (select recent = 1 from public.venue_recent_checkins(array['fac_busy'])),
  'anyone sees how many checked in during the last two hours, without who');

rollback;
