\set ON_ERROR_STOP on
begin;

select tests.create_user('8b000000-0000-0000-0000-0000000000a1', 'Leaving Lea');
select tests.create_user('8b000000-0000-0000-0000-0000000000a2', 'Friend Fin');
select tests.create_user('8b000000-0000-0000-0000-0000000000a3', 'Owner Ola');
update public.profiles set username = 'leaving_lea', bio = 'Runs at dawn' where id = '8b000000-0000-0000-0000-0000000000a1';
update auth.users set email = 'lea@example.test', phone = '+639170000000'
 where id = '8b000000-0000-0000-0000-0000000000a1';
insert into auth.identities (user_id, provider) values ('8b000000-0000-0000-0000-0000000000a1', 'google');
insert into auth.sessions (user_id) values ('8b000000-0000-0000-0000-0000000000a1');

select tests.act_as('8b000000-0000-0000-0000-0000000000a1');
insert into public.workouts_lift (title) values ('Leg day');
insert into public.food_logs (name, calories) values ('Lunch', 600);
insert into public.follows (follower_id, followee_id) values (auth.uid(), '8b000000-0000-0000-0000-0000000000a2');
insert into public.sodia_posts (content) values ('First run done');

select tests.act_as('8b000000-0000-0000-0000-0000000000a3');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_ola', auth.uid(), 'Ola Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02);
select tests.throws($$select public.delete_my_account()$$, 'OWNS_BUSINESS',
  'someone who owns a business hands it over before deleting their account');

select tests.act_as('8b000000-0000-0000-0000-0000000000a1');
select public.delete_my_account();

select tests.reset_actor();
select tests.ok(
  (select soft_deleted_at is not null and name = 'Deleted account' and username is null and bio is null
     from public.profiles where id = '8b000000-0000-0000-0000-0000000000a1'),
  'the profile is emptied and hidden');
select tests.ok(
  (select count(*) from public.workouts_lift where user_id = '8b000000-0000-0000-0000-0000000000a1')
  + (select count(*) from public.food_logs where user_id = '8b000000-0000-0000-0000-0000000000a1')
  + (select count(*) from public.follows where follower_id = '8b000000-0000-0000-0000-0000000000a1')
  + (select count(*) from public.sodia_posts where user_id = '8b000000-0000-0000-0000-0000000000a1') = 0,
  'training, meals, follows and posts are removed');
select tests.ok(
  (select email = id::text || '@deleted.invalid' and phone is null and banned_until = 'infinity'
     from auth.users where id = '8b000000-0000-0000-0000-0000000000a1')
  and not exists (select 1 from auth.identities where user_id = '8b000000-0000-0000-0000-0000000000a1')
  and not exists (select 1 from auth.sessions where user_id = '8b000000-0000-0000-0000-0000000000a1'),
  'sign-in is closed everywhere and the email and phone are freed');

select tests.act_as('8b000000-0000-0000-0000-0000000000a2');
select tests.ok(not exists (select 1 from public.profiles where id = '8b000000-0000-0000-0000-0000000000a1'),
  'others no longer see the account');

select tests.act_as_anon();
select tests.throws($$select public.delete_my_account()$$, 'permission denied',
  'only a signed-in person can delete, and only their own account');

rollback;
