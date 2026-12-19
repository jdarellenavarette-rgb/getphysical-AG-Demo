\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000d1', 'Gina Owner');
select tests.create_user('99000000-0000-0000-0000-0000000000d2', 'Maria Santos');
select tests.create_user('99000000-0000-0000-0000-0000000000d3', 'Carlo Booker');
select tests.create_user('99000000-0000-0000-0000-0000000000d4', 'Stranger Sam');
select tests.create_user('99000000-0000-0000-0000-0000000000d5', 'Friend Fe');
update public.profiles set username = 'mariaruns' where id = '99000000-0000-0000-0000-0000000000d2';
insert into public.facilities (id, owner_id, name, registry_type)
values ('fac_srch', '99000000-0000-0000-0000-0000000000d1', 'Search Gym', 'COMMERCIAL');
insert into public.facility_memberships (facility_id, user_id, source)
values ('fac_srch', '99000000-0000-0000-0000-0000000000d2', 'PURCHASE');
insert into public.class_sessions (id, facility_id, title, starts_at, ends_at, capacity)
values ('5c000000-0000-0000-0000-0000000000d1', 'fac_srch', 'Spin', now() + interval '1 day', now() + interval '1 day 1 hour', 10);
insert into public.class_bookings (session_id, facility_id, user_id, booked_name)
values ('5c000000-0000-0000-0000-0000000000d1', 'fac_srch', '99000000-0000-0000-0000-0000000000d3', 'Carlo Booker');

-- The business side
select tests.act_as('99000000-0000-0000-0000-0000000000d1');
select tests.ok((select count(*) = 2 from public.business_contact_search('fac_srch')),
  'with nothing typed, the inbox suggests the people tied to the business');
select tests.ok(
  (select array_agg(tie order by tie) = array['BOOKING', 'MEMBER'] from public.business_contact_search('fac_srch', '')),
  'each with how they are tied to it');
select tests.ok((select array_agg(name) = array['Maria Santos'] from public.business_contact_search('fac_srch', '@maria')),
  'typing finds a client by name or username');
select tests.ok((select count(*) = 0 from public.business_contact_search('fac_srch', 'stranger')),
  'people with no tie to the business are not offered');
select public.open_business_conversation('fac_srch', '99000000-0000-0000-0000-0000000000d3') as conv \gset
select tests.ok(public.open_business_conversation('fac_srch', '99000000-0000-0000-0000-0000000000d3') = :'conv',
  'opening the same chat twice finds the same thread');
insert into public.messages (conversation_id, sender_kind, body) values (:'conv', 'FACILITY', 'See you at spin!');
select tests.ok(true, 'the business can write in the new thread');
select tests.throws(
  $$select public.open_business_conversation('fac_srch', '99000000-0000-0000-0000-0000000000d4')$$,
  'NO_TIE', 'nor start a chat with a stranger');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000d3');
select tests.ok((select count(*) = 1 from public.messages where conversation_id = :'conv'),
  'the person sees the message in their inbox');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000d4');
select tests.throws($$select * from public.business_contact_search('fac_srch')$$, 'FORBIDDEN',
  'only the team can search the business''s people');
select tests.throws(
  $$select public.open_business_conversation('fac_srch', '99000000-0000-0000-0000-0000000000d2')$$,
  'FORBIDDEN', 'or open chats as the business');
select tests.reset_actor();

-- The app side
select tests.act_as('99000000-0000-0000-0000-0000000000d2');
insert into public.follows (follower_id, followee_id) values
  ('99000000-0000-0000-0000-0000000000d2', '99000000-0000-0000-0000-0000000000d5'),
  ('99000000-0000-0000-0000-0000000000d2', '99000000-0000-0000-0000-0000000000d4');
select public.block_user('99000000-0000-0000-0000-0000000000d4');
select tests.ok(
  (select array_agg(name order by kind) = array['Search Gym', 'Friend Fe'] from public.chat_suggestions()),
  'a member is offered the people they follow and the businesses they belong to, not people they blocked');
select tests.reset_actor();
rollback;
