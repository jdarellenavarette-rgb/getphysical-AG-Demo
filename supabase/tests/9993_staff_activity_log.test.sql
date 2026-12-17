\set ON_ERROR_STOP on
begin;

select tests.create_user('1f000000-0000-0000-0000-0000000000a1', 'Owner Odette');
select tests.create_user('1f000000-0000-0000-0000-0000000000a2', 'Desk Dev');
select tests.create_user('1f000000-0000-0000-0000-0000000000a3', 'Member Mo');
select tests.create_user('1f000000-0000-0000-0000-0000000000a4', 'Rival Ray');
update public.profiles set username = 'desk_dev' where id = '1f000000-0000-0000-0000-0000000000a2';

select tests.act_as('1f000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_log', auth.uid(), 'Logged Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);

-- ------------------------------------------------- what gets written
select public.add_facility_staff('fac_log', 'desk_dev', 'STAFF');
select tests.join_team('1f000000-0000-0000-0000-0000000000a2');
select tests.act_as('1f000000-0000-0000-0000-0000000000a1');
select tests.ok(
  exists (select 1 from public.facility_audit_log
           where facility_id = 'fac_log' and subject = 'facility_staff' and action = 'INSERT'
             and actor_id = '1f000000-0000-0000-0000-0000000000a2' and label = 'Desk Dev'
             and details ->> 'role' = 'STAFF'),
  'joining the team is logged with who joined and their role');

insert into public.facility_products (id, facility_id, name, kind, price_php, duration_days)
values ('1f000000-0000-0000-0000-00000000d001', 'fac_log', 'Day Pass', 'PASS', 100, 1);
update public.facility_products set price_php = 150, description = 'A private note'
 where id = '1f000000-0000-0000-0000-00000000d001';
select tests.ok(
  (select details -> 'price_php' = '[100, 150]'::jsonb and details -> 'description' = 'null'::jsonb
          and label = 'Day Pass'
     from public.facility_audit_log
    where facility_id = 'fac_log' and subject = 'facility_products' and action = 'UPDATE'),
  'a price change shows before and after; free text is named but not copied');

update public.facility_products set sort_order = sort_order where id = '1f000000-0000-0000-0000-00000000d001';
select tests.ok(
  (select count(*) = 1 from public.facility_audit_log
    where facility_id = 'fac_log' and subject = 'facility_products' and action = 'UPDATE'),
  'saving without changing anything writes no entry');

update public.facilities set name = 'Logged Gym Makati' where id = 'fac_log';
select tests.ok(
  (select details -> 'name' = '["Logged Gym", "Logged Gym Makati"]'::jsonb from public.facility_audit_log
    where facility_id = 'fac_log' and subject = 'facilities'),
  'renaming the business is logged');

delete from public.facility_products where id = '1f000000-0000-0000-0000-00000000d001';
select tests.ok(
  exists (select 1 from public.facility_audit_log
           where facility_id = 'fac_log' and subject = 'facility_products' and action = 'DELETE' and label = 'Day Pass'),
  'removing a record is logged by name');

-- ------------------------------------------------- what does not
-- Member Mo is signed in but is not on the team (the insert itself is done with full rights).
select tests.reset_actor();
select set_config('request.jwt.claims',
  '{"sub":"1f000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
insert into public.facility_memberships (facility_id, user_id, source, status)
values ('fac_log', auth.uid(), 'JOIN', 'ACTIVE');
select tests.reset_actor();
select tests.ok(
  not exists (select 1 from public.facility_audit_log where subject = 'facility_memberships' and facility_id = 'fac_log'),
  'a member joining by themselves is not a team action');
update public.facilities set about = 'Set by the system' where id = 'fac_log';
select tests.ok(
  (select count(*) = 1 from public.facility_audit_log where facility_id = 'fac_log' and subject = 'facilities'),
  'a change made with nobody signed in is not logged');

-- ------------------------------------------------- nobody can rewrite it
select tests.throws(
  $$update public.facility_audit_log set label = 'tidied' where facility_id = 'fac_log'$$,
  'AUDIT_LOG_IS_APPEND_ONLY', 'entries cannot be edited, even by the service');
select tests.throws(
  $$delete from public.facility_audit_log where facility_id = 'fac_log'$$,
  'AUDIT_LOG_IS_APPEND_ONLY', 'or deleted');
select tests.act_as('1f000000-0000-0000-0000-0000000000a1');
select tests.throws(
  $$insert into public.facility_audit_log (facility_id, actor_id, subject, action)
    values ('fac_log', auth.uid(), 'facilities', 'UPDATE')$$,
  'permission denied', 'and nobody can add an entry by hand');

-- ------------------------------------------------- who can read it
select tests.ok(
  (select count(*) = 8 from public.facility_activity('fac_log')),
  'the owner reads every entry, starting with opening the business (inviting, joining and the invitation being accepted are three)');
select tests.ok(
  (select actor_name = 'Owner Odette' and subject = 'facility_products' and action = 'DELETE'
     from public.facility_activity('fac_log', null, 1)),
  'newest first, with the name of whoever did it');
select tests.ok(
  (select count(*) = 2 from public.facility_activity(
     'fac_log', (select min(id) + 2 from public.facility_audit_log where facility_id = 'fac_log'))),
  'older entries are read by passing the last one seen');
select tests.reset_actor();
select tests.act_as('1f000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select * from public.facility_activity('fac_log')$$, 'FORBIDDEN', 'front-desk staff cannot read the log');
select tests.ok(
  (select count(*) = 0 from public.facility_audit_log),
  'nor see its rows directly');
select tests.reset_actor();
select tests.act_as('1f000000-0000-0000-0000-0000000000a4');
select tests.throws(
  $$select * from public.facility_activity('fac_log')$$, 'FORBIDDEN', 'another business cannot read it');

select tests.reset_actor();
rollback;
