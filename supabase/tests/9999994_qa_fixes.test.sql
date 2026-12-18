\set ON_ERROR_STOP on
begin;

select tests.create_user('96000000-0000-0000-0000-0000000000a1', 'Owner Oya');
select tests.create_user('96000000-0000-0000-0000-0000000000a2', 'Former Staff Fe');
select tests.create_user('96000000-0000-0000-0000-0000000000a3', 'Member Mia');
select tests.create_user('96000000-0000-0000-0000-0000000000a4', 'Desk Dan');
select tests.create_user('96000000-0000-0000-0000-0000000000a5', 'Coach Cy');
select tests.create_user('96000000-0000-0000-0000-0000000000a6', 'Invitee Ivo');

insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_qa', '96000000-0000-0000-0000-0000000000a1', 'QA Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select tests.seat('fac_qa', '96000000-0000-0000-0000-0000000000a2', 'STAFF');
select tests.seat('fac_qa', '96000000-0000-0000-0000-0000000000a4', 'STAFF');
insert into public.facility_memberships (facility_id, user_id, source)
values ('fac_qa', '96000000-0000-0000-0000-0000000000a3', 'PURCHASE');

-- ------------------------------------------------------------------ events
select tests.act_as('96000000-0000-0000-0000-0000000000a2');
insert into public.events (organizer_id, facility_id, title, sport, starts_at, status)
values (auth.uid(), 'fac_qa', 'Open Day', 'Pickleball', now() + interval '1 day', 'PUBLISHED')
returning id as ev \gset
select tests.reset_actor();
delete from public.facility_staff where facility_id = 'fac_qa' and user_id = '96000000-0000-0000-0000-0000000000a2';

select tests.act_as('96000000-0000-0000-0000-0000000000a2');
select tests.ok(not public.can_manage_event(:'ev'), 'someone removed from the team no longer manages their event');
select tests.throws(
  format($$select public.add_event_walk_in(%L, 'Gate crasher')$$, :'ev'),
  'FORBIDDEN', 'nor adds people to it');
select tests.throws(format($$delete from public.events where id = %L$$, :'ev'), 'permission denied',
  'events are not deleted');
select tests.reset_actor();

select tests.act_as('96000000-0000-0000-0000-0000000000a3');
select tests.throws(
  format($$insert into public.event_registrations (event_id, user_id) values (%L, auth.uid())$$, :'ev'),
  'permission denied', 'members sign up only through the sign-up function');
select public.register_for_event(:'ev');
select tests.reset_actor();

select tests.act_as('96000000-0000-0000-0000-0000000000a4');
select public.set_event_attendance(:'ev', '96000000-0000-0000-0000-0000000000a3', true);
select tests.reset_actor();
select tests.act_as('96000000-0000-0000-0000-0000000000a3');
select tests.throws(
  format($$update public.event_registrations set status = 'CANCELLED' where event_id = %L$$, :'ev'),
  'permission denied', 'a member cannot cancel after arriving by changing the row');
select tests.reset_actor();
update public.event_registrations set status = 'CANCELLED' where event_id = :'ev';
select tests.act_as('96000000-0000-0000-0000-0000000000a3');
select public.register_for_event(:'ev');
select tests.ok(
  (select checked_in_at is null and checked_in_by is null from public.event_registrations where event_id = :'ev'),
  'signing up again after cancelling starts without the old check-in');
select tests.reset_actor();

-- One place per person: entered from the contact list, then signing up in the app.
insert into public.facility_imported_members (id, facility_id, full_name, user_id)
values ('96000000-0000-0000-0000-00000000c001', 'fac_qa', 'Member Mia', '96000000-0000-0000-0000-0000000000a3');
select tests.act_as('96000000-0000-0000-0000-0000000000a4');
select tests.throws(
  format($$select public.add_event_walk_in(%L, 'Mia', '96000000-0000-0000-0000-00000000c001')$$, :'ev'),
  'ALREADY_REGISTERED', 'someone already signed up in the app is not entered again at the door');
insert into public.events (organizer_id, facility_id, title, sport, starts_at, status)
values (auth.uid(), 'fac_qa', 'Ladder Night', 'Pickleball', now() + interval '2 days', 'PUBLISHED')
returning id as ev2 \gset
select public.add_event_walk_in(:'ev2', 'Mia', '96000000-0000-0000-0000-00000000c001');
select tests.reset_actor();
select tests.act_as('96000000-0000-0000-0000-0000000000a3');
select tests.throws(
  format($$select public.register_for_event(%L)$$, :'ev2'),
  'ALREADY_ENTERED', 'someone entered at the door cannot take a second place from the app');
select tests.reset_actor();

-- ------------------------------------------------------------------ coaching
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_cy', '96000000-0000-0000-0000-0000000000a5', 'Cy Coaching', 'COMMUNITY', 'Strength', 'COACH', 14.55, 121.02);
insert into public.coach_clients (coach_id, client_id, status, invited_by)
values ('96000000-0000-0000-0000-0000000000a5', '96000000-0000-0000-0000-0000000000a6', 'PENDING',
        '96000000-0000-0000-0000-0000000000a5');
insert into public.facility_imported_members (id, facility_id, full_name)
values ('96000000-0000-0000-0000-00000000d001', 'fac_cy', 'Phone One'),
       ('96000000-0000-0000-0000-00000000d002', 'fac_cy', 'Phone Two'),
       ('96000000-0000-0000-0000-00000000d003', 'fac_cy', 'Phone Three'),
       ('96000000-0000-0000-0000-00000000d004', 'fac_cy', 'Phone Four');
select tests.act_as('96000000-0000-0000-0000-0000000000a5');
select tests.throws(
  $$insert into public.coach_packs (client_id, name, sessions_total)
    values ('96000000-0000-0000-0000-0000000000a6', '5 sessions', 5)$$,
  'NOT_A_CLIENT', 'a pack needs a client who accepted, not an unanswered invitation');

insert into public.coach_packs (contact_id, facility_id, name, sessions_total)
values ('96000000-0000-0000-0000-00000000d001', 'fac_cy', 'Single', 1),
       ('96000000-0000-0000-0000-00000000d002', 'fac_cy', 'Single', 1),
       ('96000000-0000-0000-0000-00000000d003', 'fac_cy', 'Single', 1);
select tests.throws(
  $$insert into public.coach_packs (contact_id, facility_id, name, sessions_total)
    values ('96000000-0000-0000-0000-00000000d004', 'fac_cy', 'Single', 1)$$,
  'COACH_FREE_CLIENT_CAP_REACHED', 'three clients with sessions left fill the free plan');
insert into public.coach_sessions (pack_id)
select id from public.coach_packs where contact_id = '96000000-0000-0000-0000-00000000d001';
insert into public.coach_packs (contact_id, facility_id, name, sessions_total)
values ('96000000-0000-0000-0000-00000000d004', 'fac_cy', 'Single', 1);
select tests.ok(
  (select count(*) = 1 from public.coach_packs where contact_id = '96000000-0000-0000-0000-00000000d004'),
  'a client whose pack is used up frees their place on the free plan');
select tests.reset_actor();

-- ------------------------------------------------------------------ front desk
select tests.act_as('96000000-0000-0000-0000-0000000000a4');
insert into public.desk_shifts (facility_id, opening_float) values ('fac_qa', 500) returning id as shift \gset
insert into public.desk_payments (facility_id, amount_php, method, kind, ref_id, payer_name)
values ('fac_qa', 800, 'CASH', 'BOOKING', '96000000-0000-0000-0000-00000000e001', 'Court 1')
returning id as pay \gset
select public.close_desk_shift(:'shift', 1300);
select tests.reset_actor();

select tests.act_as('96000000-0000-0000-0000-0000000000a1');
select tests.throws(
  format($$select public.reverse_desk_payment(%L)$$, :'pay'),
  'OPEN_SHIFT_REQUIRED', 'handing back cash with no till open anywhere is refused, not lost');
select tests.reset_actor();
select tests.act_as('96000000-0000-0000-0000-0000000000a4');
insert into public.desk_shifts (facility_id, opening_float) values ('fac_qa', 500) returning id as shift2 \gset
select tests.reset_actor();
select tests.act_as('96000000-0000-0000-0000-0000000000a1');
select public.reverse_desk_payment(:'pay');
select tests.ok(
  (select shift_id = :'shift2' from public.desk_payments where reverses = :'pay'),
  'a refund by the owner goes into the till that is open at the venue');

insert into public.desk_payments (facility_id, amount_php, method, kind, ref_id, payer_name)
values ('fac_qa', 600, 'EWALLET', 'BOOKING', '96000000-0000-0000-0000-00000000e002', 'Court 2');
select tests.reset_actor();
select tests.act_as('96000000-0000-0000-0000-0000000000a4');
select tests.throws(
  $$insert into public.desk_payments (facility_id, amount_php, method, kind, ref_id, payer_name)
    values ('fac_qa', 600, 'CASH', 'BOOKING', '96000000-0000-0000-0000-00000000e002', 'Court 2')$$,
  'DUPLICATE_PAYMENT', 'a second person recording the same booking payment is caught');
select tests.reset_actor();

-- ------------------------------------------------------------------ broadcasts and phones
select tests.act_as('96000000-0000-0000-0000-0000000000a1');
select public.send_crm_broadcast('fac_qa', 'GYMDASH', 'ALL', 'Holiday hours', 'Closed on the 25th');
select tests.reset_actor();
select tests.ok(
  (select count(*) = 0 from private.rate_limit_hits
    where user_id = '96000000-0000-0000-0000-0000000000a1' and action = 'message')
  and (select count(*) = 1 from private.rate_limit_hits
    where user_id = '96000000-0000-0000-0000-0000000000a1' and action = 'broadcast'),
  'a broadcast counts once, as a broadcast, not once per member against the sender''s messages');

select tests.act_as('96000000-0000-0000-0000-0000000000a3');
select public.register_push_token('ExponentPushToken[mia-phone]', 'android');
select public.delete_my_account();
select tests.reset_actor();
select tests.ok((select count(*) = 0 from public.push_tokens), 'deleting an account removes its phones');

select tests.act_as('96000000-0000-0000-0000-0000000000a4');
select public.register_push_token('ExponentPushToken[dan-phone]', 'ios');
select tests.act_as_anon();
select public.forget_push_token('ExponentPushToken[dan-phone]');
select tests.reset_actor();
select tests.ok((select count(*) = 0 from public.push_tokens), 'a signed-out phone can remove its own registration');

rollback;
