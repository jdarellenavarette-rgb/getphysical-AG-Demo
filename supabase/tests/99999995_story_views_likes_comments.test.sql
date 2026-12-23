\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000f1', 'Sia Storyteller');
select tests.create_user('99000000-0000-0000-0000-0000000000f2', 'Vic Viewer');
select tests.create_user('99000000-0000-0000-0000-0000000000f3', 'Bo Blocked');

-- Sia shares a story with text across the photo.
select tests.act_as('99000000-0000-0000-0000-0000000000f1');
insert into public.sodia_stories (media_url, caption, caption_style)
values ('https://x.supabase.co/storage/v1/object/public/post-media/99000000-0000-0000-0000-0000000000f1/s.jpg', 'Leg day', 'CENTER')
returning id as story \gset
select tests.ok((select caption_style = 'CENTER' from public.sodia_stories where id = :'story'), 'a story can put its text across the photo');

-- Vic views, likes and comments.
select tests.act_as('99000000-0000-0000-0000-0000000000f2');
insert into public.story_views (story_id) values (:'story');
insert into public.story_likes (story_id) values (:'story');
insert into public.story_comments (story_id, body) values (:'story', 'Strong!') returning id as comment \gset
select tests.ok((select count(*) = 1 from public.story_comments where story_id = :'story'), 'a viewer can comment on a story');
select tests.ok((select count(*) = 0 from public.story_viewers(:'story')), 'only the author sees who viewed');

-- Sia sees Vic in "Seen by", with a heart; she cannot count herself as a viewer.
select tests.act_as('99000000-0000-0000-0000-0000000000f1');
select tests.ok((select count(*) = 1 and bool_and(liked) from public.story_viewers(:'story')), 'the author sees who viewed, and who liked it');
select tests.throws(format($$insert into public.story_views (story_id) values (%L)$$, :'story'),
  'row-level security', 'the author''s own views are not counted');
select tests.ok((select count(*) = 1 from public.story_likes where story_id = :'story'), 'the author sees the like');

-- Bo, whom Sia blocked, can neither see nor comment on it.
select public.block_user('99000000-0000-0000-0000-0000000000f3');
select tests.act_as('99000000-0000-0000-0000-0000000000f3');
select tests.ok(not public.can_see_story(:'story'), 'a blocked person cannot see the story');
select tests.throws(format($$insert into public.story_comments (story_id, body) values (%L, 'hi')$$, :'story'),
  'row-level security', 'nor comment on it');
select tests.ok((select count(*) = 0 from public.story_likes), 'and likes stay private to the two people');

-- The author can remove any comment on her story.
select tests.act_as('99000000-0000-0000-0000-0000000000f1');
delete from public.story_comments where id = :'comment';
select tests.ok((select count(*) = 0 from public.story_comments where id = :'comment'), 'the author removes a comment on her story');

-- Muting is private.
select tests.act_as('99000000-0000-0000-0000-0000000000f2');
insert into public.story_mutes (muted_id) values ('99000000-0000-0000-0000-0000000000f1');
select tests.act_as('99000000-0000-0000-0000-0000000000f1');
select tests.ok((select count(*) = 0 from public.story_mutes), 'nobody else sees whom you muted');

-- A deleted account's views, likes and mutes go.
select tests.reset_actor();
update public.profiles set soft_deleted_at = now() where id = '99000000-0000-0000-0000-0000000000f2';
select tests.ok((select count(*) = 0 from public.story_views where viewer_id = '99000000-0000-0000-0000-0000000000f2')
            and (select count(*) = 0 from public.story_likes where user_id = '99000000-0000-0000-0000-0000000000f2')
            and (select count(*) = 0 from public.story_mutes where user_id = '99000000-0000-0000-0000-0000000000f2'),
  'a deleted account''s views, likes and mutes are removed');

rollback;
