\set ON_ERROR_STOP on
begin;

select tests.create_user('8d000000-0000-0000-0000-0000000000a1', 'Owner Odi');
select tests.create_user('8d000000-0000-0000-0000-0000000000a2', 'Desk Dee');
select tests.create_user('8d000000-0000-0000-0000-0000000000a3', 'Member Mo');
select tests.create_user('8d000000-0000-0000-0000-0000000000a4', 'Stranger Sy');

select tests.act_as('8d000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_desk', auth.uid(), 'Desk Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
insert into public.facility_products (id, facility_id, name, kind, price_php, duration_days)
values ('8d000000-0000-0000-0000-00000000c001', 'fac_desk', 'Monthly', 'MEMBERSHIP', 1500, 30);
select tests.reset_actor();
select tests.seat('fac_desk', '8d000000-0000-0000-0000-0000000000a2', 'STAFF');

select tests.act_as('8d000000-0000-0000-0000-0000000000a2');
select public.sell_pass_at_desk('fac_desk', '8d000000-0000-0000-0000-0000000000a3',
  '8d000000-0000-0000-0000-00000000c001', 'CASH');
select tests.ok(
  (select count(*) = 1 and min(valid_until) between now() + interval '29 days' and now() + interval '31 days'
     from public.passes where owner_id = '8d000000-0000-0000-0000-0000000000a3'),
  'the front desk sells a monthly pass and the member gets it');
select tests.ok(
  (select amount_php = 1500 and kind = 'PASS' and method = 'CASH'
          and ref_id = (select id from public.passes where owner_id = '8d000000-0000-0000-0000-0000000000a3')
     from public.desk_payments where facility_id = 'fac_desk'),
  'the payment is recorded with the pass it paid for');
select tests.ok(
  (select status = 'ACTIVE' and source = 'PURCHASE' from public.facility_memberships
    where facility_id = 'fac_desk' and user_id = '8d000000-0000-0000-0000-0000000000a3'),
  'the member is an active member who bought a pass');

-- Paying again early adds the month to the end of the current one.
select public.sell_pass_at_desk('fac_desk', '8d000000-0000-0000-0000-0000000000a3',
  '8d000000-0000-0000-0000-00000000c001', 'EWALLET');
select tests.ok(
  (select count(*) = 1 and min(valid_until) between now() + interval '59 days' and now() + interval '61 days'
     from public.passes where owner_id = '8d000000-0000-0000-0000-0000000000a3'),
  'renewing early extends the pass from its end date, without losing days');
select tests.ok(
  (select count(*) = 1 from public.desk_totals('fac_desk', now() - interval '1 day') where total_php = 3000),
  'the desk totals count every sale in the period');

select tests.act_as('8d000000-0000-0000-0000-0000000000a4');
select tests.throws(
  $$select public.sell_pass_at_desk('fac_desk', '8d000000-0000-0000-0000-0000000000a4',
      '8d000000-0000-0000-0000-00000000c001', 'CASH')$$,
  'FORBIDDEN', 'only the business''s team can sell at its desk');
select tests.throws($$select * from public.desk_totals('fac_desk', now() - interval '1 day')$$,
  'FORBIDDEN', 'and only they see its desk totals');

rollback;
