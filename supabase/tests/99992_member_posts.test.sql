\set ON_ERROR_STOP on
begin;

select tests.create_user('8c000000-0000-0000-0000-0000000000a1', 'Poster Pia');
select tests.create_user('8c000000-0000-0000-0000-0000000000a2', 'Reader Rio');

select tests.act_as('8c000000-0000-0000-0000-0000000000a1');
insert into public.sodia_posts (content, media_url, stamp)
values ('5 km done',
        'https://example.supabase.co/storage/v1/object/public/post-media/8c000000-0000-0000-0000-0000000000a1/run.jpg',
        '{"type":"move","primaryMetric":"5.00 km"}');
select tests.ok((select count(*) = 1 from public.sodia_posts), 'a post with the author''s own photo is saved');

select tests.throws(
  $$insert into public.sodia_posts (content, media_url) values ('Look', 'https://phish.example/win.jpg')$$,
  'MEDIA_NOT_ALLOWED', 'a post cannot carry an outside link as its photo');
select tests.throws(
  $$insert into public.sodia_posts (content, media_url)
    values ('Look', 'https://example.supabase.co/storage/v1/object/public/post-media/8c000000-0000-0000-0000-0000000000a2/x.jpg')$$,
  'MEDIA_NOT_ALLOWED', 'nor someone else''s upload');
select tests.throws(
  $$insert into public.sodia_posts (content, stamp) values ('Reel', '{"type":"reel","videoUrl":"https://phish.example/v.mp4"}')$$,
  'MEDIA_NOT_ALLOWED', 'nor a reel an outside video');
select tests.throws(
  $$insert into public.sodia_stories (media_url) values ('https://phish.example/win.jpg')$$,
  'MEDIA_NOT_ALLOWED', 'the same goes for stories');
select tests.throws(
  $$insert into public.sodia_posts (content, stamp) values ('Big', jsonb_build_object('x', repeat('y', 3000)))$$,
  'TAG_TOO_LARGE', 'tags and stamps stay small');

select tests.act_as('8c000000-0000-0000-0000-0000000000a2');
insert into public.sodia_post_likes (post_id) select id from public.sodia_posts;
insert into public.sodia_post_comments (post_id, body) select id, 'Nice pace!' from public.sodia_posts;
insert into public.follows (follower_id, followee_id) values (auth.uid(), '8c000000-0000-0000-0000-0000000000a1');
select tests.ok(
  (select likes_count = 1 and comments_count = 1 from public.sodia_posts),
  'likes and comments are counted on the post');

-- Over the limit: the 61st post in an hour is refused.
select tests.act_as('8c000000-0000-0000-0000-0000000000a1');
insert into public.sodia_posts (content) select 'Post ' || n from generate_series(1, 59) n;
select tests.throws($$insert into public.sodia_posts (content) values ('One too many')$$,
  'RATE_LIMITED', 'posting has a limit per hour');

rollback;
