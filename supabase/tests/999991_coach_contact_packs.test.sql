\set ON_ERROR_STOP on
begin;

select tests.create_user('94000000-0000-0000-0000-0000000000a1', 'Coach Cora');
select tests.create_user('94000000-0000-0000-0000-0000000000a2', 'Other Coach Oli');

select tests.act_as('94000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_coach', auth.uid(), 'Cora Coaching', 'COMMUNITY', 'Strength', 'COACH', 14.55, 121.02);
select tests.reset_actor();
insert into public.facility_imported_members (id, facility_id, full_name, phone)
values ('94000000-0000-0000-0000-00000000c001', 'fac_coach', 'Phone Client Pia', '+639170000001'),
       ('94000000-0000-0000-0000-00000000c002', 'fac_coach', 'Phone Client Paz', '+639170000002'),
       ('94000000-0000-0000-0000-00000000c003', 'fac_coach', 'Phone Client Pol', '+639170000003'),
       ('94000000-0000-0000-0000-00000000c004', 'fac_coach', 'Phone Client Pat', '+639170000004');
select tests.act_as('94000000-0000-0000-0000-0000000000a1');

insert into public.coach_packs (contact_id, facility_id, name, sessions_total, price_php)
values ('94000000-0000-0000-0000-00000000c001', 'fac_coach', '10 sessions', 10, 5000);
insert into public.coach_sessions (pack_id) select id from public.coach_packs;
select tests.ok(
  (select count(*) = 1 from public.coach_sessions s join public.coach_packs p on p.id = s.pack_id
    where p.contact_id = '94000000-0000-0000-0000-00000000c001'),
  'a coach sells a pack to a client without the app and logs a session');

insert into public.coach_packs (contact_id, facility_id, name, sessions_total)
values ('94000000-0000-0000-0000-00000000c001', 'fac_coach', 'Top-up', 5),
       ('94000000-0000-0000-0000-00000000c002', 'fac_coach', '5 sessions', 5),
       ('94000000-0000-0000-0000-00000000c003', 'fac_coach', '5 sessions', 5);
select tests.throws(
  $$insert into public.coach_packs (contact_id, facility_id, name, sessions_total)
    values ('94000000-0000-0000-0000-00000000c004', 'fac_coach', '5 sessions', 5)$$,
  'COACH_FREE_CLIENT_CAP_REACHED', 'clients without the app count toward the free plan''s 3 clients');

-- Three clients without the app fill the free plan; an app client is refused too.
select tests.reset_actor();
select tests.throws(
  $$insert into public.coach_clients (coach_id, client_id, status, invited_by)
    values ('94000000-0000-0000-0000-0000000000a1', '94000000-0000-0000-0000-0000000000a2', 'ACTIVE',
            '94000000-0000-0000-0000-0000000000a2')$$,
  'COACH_FREE_CLIENT_CAP_REACHED', 'and an app client is counted with them');
select tests.throws(
  $$delete from public.facility_imported_members where id = '94000000-0000-0000-0000-00000000c001'$$,
  'foreign key', 'a contact with packs is not deleted from under them');

select tests.act_as('94000000-0000-0000-0000-0000000000a2');
select tests.throws(
  $$insert into public.coach_packs (contact_id, facility_id, name, sessions_total)
    values ('94000000-0000-0000-0000-00000000c004', 'fac_coach', 'Poached', 5)$$,
  'CONTACT_NOT_FOUND', 'another coach cannot sell to this business''s contacts');

rollback;
