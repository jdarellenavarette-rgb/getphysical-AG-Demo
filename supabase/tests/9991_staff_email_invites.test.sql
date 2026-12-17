\set ON_ERROR_STOP on
begin;

select tests.create_user('1d000000-0000-0000-0000-0000000000a1', 'Owner Opal');
select tests.create_user('1d000000-0000-0000-0000-0000000000a2', 'Desk Dara');
select tests.create_user('1d000000-0000-0000-0000-0000000000a3', 'Outsider Oz');
update auth.users set email = 'dara@example.test' where id = '1d000000-0000-0000-0000-0000000000a2';

select tests.act_as('1d000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_invite', auth.uid(), 'Inviting Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);

-- ------------------------------------------------- someone who already has an account
select tests.ok(
  public.invite_facility_staff('fac_invite', ' Dara@Example.test ', 'STAFF') ->> 'status' = 'INVITED',
  'an address that has an account gets the same answer as one that has none');
select tests.ok(
  not exists (select 1 from public.facility_staff
               where facility_id = 'fac_invite' and user_id = '1d000000-0000-0000-0000-0000000000a2'),
  'they are not on the team until they accept');
select tests.act_as('1d000000-0000-0000-0000-0000000000a3');
select tests.ok((select count(*) = 0 from public.my_staff_invitations()), 'nobody else sees the invitation');
select tests.throws(
  $$select public.respond_staff_invite((select id from public.facility_staff_invites limit 1), true)$$,
  '%', 'nobody else can accept it');
select tests.act_as('1d000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select count(*) = 1 and bool_and(facility_name = 'Inviting Gym' and role = 'STAFF' and invited_by_name = 'Owner Opal')
     from public.my_staff_invitations()),
  'the invited person sees who invited them, to which business and as what, whatever the capitals');
select tests.ok(
  public.respond_staff_invite((select invite_id from public.my_staff_invitations()), true) = 'ACCEPTED',
  'they accept');
select tests.ok(
  exists (select 1 from public.facility_staff
           where facility_id = 'fac_invite' and user_id = '1d000000-0000-0000-0000-0000000000a2' and role = 'STAFF'),
  'they are on the team with the chosen role');
select tests.ok(
  not exists (select 1 from public.facility_staff_invites where facility_id = 'fac_invite'
               and accepted_at is null and cancelled_at is null),
  'nothing is left waiting for them');
select tests.act_as('1d000000-0000-0000-0000-0000000000a1');

-- ------------------------------------------------- someone who has no account yet
select tests.ok(
  public.invite_facility_staff('fac_invite', 'newhire@example.test', 'STAFF') ->> 'status' = 'INVITED',
  'an address with no account gets a waiting invitation');
select tests.ok(
  public.invite_facility_staff('fac_invite', 'newhire@example.test', 'ADMIN') ->> 'status' = 'INVITED',
  'inviting the same address again updates the invitation');
select tests.ok(
  (select count(*) = 1 and min(role::text) = 'ADMIN' from public.facility_staff_invites
    where facility_id = 'fac_invite' and accepted_at is null and cancelled_at is null),
  'there is one waiting invitation, with the latest role');
select tests.throws(
  $$select public.invite_facility_staff('fac_invite', 'not-an-email', 'STAFF')$$, 'INVALID_EMAIL',
  'something that is not an email address is refused');
select tests.throws(
  $$select public.invite_facility_staff('fac_invite', 'boss@example.test', 'OWNER')$$, 'INVALID_ROLE',
  'nobody can be invited as owner');
select tests.throws(
  $$select public.invite_facility_staff('fac_invite', '1d000000-0000-0000-0000-0000000000a1@test.local', 'STAFF')$$,
  'OWNER_ROLE_FIXED', 'the owner cannot be re-invited into a lower role');

-- An unconfirmed sign-up with that address does not get the seat.
select tests.reset_actor();
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values ('1d000000-0000-0000-0000-0000000000b1', 'newhire@example.test', null, '{"name":"New Hire"}');
select tests.ok(
  not exists (select 1 from public.facility_staff where user_id = '1d000000-0000-0000-0000-0000000000b1'),
  'signing up with the address is not enough until it is confirmed');
update auth.users set email_confirmed_at = now() where id = '1d000000-0000-0000-0000-0000000000b1';
select tests.ok(
  exists (select 1 from public.facility_staff
           where facility_id = 'fac_invite' and user_id = '1d000000-0000-0000-0000-0000000000b1' and role = 'ADMIN'),
  'confirming the address puts them on the team with the invited role');
select tests.ok(
  (select accepted_by = '1d000000-0000-0000-0000-0000000000b1' from public.facility_staff_invites
    where facility_id = 'fac_invite' and email = 'newhire@example.test'),
  'the invitation is marked as taken up');

-- ------------------------------------------------- withdrawing
select tests.act_as('1d000000-0000-0000-0000-0000000000a1');
select public.invite_facility_staff('fac_invite', 'changed-mind@example.test', 'COACH');
select public.cancel_staff_invite(
  (select id from public.facility_staff_invites where email = 'changed-mind@example.test'));
select tests.reset_actor();
insert into auth.users (id, email, raw_user_meta_data)
values ('1d000000-0000-0000-0000-0000000000b2', 'changed-mind@example.test', '{"name":"Late Larry"}');
select tests.ok(
  not exists (select 1 from public.facility_staff where user_id = '1d000000-0000-0000-0000-0000000000b2'),
  'a withdrawn invitation gives no access');

-- ------------------------------------------------- who may invite and see invitations
select tests.act_as('1d000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select public.invite_facility_staff('fac_invite', 'friend@example.test', 'STAFF')$$, 'FORBIDDEN',
  'front-desk staff cannot invite');
select tests.ok(
  not exists (select 1 from public.facility_staff_invites), 'front-desk staff cannot see invitations');
select tests.act_as('1d000000-0000-0000-0000-0000000000a3');
select tests.throws(
  $$select public.invite_facility_staff('fac_invite', 'friend@example.test', 'STAFF')$$, 'FORBIDDEN',
  'someone outside the business cannot invite');
select tests.throws(
  $$insert into public.facility_staff_invites (facility_id, email, role) values ('fac_invite', 'x@example.test', 'ADMIN')$$,
  'permission denied', 'invitations cannot be written directly');
select tests.act_as_anon();
select tests.throws(
  $$select public.invite_facility_staff('fac_invite', 'friend@example.test', 'STAFF')$$, 'permission denied',
  'signed-out visitors cannot invite');
select tests.reset_actor();

rollback;
