\set ON_ERROR_STOP on
begin;

select tests.create_user('8e000000-0000-0000-0000-0000000000a1', 'Owner Ona');
select tests.create_user('8e000000-0000-0000-0000-0000000000a2', 'Desk Dan');
select tests.create_user('8e000000-0000-0000-0000-0000000000a3', 'Dead Phone Dina');
select tests.create_user('8e000000-0000-0000-0000-0000000000a4', 'No Pass Nico');

select tests.act_as('8e000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_hand', auth.uid(), 'Hand Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select public.grant_complimentary_pass('fac_hand', '8e000000-0000-0000-0000-0000000000a3', 30);
select tests.reset_actor();
select tests.seat('fac_hand', '8e000000-0000-0000-0000-0000000000a2', 'STAFF');

select tests.act_as('8e000000-0000-0000-0000-0000000000a2');
select public.manual_check_in('fac_hand', '8e000000-0000-0000-0000-0000000000a3');
select tests.ok(
  (select count(*) = 1 and bool_and(status = 'GRANTED' and reason = 'MANUAL'
          and scanned_by = '8e000000-0000-0000-0000-0000000000a2')
     from public.access_scans where facility_id = 'fac_hand'),
  'the desk checks in a member with a valid pass, recorded as manual and by whom');
select tests.ok(
  (select (public.manual_check_in('fac_hand', '8e000000-0000-0000-0000-0000000000a3') ->> 'already')::boolean)
  and (select count(*) = 1 from public.access_scans where facility_id = 'fac_hand'),
  'pressing twice checks them in once');
select tests.throws(
  $$select public.manual_check_in('fac_hand', '8e000000-0000-0000-0000-0000000000a4')$$,
  'NO_VALID_PASS', 'someone without a valid pass is not let in by hand');

select tests.act_as('8e000000-0000-0000-0000-0000000000a4');
select tests.throws(
  $$select public.manual_check_in('fac_hand', '8e000000-0000-0000-0000-0000000000a3')$$,
  'FORBIDDEN', 'only the business''s team can check people in');

rollback;
