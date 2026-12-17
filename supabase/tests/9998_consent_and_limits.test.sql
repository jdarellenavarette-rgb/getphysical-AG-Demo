\set ON_ERROR_STOP on
begin;

select tests.create_user('7f000000-0000-0000-0000-0000000000a1', 'Honest Owner');
select tests.create_user('7f000000-0000-0000-0000-0000000000a2', 'Snoop Owner');
select tests.create_user('7f000000-0000-0000-0000-0000000000a3', 'Coach Kai');
select tests.create_user('7f000000-0000-0000-0000-0000000000a4', 'Kai Client Private');
select tests.create_user('7f000000-0000-0000-0000-0000000000a5', 'Walk In');
update auth.users set email = 'private.client@example.test' where id = '7f000000-0000-0000-0000-0000000000a4';
update public.profiles set username = 'coach_kai' where id = '7f000000-0000-0000-0000-0000000000a3';
update public.profiles set username = 'walk_in' where id = '7f000000-0000-0000-0000-0000000000a5';
update public.profiles set username = 'kai_client' where id = '7f000000-0000-0000-0000-0000000000a4';

-- Coach Kai coaches a client privately, through no business.
select tests.reset_actor();
insert into public.coach_clients (coach_id, client_id, status, invited_by)
values ('7f000000-0000-0000-0000-0000000000a3', '7f000000-0000-0000-0000-0000000000a4', 'ACTIVE',
        '7f000000-0000-0000-0000-0000000000a4');

select tests.act_as('7f000000-0000-0000-0000-0000000000a2');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_snoop', auth.uid(), 'Snoop Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);

-- ------------------------------------------------- nobody is put anywhere without agreeing
select tests.throws(
  $$insert into public.facility_memberships (facility_id, user_id, source, status)
    values ('fac_snoop', '7f000000-0000-0000-0000-0000000000a4', 'STAFF_ADDED', 'ACTIVE')$$,
  'row-level security', 'a business cannot put arbitrary accounts on its member list');
select tests.throws(
  $$insert into public.facility_staff (facility_id, user_id, role)
    values ('fac_snoop', '7f000000-0000-0000-0000-0000000000a3', 'COACH')$$,
  'permission denied', 'nor on its team');
select public.add_facility_staff('fac_snoop', 'coach_kai', 'COACH');
select tests.ok(not exists (select 1 from public.facility_staff where facility_id = 'fac_snoop'
                             and user_id = '7f000000-0000-0000-0000-0000000000a3'),
  'a coach invited to a team is not on it until they accept');

-- ------------------------------------------------- a coach's private clients stay private
select tests.join_team('7f000000-0000-0000-0000-0000000000a3');
select tests.act_as('7f000000-0000-0000-0000-0000000000a2');
select tests.ok((select count(*) = 0 from public.business_coach_roster('fac_snoop')),
  'even with the coach on its team, a business does not see clients who have no tie to it');
select tests.act_as('7f000000-0000-0000-0000-0000000000a3');
select tests.ok((select count(*) = 1 from public.business_coach_roster('fac_snoop')),
  'the coach still sees their own clients there');

-- ------------------------------------------------- an email on a record does not reveal an account
select tests.act_as('7f000000-0000-0000-0000-0000000000a2');
select public.add_member_by_username('fac_snoop', 'kai_client');
select public.import_facility_members('fac_snoop', '[{"full_name":"Guess","email":"private.client@example.test"}]'::jsonb);
select tests.ok(
  (select user_id is null from public.facility_imported_members where facility_id = 'fac_snoop'),
  'a record is not joined to an account just because the business put that account on its list');
select tests.ok(
  public.invite_facility_staff('fac_snoop', 'private.client@example.test', 'STAFF') ->> 'status' = 'INVITED'
  and public.invite_facility_staff('fac_snoop', 'nobody.at.all@example.test', 'STAFF') ->> 'status' = 'INVITED',
  'an invitation answers the same whether or not the address has an account');

-- ------------------------------------------------- adding at the desk
select tests.ok(public.add_member_by_username('fac_snoop', '@walk_in') ->> 'result' = 'ADDED', 'staff add a member by username');
select tests.ok(public.add_member_by_username('fac_snoop', 'walk_in') ->> 'result' = 'ALREADY', 'adding them again changes nothing');
select tests.throws($$select public.add_member_by_username('fac_snoop', 'nobody_here')$$, 'USER_NOT_FOUND',
  'an unknown username is reported');
select tests.act_as('7f000000-0000-0000-0000-0000000000a5');
select tests.throws($$select public.add_member_by_username('fac_snoop', 'kai_client')$$, 'FORBIDDEN',
  'only the business''s team adds members');

-- ------------------------------------------------- privacy
select tests.throws($$select home_location from public.profiles limit 1$$, 'permission denied',
  'nobody reads another person''s location');

-- ------------------------------------------------- records stay as written
select tests.act_as('7f000000-0000-0000-0000-0000000000a2');
insert into public.desk_payments (facility_id, amount_php, method, kind, payer_name)
values ('fac_snoop', 100, 'CASH', 'OTHER', 'Walk In');
select tests.reset_actor();
select tests.throws($$update public.desk_payments set amount_php = 1 where facility_id = 'fac_snoop'$$,
  'RECORD_IS_APPEND_ONLY', 'not even the database owner can change a desk payment');

-- ------------------------------------------------- events and reserved ids
select public.admin_grant_role('7f000000-0000-0000-0000-0000000000a5', 'organizer');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_honest', '7f000000-0000-0000-0000-0000000000a1', 'Honest Club', 'COMMUNITY', 'Courts', 'CLUB', 14.5, 121.0);
select tests.act_as('7f000000-0000-0000-0000-0000000000a5');
select tests.throws(
  $$insert into public.events (organizer_id, facility_id, title, starts_at)
    values (auth.uid(), 'fac_honest', 'Fake event', now() + interval '1 day')$$,
  'row-level security', 'an organizer cannot put an event under a business they do not work at');
select tests.throws(
  $$insert into public.facilities (id, owner_id, name, registry_type) values ('demo_takeover', auth.uid(), 'X', 'COMMERCIAL')$$,
  'RESERVED_BUSINESS_ID', 'sample workspace ids are reserved');

-- ------------------------------------------------- limits
select tests.throws(
  $$insert into public.facilities (owner_id, name, registry_type, category)
    select auth.uid(), 'Spam ' || n, 'COMMUNITY', 'Sports club' from generate_series(1, 6) n$$,
  'RATE_LIMITED', 'an account can open at most five businesses a day');

rollback;
