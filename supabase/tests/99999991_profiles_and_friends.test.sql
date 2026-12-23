\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000e1', 'Ana Asker');
select tests.create_user('99000000-0000-0000-0000-0000000000e2', 'Ben Buddy');
select tests.create_user('99000000-0000-0000-0000-0000000000e3', 'Cara Common');
select tests.create_user('99000000-0000-0000-0000-0000000000e4', 'Gym Owner Gil');
insert into public.facilities (id, owner_id, name, registry_type)
values ('fac_prof', '99000000-0000-0000-0000-0000000000e4', 'Profile Gym', 'COMMERCIAL');

-- People's profiles
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
update public.profiles
   set city = 'Quezon City', website_url = 'https://ana.run', sports = array['Running', 'Pilates'],
       avatar_url = 'https://x.supabase.co/storage/v1/object/public/post-media/99000000-0000-0000-0000-0000000000e1/me.jpg'
 where id = '99000000-0000-0000-0000-0000000000e1';
select tests.ok(
  (select city = 'Quezon City' and cardinality(sports) = 2 from public.profiles where id = '99000000-0000-0000-0000-0000000000e1'),
  'a person sets their city, website, sports and their own profile photo');
select tests.throws(
  $$update public.profiles set cover_url = 'https://evil.example/x.jpg' where id = '99000000-0000-0000-0000-0000000000e1'$$,
  'MEDIA_NOT_ALLOWED', 'a cover photo must be their own upload');
select tests.throws(
  $$update public.profiles set website_url = 'javascript:alert(1)' where id = '99000000-0000-0000-0000-0000000000e1'$$,
  'profiles_website_url_check', 'a website must be a web address');
select tests.reset_actor();

-- Businesses
select tests.act_as('99000000-0000-0000-0000-0000000000e4');
update public.facilities
   set contact_phone = '+63 917 123 4567', contact_email = 'hi@profilegym.ph', website_url = 'https://profilegym.ph',
       logo_url = 'https://x.supabase.co/storage/v1/object/public/business-media/fac_prof/logo.png'
 where id = 'fac_prof';
select tests.ok((select contact_phone is not null and logo_url like '%business-media/fac_prof/%' from public.facilities where id = 'fac_prof'),
  'a business sets its logo and how to reach it');
select tests.throws(
  $$update public.facilities set cover_url = 'https://x.supabase.co/storage/v1/object/public/business-media/fac_other/c.png' where id = 'fac_prof'$$,
  'MEDIA_NOT_ALLOWED', 'a business cover must be its own upload');
select tests.reset_actor();

-- Friends: Ana asks Ben; Ben confirms.
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select tests.ok(public.send_friend_request('99000000-0000-0000-0000-0000000000e2') = 'OUTGOING', 'Ana asks Ben to be friends');
select tests.ok(public.send_friend_request('99000000-0000-0000-0000-0000000000e2') = 'OUTGOING', 'asking again changes nothing');
select tests.throws($$select public.send_friend_request('99000000-0000-0000-0000-0000000000e1')$$, 'CANNOT_FRIEND_SELF',
  'nobody befriends themselves');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000e2');
select tests.ok(public.friendship_status('99000000-0000-0000-0000-0000000000e1') = 'INCOMING', 'Ben sees the request');
select tests.ok((select count(*) = 1 from public.my_friend_requests()), 'in his requests');
select tests.ok((select request_open from public.my_notifications() where kind = 'FRIEND_REQUEST'),
  'and in Activity, ready to answer');
select tests.ok(public.respond_friend_request('99000000-0000-0000-0000-0000000000e1', true) = 'FRIENDS', 'Ben confirms');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select tests.ok((select count(*) = 1 from public.my_notifications() where kind = 'FRIEND_ACCEPTED'), 'Ana is told');
select tests.ok(
  (select friends = 1 and friendship = 'FRIENDS' and city is null
     from public.profile_summary('99000000-0000-0000-0000-0000000000e2')),
  'Ben''s profile shows one friend and that they are friends');
-- Cara asks Ana; Ana asks Cara back, which confirms it.
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000e3');
select public.send_friend_request('99000000-0000-0000-0000-0000000000e1');
select public.send_friend_request('99000000-0000-0000-0000-0000000000e2');
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select tests.ok(public.send_friend_request('99000000-0000-0000-0000-0000000000e3') = 'FRIENDS',
  'asking someone who already asked you makes you friends');
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000e2');
select tests.ok((select mutual_count = 1 from public.my_friend_requests() where name = 'Cara Common'),
  'a request shows how many friends you have in common');
select tests.ok(public.respond_friend_request('99000000-0000-0000-0000-0000000000e3', false) = 'NONE', 'Ben deletes it');
select tests.ok((select mutual_friends = 1 and friendship = 'NONE' from public.profile_summary('99000000-0000-0000-0000-0000000000e3')),
  'so they are not friends, with Ana in common');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000e3');
select tests.ok(
  (select array_agg(name order by name) = array['Ben Buddy', 'Cara Common'] from public.friends_of('99000000-0000-0000-0000-0000000000e1')),
  'Ana''s friends can be seen');
select tests.ok((select mutual_friends = 1 from public.profile_summary('99000000-0000-0000-0000-0000000000e2')),
  'Cara and Ben have one friend in common');
select tests.throws($$insert into public.friendships (user_a, user_b, requested_by) values
  ('99000000-0000-0000-0000-0000000000e2', '99000000-0000-0000-0000-0000000000e3', '99000000-0000-0000-0000-0000000000e3')$$,
  'permission denied', 'friendships change only through the functions');
select tests.reset_actor();

-- Unfriend and block
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select public.remove_friend('99000000-0000-0000-0000-0000000000e3');
select tests.ok(public.friendship_status('99000000-0000-0000-0000-0000000000e3') = 'NONE', 'Ana unfriends Cara');
select public.block_user('99000000-0000-0000-0000-0000000000e2');
select tests.ok(public.friendship_status('99000000-0000-0000-0000-0000000000e2') = 'NONE', 'blocking ends a friendship');
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000e2');
select tests.throws($$select public.send_friend_request('99000000-0000-0000-0000-0000000000e1')$$, 'USER_NOT_FOUND',
  'and the blocked person cannot ask again');
select tests.ok((select count(*) = 0 from public.profile_summary('99000000-0000-0000-0000-0000000000e1')),
  'or see the profile');
select tests.reset_actor();
rollback;
