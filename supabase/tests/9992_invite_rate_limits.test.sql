\set ON_ERROR_STOP on
begin;

select tests.create_user('1e000000-0000-0000-0000-0000000000a1', 'Owner Olga');
select tests.create_user('1e000000-0000-0000-0000-0000000000a2', 'Second Sam');
select tests.create_user('1e000000-0000-0000-0000-0000000000a3', 'Client Cy');
update public.profiles set username = 'client_cy' where id = '1e000000-0000-0000-0000-0000000000a3';

select tests.act_as('1e000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_limit', auth.uid(), 'Limited Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);

-- ------------------------------------------------- team invitations
select public.invite_facility_staff('fac_limit', 'person' || n || '@example.test', 'STAFF')
  from generate_series(1, 20) n;
select tests.ok(
  (select count(*) = 20 from public.facility_staff_invites where facility_id = 'fac_limit'),
  'twenty team invitations in an hour go through');
select tests.throws(
  $$select public.invite_facility_staff('fac_limit', 'person21@example.test', 'STAFF')$$, 'RATE_LIMITED',
  'the twenty-first is refused');
select tests.throws(
  $$select public.add_facility_staff('fac_limit', 'client_cy', 'STAFF')$$, 'RATE_LIMITED',
  'adding by username counts against the same limit');
select tests.ok(
  not exists (select 1 from public.facility_staff_invites where email = 'person21@example.test'),
  'a refused invitation leaves nothing behind');

-- A failed call is undone whole, so it does not use up the allowance.
select tests.reset_actor();
delete from private.rate_limit_hits where user_id = '1e000000-0000-0000-0000-0000000000a1';
select tests.act_as('1e000000-0000-0000-0000-0000000000a1');
select tests.throws(
  $$select public.add_facility_staff('fac_limit', 'nobody_by_this_name', 'STAFF')$$, 'USER_NOT_FOUND',
  'an unknown username is still reported as such');
select tests.reset_actor();
select tests.ok(
  not exists (select 1 from private.rate_limit_hits where user_id = '1e000000-0000-0000-0000-0000000000a1'),
  'and is not counted');

-- The limit is per account, and old invitations stop counting.
select tests.act_as('1e000000-0000-0000-0000-0000000000a1');
select public.invite_facility_staff('fac_limit', 'again' || n || '@example.test', 'STAFF')
  from generate_series(1, 20) n;
select tests.reset_actor();
select tests.act_as('1e000000-0000-0000-0000-0000000000a2');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_limit_2', auth.uid(), 'Other Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select tests.ok(
  public.invite_facility_staff('fac_limit_2', 'theirs@example.test', 'STAFF') ->> 'status' = 'INVITED',
  'another account has its own allowance');
select tests.reset_actor();
update private.rate_limit_hits set created_at = now() - interval '61 minutes'
 where user_id = '1e000000-0000-0000-0000-0000000000a1';
select tests.act_as('1e000000-0000-0000-0000-0000000000a1');
select tests.ok(
  public.invite_facility_staff('fac_limit', 'later@example.test', 'STAFF') ->> 'status' = 'INVITED',
  'after an hour the account can invite again');

-- ------------------------------------------------- client invitations
select tests.ok(
  public.invite_coach_client('client_cy') ->> 'status' = 'PENDING',
  'a coach can still invite a client by username');
select tests.reset_actor();
insert into private.rate_limit_hits (user_id, action)
select '1e000000-0000-0000-0000-0000000000a1', 'coach_invite' from generate_series(1, 29);
select tests.act_as('1e000000-0000-0000-0000-0000000000a1');
select tests.throws(
  $$select public.invite_coach_client('client_cy')$$, 'RATE_LIMITED',
  'the thirty-first client invitation in an hour is refused');

select tests.reset_actor();
rollback;
