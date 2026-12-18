\set ON_ERROR_STOP on
begin;

select tests.create_user('97000000-0000-0000-0000-0000000000a1', 'Poster Pia');
select tests.create_user('97000000-0000-0000-0000-0000000000a2', 'Fan Fred');
select tests.create_user('97000000-0000-0000-0000-0000000000a3', 'Coach Cara');
select tests.create_user('97000000-0000-0000-0000-0000000000a4', 'Private Priya');
update public.profiles set is_private = true where id = '97000000-0000-0000-0000-0000000000a4';

select tests.act_as('97000000-0000-0000-0000-0000000000a1');
insert into public.sodia_posts (content) values ('Leg day done') returning id as post \gset
select tests.reset_actor();

-- Fred follows Pia, likes and comments on her post, and asks to follow Priya's private profile.
select tests.act_as('97000000-0000-0000-0000-0000000000a2');
insert into public.follows (follower_id, followee_id) values (auth.uid(), '97000000-0000-0000-0000-0000000000a1');
insert into public.follows (follower_id, followee_id, status)
values (auth.uid(), '97000000-0000-0000-0000-0000000000a4', 'PENDING');
insert into public.sodia_post_likes (post_id) values (:'post');
delete from public.sodia_post_likes where post_id = :'post';
insert into public.sodia_post_likes (post_id) values (:'post');
insert into public.sodia_post_comments (post_id, body) values (:'post', 'Strong!');
select tests.ok((select count(*) = 0 from public.my_notifications()), 'people see none of someone else''s activity');
select tests.throws(
  $$insert into public.notifications (user_id, actor_id, kind)
    values ('97000000-0000-0000-0000-0000000000a1', auth.uid(), 'FOLLOW')$$,
  'permission denied', 'nobody writes activity entries by hand');
select tests.reset_actor();

select tests.act_as('97000000-0000-0000-0000-0000000000a1');
select tests.ok(
  (select array_agg(kind order by kind) = array['COMMENT', 'FOLLOW', 'LIKE'] from public.my_notifications()),
  'a like (once, even after unliking and liking again), a comment and a new follower reach the author');
select tests.ok(
  (select excerpt = 'Strong!' and actor_name = 'Fan Fred' from public.my_notifications() where kind = 'COMMENT'),
  'an entry says who did it and what they wrote');
select public.mark_notifications_read();
select tests.ok((select bool_and(read_at is not null) from public.my_notifications()), 'opening the list marks it read');
select tests.reset_actor();

select tests.act_as('97000000-0000-0000-0000-0000000000a4');
select tests.ok(
  (select request_open from public.my_notifications() where kind = 'FOLLOW_REQUEST'),
  'a follow request waiting for an answer can be answered from the list');

update public.follows set status = 'ACCEPTED'
 where follower_id = '97000000-0000-0000-0000-0000000000a2' and followee_id = auth.uid();
select tests.ok(
  (select kind = 'FOLLOW' and not request_open from public.my_notifications() where actor_id = '97000000-0000-0000-0000-0000000000a2' and kind like 'FOLLOW%'),
  'accepting turns the request into a new follower');
select tests.reset_actor();

select tests.act_as('97000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select count(*) = 1 from public.my_notifications() where kind = 'FOLLOW_ACCEPTED'),
  'the person who asked is told the request was accepted');
select tests.reset_actor();

-- A coach invitation.
insert into public.coach_clients (coach_id, client_id, status, invited_by)
values ('97000000-0000-0000-0000-0000000000a3', '97000000-0000-0000-0000-0000000000a2', 'PENDING',
        '97000000-0000-0000-0000-0000000000a3');
select tests.act_as('97000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select count(*) = 1 from public.my_notifications() where kind = 'COACH_INVITE' and actor_name = 'Coach Cara'),
  'a coach''s invitation shows in the list');
select tests.reset_actor();

-- Pushes: everything but likes, to registered phones.
select tests.act_as('97000000-0000-0000-0000-0000000000a1');
select public.register_push_token('ExponentPushToken[pia-phone]', 'ios');
select tests.reset_actor();
select tests.ok(
  (select jsonb_array_length(private.activity_push_payload(array(select id from public.notifications
     where user_id = '97000000-0000-0000-0000-0000000000a1'))) = 2),
  'comments and new followers go to the phone; likes stay in the list');

-- Expired stories are found by their author only, and removed once their photos are.
select tests.reset_actor();
insert into public.sodia_stories (id, user_id, media_url, expires_at)
values ('97000000-0000-0000-0000-00000000e001', '97000000-0000-0000-0000-0000000000a1', 'https://p.supabase.co/storage/v1/object/public/post-media/97000000-0000-0000-0000-0000000000a1/old.jpg', now() - interval '1 hour'),
       ('97000000-0000-0000-0000-00000000e002', '97000000-0000-0000-0000-0000000000a1', 'https://p.supabase.co/storage/v1/object/public/post-media/97000000-0000-0000-0000-0000000000a1/new.jpg', now() + interval '1 hour');
select tests.act_as('97000000-0000-0000-0000-0000000000a2');
select tests.ok((select count(*) = 0 from public.my_expired_stories()), 'nobody sees someone else''s expired stories');
select tests.ok(public.forget_expired_stories(array['97000000-0000-0000-0000-00000000e001'::uuid]) = 0,
  'nor removes them');
select tests.reset_actor();
select tests.act_as('97000000-0000-0000-0000-0000000000a1');
select tests.ok(
  (select array_agg(media_url) = array['https://p.supabase.co/storage/v1/object/public/post-media/97000000-0000-0000-0000-0000000000a1/old.jpg'] from public.my_expired_stories()),
  'the author is given their expired stories, not the ones still up');
select tests.ok(public.forget_expired_stories(array['97000000-0000-0000-0000-00000000e001'::uuid,
  '97000000-0000-0000-0000-00000000e002'::uuid]) = 1, 'and removes only the expired one');

rollback;
