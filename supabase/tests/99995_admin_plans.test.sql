\set ON_ERROR_STOP on
begin;

select tests.create_user('8f000000-0000-0000-0000-0000000000a1', 'Team Tess');
select tests.create_user('8f000000-0000-0000-0000-0000000000a2', 'Club Owner Cy');
select tests.create_user('8f000000-0000-0000-0000-0000000000a3', 'Coach Cam');
update public.profiles set username = 'coach_cam' where id = '8f000000-0000-0000-0000-0000000000a3';
insert into private.platform_admins (user_id) values ('8f000000-0000-0000-0000-0000000000a1');

select tests.act_as('8f000000-0000-0000-0000-0000000000a2');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_club_pro', auth.uid(), 'Growing Club', 'COMMUNITY', 'Pickleball', 'CLUB', 14.55, 121.02);
select tests.throws($$select public.admin_set_business_plan('fac_club_pro', 'PRO')$$, 'FORBIDDEN',
  'an owner cannot move their own business to PRO');
select tests.throws($$select * from public.admin_list_businesses()$$, 'FORBIDDEN',
  'nor list other businesses');

select tests.act_as('8f000000-0000-0000-0000-0000000000a1');
select tests.ok((select count(*) = 1 from public.admin_list_businesses('Growing')),
  'the GetPhysical team finds a business by name');
select public.admin_set_business_plan('fac_club_pro', 'PRO');
select public.admin_set_coach_plan('@coach_cam', 'PRO');
select tests.reset_actor();
select tests.ok((select plan = 'PRO' from public.facilities where id = 'fac_club_pro'),
  'and moves it to PRO');
select tests.ok((select coach_plan = 'PRO' from public.profiles where id = '8f000000-0000-0000-0000-0000000000a3'),
  'and a coach, by username');

rollback;
