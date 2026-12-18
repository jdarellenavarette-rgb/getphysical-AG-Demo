\set ON_ERROR_STOP on
begin;

select tests.create_user('92000000-0000-0000-0000-0000000000a1', 'Organizer Ora');
select tests.create_user('92000000-0000-0000-0000-0000000000a2', 'App Ana');
select tests.create_user('92000000-0000-0000-0000-0000000000a3', 'App Ben');
select tests.create_user('92000000-0000-0000-0000-0000000000a4', 'Outsider Oz');

select tests.act_as('92000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_events', auth.uid(), 'Open Courts', 'COMMUNITY', 'Pickleball', 'CLUB', 14.55, 121.02);
insert into public.events (facility_id, title, sport, starts_at, capacity, status, categories)
values ('fac_events', 'Saturday Open', 'Pickleball', now() + interval '3 days', 2, 'PUBLISHED', array['Beginner', 'Open']);

select public.add_event_walk_in((select id from public.events where facility_id = 'fac_events'), 'Lola Rosa', null, 'Beginner');
select tests.ok(
  (select count(*) = 1 from public.event_walk_ins where name = 'Lola Rosa' and category = 'Beginner'),
  'the organizer adds an entrant who has no app');
select tests.ok(
  (select registered = 1 from public.facility_events('fac_events')),
  'they count as going');

select tests.act_as('92000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select places_left = 1 from public.upcoming_events('fac_events')),
  'the app shows one place left');
select public.register_for_event((select id from public.events where facility_id = 'fac_events'), 'Open');
select tests.act_as('92000000-0000-0000-0000-0000000000a3');
select tests.throws(
  $$select public.register_for_event((select id from public.events where facility_id = 'fac_events'), 'Open')$$,
  'EVENT_FULL', 'a walk-in takes a place that app sign-ups can no longer take');

select tests.act_as('92000000-0000-0000-0000-0000000000a1');
select tests.throws(
  $$select public.add_event_walk_in((select id from public.events where facility_id = 'fac_events'), 'One More', null, 'Open')$$,
  'EVENT_FULL', 'and a full event takes no more walk-ins');
select public.set_walk_in_attendance((select id from public.event_walk_ins where name = 'Lola Rosa'), true);
select tests.ok(
  (select checked_in = 1 from public.facility_events('fac_events')),
  'a walk-in is checked in on the day');
select public.cancel_event_walk_in((select id from public.event_walk_ins where name = 'Lola Rosa'));
select tests.ok(
  (select registered = 1 from public.facility_events('fac_events')),
  'cancelling frees the place');

select tests.act_as('92000000-0000-0000-0000-0000000000a4');
select tests.throws(
  $$select public.add_event_walk_in((select id from public.events where facility_id = 'fac_events'), 'Spam')$$,
  'FORBIDDEN', 'only the organizer adds entrants');
select tests.ok((select count(*) = 0 from public.event_walk_ins), 'and nobody else sees them');

select tests.act_as('92000000-0000-0000-0000-0000000000a1');
select tests.throws(
  $$select public.add_event_walk_in((select id from public.events where facility_id = 'fac_events'), 'No Category')$$,
  'CATEGORY_REQUIRED', 'an event with categories needs one for a walk-in too');

rollback;
