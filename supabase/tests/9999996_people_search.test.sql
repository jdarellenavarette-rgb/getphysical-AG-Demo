\set ON_ERROR_STOP on
begin;

select tests.create_user('98000000-0000-0000-0000-0000000000a1', 'Searcher Sam');
select tests.create_user('98000000-0000-0000-0000-0000000000a2', 'Maria Santos');
select tests.create_user('98000000-0000-0000-0000-0000000000a3', 'Marco Reyes');
select tests.create_user('98000000-0000-0000-0000-0000000000a4', 'Gone Maria');
update public.profiles set username = 'mariaruns' where id = '98000000-0000-0000-0000-0000000000a2';
update public.profiles set username = 'marcolifts', is_private = true where id = '98000000-0000-0000-0000-0000000000a3';
update public.profiles set soft_deleted_at = now() where id = '98000000-0000-0000-0000-0000000000a4';

select tests.act_as('98000000-0000-0000-0000-0000000000a1');
insert into public.follows (follower_id, followee_id, status)
values (auth.uid(), '98000000-0000-0000-0000-0000000000a3', 'PENDING');

select tests.ok(
  (select array_agg(name order by name) = array['Marco Reyes', 'Maria Santos'] from public.search_people('mar')),
  'people are found by the start of their name or username; deleted accounts never are');
select tests.ok(
  (select name = 'Maria Santos' from public.search_people('@mariaruns') limit 1),
  'an exact @username comes first');
select tests.ok(
  (select is_private and follow_status = 'PENDING' from public.search_people('marco')),
  'a result says whether the profile is private and whether a follow request is waiting');
select tests.ok((select count(*) = 0 from public.search_people('m')), 'one letter is not enough to search');
select tests.ok((select count(*) = 0 from public.search_people('sam')), 'nobody finds themselves');
select tests.ok((select count(*) = 0 from public.search_people('%')), 'a typed % matches only a %');
select tests.reset_actor();

select tests.act_as_anon();
select tests.throws($$select * from public.search_people('maria')$$, 'permission denied',
  'signed-out visitors cannot search people');
select tests.reset_actor();

rollback;
