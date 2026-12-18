\set ON_ERROR_STOP on
begin;

select tests.create_user('93000000-0000-0000-0000-0000000000a1', 'Owner Odo');

select tests.act_as('93000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_fix', auth.uid(), 'Fix Courts', 'COMMERCIAL', 'Pickleball', 'GYM', 14.55, 121.02);

-- ------------------------------------------------- a reversal after the shift closed
insert into public.desk_shifts (facility_id, opening_float) values ('fac_fix', 1000);
insert into public.desk_payments (facility_id, amount_php, method, kind, ref_id, payer_name)
values ('fac_fix', 300, 'CASH', 'OTHER', '93000000-0000-0000-0000-00000000f001', 'Walk-in');
select tests.throws(
  $$insert into public.desk_payments (facility_id, amount_php, method, kind, ref_id, payer_name)
    values ('fac_fix', 300, 'CASH', 'OTHER', '93000000-0000-0000-0000-00000000f001', 'Walk-in')$$,
  'DUPLICATE_PAYMENT', 'the same payment recorded twice in a row is refused');
select public.close_desk_shift((select id from public.desk_shifts where facility_id = 'fac_fix'), 1300);
insert into public.desk_shifts (facility_id, opening_float) values ('fac_fix', 500);
select public.reverse_desk_payment((select id from public.desk_payments where facility_id = 'fac_fix' and reverses is null));
select tests.ok(
  (select d.shift_id = s.id from public.desk_payments d
     join public.desk_shifts s on s.facility_id = 'fac_fix' and s.closed_at is null
    where d.reverses is not null),
  'a reversal after the shift closed goes into the open shift, where the money leaves the drawer');

-- ------------------------------------------------- court price across the start of peak hours
select tests.reset_actor();
update public.facilities set peak_start_hour = 17, peak_end_hour = 22 where id = 'fac_fix';
insert into public.facility_spaces (id, facility_id, name, rate_php, peak_rate_php)
values ('93000000-0000-0000-0000-00000000c001', 'fac_fix', 'Court 1', 400, 600);
insert into public.space_bookings (facility_id, space_id, booked_for, starts_at, ends_at)
values ('fac_fix', '93000000-0000-0000-0000-00000000c001', 'Two hours',
        '2026-12-20 16:00:00+08', '2026-12-20 18:00:00+08');
select tests.ok(
  (select price_php = 1000 from public.space_bookings where booked_for = 'Two hours'),
  '4–6 PM with peak from 5 PM is one hour at each rate');

rollback;
