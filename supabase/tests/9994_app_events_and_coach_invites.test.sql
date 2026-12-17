\set ON_ERROR_STOP on
begin;

select tests.create_user('2a000000-0000-0000-0000-0000000000a1', 'Owner Olive');
select tests.create_user('2a000000-0000-0000-0000-0000000000a2', 'Member Mika');
select tests.create_user('2a000000-0000-0000-0000-0000000000a3', 'Member Noel');
select tests.create_user('2a000000-0000-0000-0000-0000000000a4', 'Coach Cai');
update public.profiles set username = 'member_mika' where id = '2a000000-0000-0000-0000-0000000000a2';

select tests.act_as('2a000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_ev', auth.uid(), 'Event Club', 'COMMUNITY', 'Courts', 'CLUB', 14.55, 121.02);
-- Sample workspace ids are reserved for the suite's own sample, so it is made as the database owner.
select tests.reset_actor();
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('demo_fac_ev', '2a000000-0000-0000-0000-0000000000a1', 'Sample Club', 'COMMUNITY', 'Courts', 'CLUB', 14.55, 121.02);
select tests.act_as('2a000000-0000-0000-0000-0000000000a1');
select tests.reset_actor();
insert into public.events (id, organizer_id, facility_id, title, starts_at, capacity, status, categories, entry_fee_php)
select v.id, '2a000000-0000-0000-0000-0000000000a1', v.facility_id, v.title, v.starts_at, v.capacity,
       v.status::public.event_status, v.categories::text[], v.fee
  from (values ('2a000000-0000-0000-0000-00000000e001'::uuid, 'fac_ev', 'Open Day', now() + interval '2 days', 1, 'PUBLISHED',
        '{}', null::numeric),
       ('2a000000-0000-0000-0000-00000000e002', 'fac_ev', 'Doubles Cup', now() + interval '5 days', null::integer,
        'PUBLISHED', '{Beginner,Open}', 250),
       ('2a000000-0000-0000-0000-00000000e003', 'fac_ev', 'Planning Night', now() + interval '3 days', null,
        'DRAFT', '{}', null),
       ('2a000000-0000-0000-0000-00000000e004', 'fac_ev', 'Last Month', now() - interval '20 days', null,
        'PUBLISHED', '{}', null),
       ('2a000000-0000-0000-0000-00000000e005', 'demo_fac_ev', 'Sample Meet', now() + interval '2 days', null,
        'PUBLISHED', '{}', null)
       ) as v (id, facility_id, title, starts_at, capacity, status, categories, fee);

-- ------------------------------------------------- the list
select tests.act_as_anon();
select tests.ok(
  (select array_agg(title order by starts_at) = array['Open Day', 'Doubles Cup'] from public.upcoming_events()),
  'the list shows published events that have not ended, and no drafts, past events or sample workspaces');
select tests.ok(
  (select host_name = 'Event Club' and places_left = 1 and my_status is null
     from public.upcoming_events('fac_ev') where title = 'Open Day'),
  'an event carries its host, the places left and no sign-up for someone signed out');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e001')$$,
  '%', 'signing up needs an account');

-- ------------------------------------------------- signing up
select tests.act_as('2a000000-0000-0000-0000-0000000000a2');
select tests.ok(public.register_for_event('2a000000-0000-0000-0000-00000000e001') = 'REGISTERED',
  'a member signs up');
select tests.ok(
  (select my_status = 'REGISTERED' and places_left = 0 from public.upcoming_events() where title = 'Open Day'),
  'the list then shows their sign-up and one place fewer');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e002')$$,
  '%CATEGORY_REQUIRED%', 'an event with categories needs one chosen');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e002', 'Masters')$$,
  '%INVALID_CATEGORY%', 'a category the event does not offer is refused');
select tests.ok(public.register_for_event('2a000000-0000-0000-0000-00000000e002', 'Beginner') = 'REGISTERED',
  'signing up with an offered category works');
select public.register_for_event('2a000000-0000-0000-0000-00000000e002', 'Open');
select tests.ok(
  (select my_category = 'Open' from public.upcoming_events() where title = 'Doubles Cup'),
  'signing up again changes the category');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e003')$$,
  '%EVENT_CLOSED%', 'a draft cannot be signed up for');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e004')$$,
  '%EVENT_CLOSED%', 'a past event cannot be signed up for');

select tests.act_as('2a000000-0000-0000-0000-0000000000a3');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e001')$$,
  '%EVENT_FULL%', 'a full event refuses the next person');
select tests.throws(
  $$select public.cancel_event_registration('2a000000-0000-0000-0000-00000000e001')$$,
  '%NOT_REGISTERED%', 'someone who is not signed up has nothing to cancel');

-- ------------------------------------------------- cancelling
select tests.act_as('2a000000-0000-0000-0000-0000000000a2');
select tests.ok(public.cancel_event_registration('2a000000-0000-0000-0000-00000000e001') = 'CANCELLED',
  'a member gives their place back');
select tests.act_as('2a000000-0000-0000-0000-0000000000a3');
select tests.ok(public.register_for_event('2a000000-0000-0000-0000-00000000e001') = 'REGISTERED',
  'the freed place can be taken by someone else');
select tests.act_as('2a000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select public.register_for_event('2a000000-0000-0000-0000-00000000e001')$$,
  '%EVENT_FULL%', 'signing up again after cancelling still respects the limit');

select tests.act_as('2a000000-0000-0000-0000-0000000000a1');
select public.set_event_attendance('2a000000-0000-0000-0000-00000000e002',
                                   '2a000000-0000-0000-0000-0000000000a2', true);
select tests.act_as('2a000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select public.cancel_event_registration('2a000000-0000-0000-0000-00000000e002')$$,
  '%NOT_REGISTERED%', 'a sign-up cannot be cancelled after arriving');

-- ------------------------------------------------- coach invitations
select tests.act_as('2a000000-0000-0000-0000-0000000000a4');
select public.invite_coach_client('member_mika');

select tests.act_as('2a000000-0000-0000-0000-0000000000a3');
select tests.ok((select count(*) = 0 from public.my_coaches()), 'an invitation is shown only to the person invited');

select tests.act_as('2a000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select count(*) = 1 and bool_and(name = 'Coach Cai' and status = 'PENDING') from public.my_coaches()),
  'the invited person sees who invited them, waiting for an answer');
select public.respond_coach_invite('2a000000-0000-0000-0000-0000000000a4', true);
select tests.ok(
  (select status = 'ACTIVE' from public.my_coaches()),
  'after accepting, the coach is listed as theirs');
update public.coach_clients set status = 'CANCELLED'
 where coach_id = '2a000000-0000-0000-0000-0000000000a4' and client_id = auth.uid();
select tests.ok((select count(*) = 0 from public.my_coaches()), 'after ending it, the coach is no longer listed');

-- ------------------------------------------------- can the venue take a payment in the app
select tests.act_as_anon();
select tests.ok(not public.facility_takes_app_payments('fac_ev'),
  'a venue with no payout account does not take payments in the app');

select tests.reset_actor();
insert into public.facility_payout_accounts (facility_id, stripe_account_id, charges_enabled, is_sandbox)
values ('fac_ev', 'acct_test_1', true, true);
select public.admin_set_payments_mode('sandbox');
select tests.act_as_anon();
select tests.ok(public.facility_takes_app_payments('fac_ev'),
  'a test-mode connection counts while the platform is in test mode');
select tests.reset_actor();
select public.admin_set_payments_mode('live');
select tests.act_as_anon();
select tests.ok(not public.facility_takes_app_payments('fac_ev'),
  'a test-mode connection does not count once the platform is live');

rollback;
