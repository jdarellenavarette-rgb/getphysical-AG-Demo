\set ON_ERROR_STOP on
begin;

select tests.create_user('1b000000-0000-0000-0000-0000000000a1', 'Owner Olive');
select tests.create_user('1b000000-0000-0000-0000-0000000000a2', 'Admin Ada');
select tests.create_user('1b000000-0000-0000-0000-0000000000a3', 'Desk Dan');
select tests.create_user('1b000000-0000-0000-0000-0000000000a4', 'Demo Dee');

select tests.act_as('1b000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_close', auth.uid(), 'Closing Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
insert into public.facility_products (facility_id, name, kind, price_php, duration_days)
values ('fac_close', 'Day pass', 'PASS', 300, 1);
update public.facilities set app_booking = true where id = 'fac_close';
select tests.reset_actor();
insert into public.facility_staff (facility_id, user_id, role) values
  ('fac_close', '1b000000-0000-0000-0000-0000000000a2', 'ADMIN'),
  ('fac_close', '1b000000-0000-0000-0000-0000000000a3', 'STAFF');

select tests.ok(
  exists (select 1 from public.facilities_nearby(14.55, 121.02, 5) n where n.id = 'fac_close'),
  'an open venue is found nearby');

-- ------------------------------------------------------------------ leaving
select tests.act_as('1b000000-0000-0000-0000-0000000000a3');
select public.leave_team('fac_close');
select tests.throws(
  $$select public.leave_team('fac_close')$$, 'STAFF_NOT_FOUND', 'you cannot leave a team you are not on');
select tests.reset_actor();
select tests.ok(
  not exists (select 1 from public.facility_staff
               where facility_id = 'fac_close' and user_id = '1b000000-0000-0000-0000-0000000000a3'),
  'a team member takes themselves off the team');
select tests.act_as('1b000000-0000-0000-0000-0000000000a1');
select tests.throws(
  $$select public.leave_team('fac_close')$$, 'OWNER_CANNOT_LEAVE', 'the owner cannot leave their own business');
select tests.reset_actor();

-- ------------------------------------------------------------------ role changes
select tests.act_as('1b000000-0000-0000-0000-0000000000a1');
update public.facility_staff set role = 'COACH'
 where facility_id = 'fac_close' and user_id = '1b000000-0000-0000-0000-0000000000a2';
select tests.ok(
  (select role from public.facility_staff
    where facility_id = 'fac_close' and user_id = '1b000000-0000-0000-0000-0000000000a2') = 'COACH',
  'the owner changes a teammate''s role');
select tests.throws(
  $$update public.facility_staff set role = 'OWNER'
     where facility_id = 'fac_close' and user_id = '1b000000-0000-0000-0000-0000000000a2'$$,
  'row-level security', 'nobody is made owner by a role change');
update public.facility_staff set role = 'ADMIN'
 where facility_id = 'fac_close' and user_id = '1b000000-0000-0000-0000-0000000000a2';
select tests.reset_actor();

-- ------------------------------------------------------------------ closing
select tests.act_as('1b000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select public.close_facility('fac_close')$$, 'FORBIDDEN', 'an admin cannot close the business');
select tests.reset_actor();

select tests.act_as('1b000000-0000-0000-0000-0000000000a1');
select public.close_facility('fac_close');
select tests.ok(
  (select closed_at is not null and not sells_passes and not sells_memberships and not app_booking
     from public.facilities where id = 'fac_close'),
  'a closed business is marked closed and stops selling');
select tests.ok(
  not exists (select 1 from public.facility_products where facility_id = 'fac_close' and is_active),
  'its plans are switched off');
select tests.ok(
  (select count(*) from public.facility_products where facility_id = 'fac_close') = 1
  and (select count(*) from public.facility_staff where facility_id = 'fac_close') = 2,
  'nothing is deleted when a business closes');
select tests.ok(
  not exists (select 1 from public.facilities_nearby(14.55, 121.02, 5) n where n.id = 'fac_close'),
  'a closed venue is not found nearby');
select tests.reset_actor();

select tests.act_as('1b000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select public.reopen_facility('fac_close')$$, 'FORBIDDEN', 'an admin cannot reopen it');
select tests.reset_actor();
select tests.act_as('1b000000-0000-0000-0000-0000000000a1');
select public.reopen_facility('fac_close');
select tests.ok(
  (select closed_at is null and not sells_passes from public.facilities where id = 'fac_close'),
  'the owner reopens it; selling stays off until switched back on');
select tests.reset_actor();

-- ------------------------------------------------------------------ demo workspaces
select tests.act_as_service();
select public.admin_set_payments_mode('sandbox');
select tests.reset_actor();
select tests.act_as('1b000000-0000-0000-0000-0000000000a4');
select public.create_demo_venue();
select tests.ok(
  (select count(*) from public.facility_staff where user_id = auth.uid()) = 4, 'the demo gives four workspaces');
select tests.ok(public.remove_demo_workspaces() = 4, 'removing the demo takes all four away');
select tests.ok(
  (select count(*) from public.facility_staff where user_id = auth.uid()) = 0,
  'the account no longer belongs to any demo workspace');
select tests.reset_actor();
select tests.ok(
  (select count(*) from public.facilities
    where owner_id = '1b000000-0000-0000-0000-0000000000a4' and closed_at is not null) = 4,
  'the demo workspaces are closed, not deleted');
select tests.act_as('1b000000-0000-0000-0000-0000000000a4');
select public.create_demo_venue();
select tests.ok(
  (select count(*) from public.facility_staff where user_id = auth.uid() and role = 'OWNER') = 4
  and not exists (select 1 from public.facilities where owner_id = auth.uid() and closed_at is not null),
  'opening the demo again brings the same four back');
select tests.reset_actor();

-- A real business is untouched by removing the demo.
select tests.act_as('1b000000-0000-0000-0000-0000000000a1');
select tests.ok(public.remove_demo_workspaces() = 0, 'removing the demo does nothing to an account without one');
select tests.ok(
  (select closed_at is null from public.facilities where id = 'fac_close'), 'and never closes a real business');
select tests.reset_actor();

select tests.act_as_anon();
select tests.throws(
  $$select public.close_facility('fac_close')$$, 'permission denied', 'signed-out visitors cannot close anything');
select tests.reset_actor();

rollback;
