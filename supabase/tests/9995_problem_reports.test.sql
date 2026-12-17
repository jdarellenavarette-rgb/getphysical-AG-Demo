\set ON_ERROR_STOP on
begin;

select tests.create_user('4c000000-0000-0000-0000-0000000000a1', 'Owner Ola');
select tests.create_user('4c000000-0000-0000-0000-0000000000a2', 'Member Max');
select tests.create_user('4c000000-0000-0000-0000-0000000000a3', 'Team Tess');
update auth.users set email = 'max@example.com' where id = '4c000000-0000-0000-0000-0000000000a2';
insert into private.platform_admins (user_id) values ('4c000000-0000-0000-0000-0000000000a3');

select tests.act_as('4c000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_rep', auth.uid(), 'Report Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);

-- ------------------------------------------------- sending
select tests.act_as_anon();
select tests.throws($$select public.submit_problem_report('APP', 'BUG', 'Crashes on open')$$,
  '%', 'a signed-out visitor cannot send a report');

select tests.act_as('4c000000-0000-0000-0000-0000000000a2');
select tests.ok(
  public.submit_problem_report('APP', 'BUG', '  The map is blank on my phone  ', null, true,
    '{"platform": "ios", "app_version": "1.0.0", "token": "secret", "page": 7}'::jsonb) > 0,
  'a member sends a report from the app');
select tests.ok(
  public.submit_problem_report('APP', 'BUSINESS', 'Wrong opening hours shown', 'fac_rep', false) > 0,
  'a member can say which business a report is about');
select tests.throws($$select public.submit_problem_report('SUITE', 'BUG', 'Not my business', 'fac_rep')$$,
  '%FORBIDDEN%', 'only its team can send a report from a business''s suite');
select tests.throws($$select public.submit_problem_report('APP', 'BUG', 'hi')$$,
  '%', 'a message needs a few words');
select tests.throws($$select public.submit_problem_report('APP', 'SPAM', 'Not a real topic at all')$$,
  '%', 'only known topics are accepted');
select tests.throws($$select count(*) from public.problem_reports$$,
  '%permission denied%', 'nobody reads the reports table directly');
select tests.throws($$select * from public.problem_report_inbox()$$,
  '%FORBIDDEN%', 'a member cannot read the inbox');

select tests.act_as('4c000000-0000-0000-0000-0000000000a1');
select tests.ok(public.submit_problem_report('SUITE', 'PAYMENT', 'Payout page will not load', 'fac_rep') > 0,
  'an owner sends a report from their business''s suite');

-- ------------------------------------------------- the limit
select tests.act_as('4c000000-0000-0000-0000-0000000000a2');
select public.submit_problem_report('APP', 'IDEA', 'Idea number ' || n) from generate_series(1, 8) n;
select tests.throws($$select public.submit_problem_report('APP', 'IDEA', 'One idea too many')$$,
  '%RATE_LIMITED%', 'the eleventh report in an hour is refused');

-- ------------------------------------------------- reading
select tests.act_as('4c000000-0000-0000-0000-0000000000a3');
select tests.ok(public.is_platform_admin(), 'the GetPhysical team is recognised');
select tests.ok((select count(*) = 11 from public.problem_report_inbox(null, null, 100)),
  'the team sees every report');
select tests.ok(
  (select context = '{"platform": "ios", "app_version": "1.0.0"}'::jsonb
          and message = 'The map is blank on my phone' and reporter_email = 'max@example.com'
          and reporter_name = 'Member Max'
     from public.problem_report_inbox() where topic = 'BUG'),
  'a report keeps only known context, trims the message and shows how to reply');
select tests.ok(
  (select reporter_email is null and facility_name = 'Report Gym'
     from public.problem_report_inbox() where topic = 'BUSINESS'),
  'the address is hidden when the reporter asked not to be contacted');
select tests.ok(
  (select array_agg(source order by id) = array['APP', 'APP', 'SUITE']
     from (select * from public.problem_report_inbox() order by id limit 3) r),
  'each report says where it came from');

select public.set_problem_report_status(
  (select id from public.problem_report_inbox() where topic = 'PAYMENT'), 'RESOLVED');
select tests.ok(
  (select count(*) = 1 from public.problem_report_inbox('RESOLVED')),
  'a resolved report can be filtered');
select tests.ok(
  (select handled_at is not null from public.problem_report_inbox('RESOLVED')),
  'resolving records when');

select tests.act_as('4c000000-0000-0000-0000-0000000000a1');
select tests.throws($$select public.set_problem_report_status(1, 'RESOLVED')$$,
  '%FORBIDDEN%', 'a business owner cannot change a report');

rollback;
