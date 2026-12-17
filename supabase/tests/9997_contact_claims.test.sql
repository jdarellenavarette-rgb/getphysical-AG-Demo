\set ON_ERROR_STOP on
begin;

select tests.create_user('6e000000-0000-0000-0000-0000000000a1', 'Owner Ona');
select tests.create_user('6e000000-0000-0000-0000-0000000000a2', 'Jo Rivera');
select tests.create_user('6e000000-0000-0000-0000-0000000000a3', 'Sam Cruz');
select tests.create_user('6e000000-0000-0000-0000-0000000000a4', 'Desk Dina');
update auth.users set email = 'jo@example.com' where id = '6e000000-0000-0000-0000-0000000000a2';
update auth.users set email = 'sam@example.com' where id = '6e000000-0000-0000-0000-0000000000a3';
update public.profiles set username = 'desk_dina' where id = '6e000000-0000-0000-0000-0000000000a4';

select tests.act_as('6e000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_claim', auth.uid(), 'Claim Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02),
       ('fac_other', auth.uid(), 'Other Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select public.add_facility_staff('fac_claim', 'desk_dina', 'STAFF');
select tests.join_team('6e000000-0000-0000-0000-0000000000a4');
select tests.act_as('6e000000-0000-0000-0000-0000000000a1');
select tests.reset_actor();
insert into public.facility_imported_members (id, facility_id, full_name, email, phone, plan_name, notes)
values ('6e000000-0000-0000-0000-00000000c001', 'fac_claim', 'Jo Rivera', null, '0917 000 0001', 'Monthly', 'pays cash'),
       ('6e000000-0000-0000-0000-00000000c002', 'fac_claim', 'Samuel C.', 'SAM@example.com', null, null, null),
       ('6e000000-0000-0000-0000-00000000c003', 'fac_other', 'Jo Rivera', null, null, null, null),
       ('6e000000-0000-0000-0000-00000000c004', 'fac_claim', 'Somebody Else', 'else@example.com', null, null, null);

-- ------------------------------------------------- nothing before the person comes to the business
select tests.act_as('6e000000-0000-0000-0000-0000000000a2');
select tests.ok((select count(*) = 0 from public.my_contact_suggestions()),
  'a person is shown nothing about a business they have not come to');

-- Jo becomes a member of Claim Gym; Sam only books a court there, which links nothing by itself.
select tests.reset_actor();
insert into public.facility_memberships (facility_id, user_id, status, source)
values ('fac_claim', '6e000000-0000-0000-0000-0000000000a2', 'ACTIVE', 'STAFF_ADDED');
insert into public.facility_spaces (id, facility_id, name) values
  ('6e000000-0000-0000-0000-00000000d001', 'fac_claim', 'Court 1');
insert into public.space_bookings (facility_id, space_id, booked_for, user_id, starts_at, ends_at)
values ('fac_claim', '6e000000-0000-0000-0000-00000000d001', 'Sam Cruz', '6e000000-0000-0000-0000-0000000000a3',
        now() + interval '1 day', now() + interval '1 day 1 hour');

-- ------------------------------------------------- suggestions
select tests.act_as('6e000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select count(*) = 1 and bool_and(record_name = 'Jo Rivera' and facility_name = 'Claim Gym' and not links_at_once)
     from public.my_contact_suggestions()),
  'a record under the person''s exact name is suggested, at that business only, waiting for the business');
select tests.throws($$select count(*) from public.contact_claims$$, '%permission denied%',
  'claims are not read directly');
select tests.throws(
  $$select public.answer_contact_suggestion('6e000000-0000-0000-0000-00000000c004', true)$$,
  '%SUGGESTION_NOT_FOUND%', 'a record that was not suggested cannot be claimed');

select tests.act_as('6e000000-0000-0000-0000-0000000000a3');
select tests.ok(
  (select links_at_once and record_name = 'Samuel C.' from public.my_contact_suggestions()),
  'a record under the person''s email is suggested and links at once, whatever its name');
select tests.ok(public.answer_contact_suggestion('6e000000-0000-0000-0000-00000000c002', true) = 'LINKED',
  'confirming an email match links it');
select tests.reset_actor();
select tests.ok(
  (select user_id = '6e000000-0000-0000-0000-0000000000a3' from public.facility_imported_members
    where id = '6e000000-0000-0000-0000-00000000c002'),
  'the record now belongs to the account');

-- ------------------------------------------------- a name match goes to the business
select tests.act_as('6e000000-0000-0000-0000-0000000000a2');
select tests.ok(public.answer_contact_suggestion('6e000000-0000-0000-0000-00000000c001', true) = 'PENDING',
  'claiming a name match waits for the business');
select tests.ok((select count(*) = 0 from public.my_contact_suggestions()), 'an answered suggestion is not shown again');

select tests.act_as('6e000000-0000-0000-0000-0000000000a3');
select tests.throws($$select * from public.facility_contact_claims('fac_claim')$$, '%FORBIDDEN%',
  'a member cannot see the business''s claims');

select tests.act_as('6e000000-0000-0000-0000-0000000000a4');
select tests.ok(
  (select count(*) = 1 and bool_and(record_name = 'Jo Rivera' and record_phone = '0917 000 0001' and account_name = 'Jo Rivera')
     from public.facility_contact_claims('fac_claim')),
  'front-desk staff see who claims which record, with the record''s details to check against');
select public.decide_contact_claim(
  (select claim_id from public.facility_contact_claims('fac_claim')), true);
select tests.ok((select count(*) = 0 from public.facility_contact_claims('fac_claim')), 'a decided claim leaves the list');
select tests.reset_actor();
select tests.ok(
  (select user_id = '6e000000-0000-0000-0000-0000000000a2' from public.facility_imported_members
    where id = '6e000000-0000-0000-0000-00000000c001'),
  'confirming links the record to the account');
select tests.ok(
  (select status = 'CONFIRMED' and decided_by = '6e000000-0000-0000-0000-0000000000a4'
     from public.contact_claims where contact_id = '6e000000-0000-0000-0000-00000000c001'),
  'the claim records who confirmed it');

-- ------------------------------------------------- saying no, and turning a claim down
select tests.reset_actor();
insert into public.facility_imported_members (id, facility_id, full_name)
values ('6e000000-0000-0000-0000-00000000c005', 'fac_claim', 'Sam Cruz');
select tests.act_as('6e000000-0000-0000-0000-0000000000a3');
select tests.ok((select count(*) = 0 from public.my_contact_suggestions()),
  'a person with a record at a business is not offered a second one there');

select tests.reset_actor();
update public.facility_imported_members set user_id = null where id = '6e000000-0000-0000-0000-00000000c002';
select tests.act_as('6e000000-0000-0000-0000-0000000000a3');
select tests.ok(public.answer_contact_suggestion('6e000000-0000-0000-0000-00000000c005', false) = 'DISMISSED',
  '"not me" is accepted');
select tests.ok(
  (select count(*) = 0 from public.my_contact_suggestions() where contact_id = '6e000000-0000-0000-0000-00000000c005'),
  'and that record is not suggested again');

rollback;
