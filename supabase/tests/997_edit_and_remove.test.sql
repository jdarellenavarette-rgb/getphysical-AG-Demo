\set ON_ERROR_STOP on
begin;

select tests.create_user('1a000000-0000-0000-0000-0000000000a1', 'Owner Olive');
select tests.create_user('1a000000-0000-0000-0000-0000000000a2', 'Desk Dan');
select tests.create_user('1a000000-0000-0000-0000-0000000000a3', 'Cleo Client');
select tests.create_user('1a000000-0000-0000-0000-0000000000a4', 'Sam Stranger');

select tests.act_as('1a000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind)
values ('fac_edit', auth.uid(), 'Edit Club', 'COMMUNITY', 'Sports club', 'CLUB');
select tests.reset_actor();
insert into public.facility_staff (facility_id, user_id, role)
values ('fac_edit', '1a000000-0000-0000-0000-0000000000a2', 'STAFF');
insert into public.facility_spaces (id, facility_id, name) values
  ('1a000000-0000-0000-0000-00000000c001', 'fac_edit', 'Used Court'),
  ('1a000000-0000-0000-0000-00000000c002', 'fac_edit', 'Typo Cuort'),
  ('1a000000-0000-0000-0000-00000000c003', 'fac_edit', 'Whole Hall');
insert into public.facility_spaces (id, facility_id, parent_id, name) values
  ('1a000000-0000-0000-0000-00000000c004', 'fac_edit', '1a000000-0000-0000-0000-00000000c003', 'Hall Half A');
insert into public.space_bookings (facility_id, space_id, booked_for, starts_at, ends_at, status) values
  ('fac_edit', '1a000000-0000-0000-0000-00000000c001', 'Old booking', now() - interval '3 days', now() - interval '3 days' + interval '1 hour', 'CANCELLED'),
  ('fac_edit', '1a000000-0000-0000-0000-00000000c004', 'Half booking', now() + interval '3 days', now() + interval '3 days 1 hour', 'CONFIRMED');

-- ------------------------------------------------------------------ courts
select tests.act_as('1a000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$select public.delete_court('1a000000-0000-0000-0000-00000000c002')$$, 'FORBIDDEN',
  'front-desk staff cannot delete a court');
select tests.reset_actor();

select tests.act_as('1a000000-0000-0000-0000-0000000000a4');
select tests.throws(
  $$select public.delete_court('1a000000-0000-0000-0000-00000000c002')$$, 'FORBIDDEN',
  'an outsider cannot delete a court');
select tests.reset_actor();

select tests.act_as('1a000000-0000-0000-0000-0000000000a1');
update public.facility_spaces set name = 'Typo Court' where id = '1a000000-0000-0000-0000-00000000c002';
select tests.ok(
  (select name from public.facility_spaces where id = '1a000000-0000-0000-0000-00000000c002') = 'Typo Court',
  'a court can be renamed');
select public.delete_court('1a000000-0000-0000-0000-00000000c002');
select tests.ok(
  not exists (select 1 from public.facility_spaces where id = '1a000000-0000-0000-0000-00000000c002'),
  'a court that was never booked can be deleted');
select tests.throws(
  $$select public.delete_court('1a000000-0000-0000-0000-00000000c001')$$, 'COURT_HAS_BOOKINGS',
  'a court with any booking, even a cancelled one, is kept');
select tests.throws(
  $$select public.delete_court('1a000000-0000-0000-0000-00000000c003')$$, 'COURT_HAS_BOOKINGS',
  'a court whose part has bookings is kept');
select tests.ok(
  (select count(*) from public.space_bookings where facility_id = 'fac_edit') = 2,
  'no booking was lost');

-- ------------------------------------------------------------------ plans
insert into public.facility_products (id, facility_id, name, kind, price_php, duration_days)
values ('1a000000-0000-0000-0000-00000000d001', 'fac_edit', 'Mistake Pass', 'PASS', 100, 1);
select tests.reset_actor();
select tests.act_as('1a000000-0000-0000-0000-0000000000a2');
delete from public.facility_products where id = '1a000000-0000-0000-0000-00000000d001';
select tests.reset_actor();
select tests.ok(
  exists (select 1 from public.facility_products where id = '1a000000-0000-0000-0000-00000000d001'),
  'front-desk staff cannot delete a plan');
select tests.act_as('1a000000-0000-0000-0000-0000000000a1');
delete from public.facility_products where id = '1a000000-0000-0000-0000-00000000d001';
select tests.ok(
  not exists (select 1 from public.facility_products where id = '1a000000-0000-0000-0000-00000000d001'),
  'an admin deletes a plan nobody has bought');
select public.create_standard_product('fac_edit', 'DAY_PASS', 300);
delete from public.facility_products where facility_id = 'fac_edit' and legacy_sku = 'DAY_PASS';
select tests.ok(
  exists (select 1 from public.facility_products where facility_id = 'fac_edit' and legacy_sku = 'DAY_PASS'),
  'a standard plan is switched off, never deleted');
select tests.reset_actor();

-- ------------------------------------------------------------------ contacts
insert into public.facility_imported_members (id, facility_id, full_name, phone)
values ('1a000000-0000-0000-0000-00000000e001', 'fac_edit', 'Jhon Cruz', '0917');
select tests.act_as('1a000000-0000-0000-0000-0000000000a2');
update public.facility_imported_members set full_name = 'John Cruz', email = 'john@example.test'
 where id = '1a000000-0000-0000-0000-00000000e001';
select tests.ok(
  (select full_name from public.facility_imported_members where id = '1a000000-0000-0000-0000-00000000e001') = 'John Cruz',
  'staff correct a contact''s details');
select tests.throws(
  $$update public.facility_imported_members set facility_id = 'fac_other' where id = '1a000000-0000-0000-0000-00000000e001'$$,
  'permission denied', 'a contact cannot be moved to another business');
select tests.reset_actor();
select tests.act_as('1a000000-0000-0000-0000-0000000000a4');
update public.facility_imported_members set full_name = 'Hacked' where id = '1a000000-0000-0000-0000-00000000e001';
select tests.reset_actor();
select tests.ok(
  (select full_name from public.facility_imported_members where id = '1a000000-0000-0000-0000-00000000e001') = 'John Cruz',
  'an outsider cannot change a contact');

-- ------------------------------------------------------------------ packs
insert into public.coach_clients (coach_id, client_id, status, invited_by)
values ('1a000000-0000-0000-0000-0000000000a1', '1a000000-0000-0000-0000-0000000000a3', 'ACTIVE', '1a000000-0000-0000-0000-0000000000a1');
select tests.act_as('1a000000-0000-0000-0000-0000000000a1');
insert into public.coach_packs (client_id, name, sessions_total, price_php)
values ('1a000000-0000-0000-0000-0000000000a3', 'Ten pack', 10, 5000),
       ('1a000000-0000-0000-0000-0000000000a3', 'Wrong pack', 5, 100);
insert into public.coach_sessions (pack_id) select id from public.coach_packs where name = 'Ten pack';
insert into public.coach_sessions (pack_id) select id from public.coach_packs where name = 'Ten pack';
update public.coach_packs set name = '12 pack', sessions_total = 12, price_php = 6000 where name = 'Ten pack';
select tests.ok(
  (select sessions_total from public.coach_packs where name = '12 pack') = 12, 'a coach edits a pack');
select tests.throws(
  $$update public.coach_packs set sessions_total = 1 where name = '12 pack'$$, 'PACK_SMALLER_THAN_USED',
  'a pack cannot shrink below the sessions already held');
select tests.throws(
  $$delete from public.coach_packs where name = '12 pack'$$, 'PACK_IN_USE',
  'a pack with sessions held cannot be deleted');
delete from public.coach_packs where name = 'Wrong pack';
select tests.ok(
  not exists (select 1 from public.coach_packs where name = 'Wrong pack'), 'an unused pack can be deleted');
select tests.reset_actor();
select tests.act_as('1a000000-0000-0000-0000-0000000000a3');
update public.coach_packs set price_php = 1 where name = '12 pack';
delete from public.coach_packs where name = '12 pack';
select tests.reset_actor();
select tests.ok(
  (select price_php from public.coach_packs where name = '12 pack') = 6000, 'a client cannot change or delete their pack');

-- ------------------------------------------------------------------ classes
select tests.act_as('1a000000-0000-0000-0000-0000000000a2');
insert into public.class_sessions (facility_id, title, starts_at, ends_at, capacity)
values ('fac_edit', 'Yoga', now() + interval '2 days', now() + interval '2 days 1 hour', 3);
select public.staff_book_class((select id from public.class_sessions where title = 'Yoga'), 'Walk-in one');
select public.staff_book_class((select id from public.class_sessions where title = 'Yoga'), 'Walk-in two');
update public.class_sessions set title = 'Morning Yoga', capacity = 2 where title = 'Yoga';
select tests.ok(
  (select capacity from public.class_sessions where title = 'Morning Yoga') = 2, 'staff edit a class');
select tests.throws(
  $$update public.class_sessions set capacity = 1 where title = 'Morning Yoga'$$, 'CLASS_CAPACITY_BELOW_BOOKED',
  'a class cannot hold fewer people than are booked');
select tests.reset_actor();

rollback;
