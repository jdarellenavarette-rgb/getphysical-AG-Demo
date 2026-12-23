\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000d1', 'Pat Poster');
select tests.create_user('99000000-0000-0000-0000-0000000000d2', 'Cy Commenter');
select tests.create_user('99000000-0000-0000-0000-0000000000d3', 'Rae Replier');
update public.profiles set username = 'cy.runs' where id = '99000000-0000-0000-0000-0000000000d2';
update public.profiles set username = 'rae' where id = '99000000-0000-0000-0000-0000000000d3';

-- A post with several photos, mentioning Cy.
select tests.act_as('99000000-0000-0000-0000-0000000000d1');
insert into public.sodia_posts (content, media_urls) values (
  'Leg day with @cy.runs and @nobody_here',
  array['https://x.supabase.co/storage/v1/object/public/post-media/99000000-0000-0000-0000-0000000000d1/a.jpg',
        'https://x.supabase.co/storage/v1/object/public/post-media/99000000-0000-0000-0000-0000000000d1/b.jpg'])
returning id as post \gset
select tests.ok((select cardinality(media_urls) = 2 from public.sodia_posts where id = :'post'), 'a post can hold several photos');
select tests.throws(
  $$insert into public.sodia_posts (content, media_urls) values ('x', array['https://evil.example/c.jpg'])$$,
  'MEDIA_NOT_ALLOWED', 'every photo must be the author''s own upload');
select tests.reset_actor();
select tests.ok((select count(*) = 1 from public.notifications
                  where user_id = '99000000-0000-0000-0000-0000000000d2' and kind = 'MENTION' and post_id = :'post'),
  'a person @mentioned in a post is told; an unknown handle is ignored');

-- Cy comments; Rae replies to Cy and mentions nobody; Pat likes Cy's comment.
select tests.act_as('99000000-0000-0000-0000-0000000000d2');
insert into public.sodia_post_comments (post_id, body) values (:'post', 'Great session') returning id as comment \gset
select tests.act_as('99000000-0000-0000-0000-0000000000d3');
insert into public.sodia_post_comments (post_id, body, parent_id) values (:'post', 'Agreed!', :'comment') returning id as reply \gset
select tests.throws(
  format($$insert into public.sodia_post_comments (post_id, body, parent_id) values (%L, 'deeper', %L)$$, :'post', :'reply'),
  'BAD_REPLY', 'a reply answers a top-level comment, one level deep');
select tests.act_as('99000000-0000-0000-0000-0000000000d1');
insert into public.sodia_comment_likes (comment_id) values (:'comment');
select tests.ok((select count(*) = 1 from public.sodia_comment_likes where comment_id = :'comment'), 'a comment can be liked');
select tests.reset_actor();
select tests.ok((select count(*) = 1 from public.notifications
                  where user_id = '99000000-0000-0000-0000-0000000000d2' and kind = 'COMMENT_REPLY'),
  'the person replied to is told');
select tests.ok((select count(*) = 1 from public.notifications
                  where user_id = '99000000-0000-0000-0000-0000000000d2' and kind = 'COMMENT_LIKE'),
  'and so is the person whose comment was liked');

-- Save the post; others cannot see the save.
select tests.act_as('99000000-0000-0000-0000-0000000000d3');
insert into public.saved_posts (post_id) values (:'post');
select tests.ok((select count(*) = 1 from public.saved_posts), 'a person saves a post and sees it saved');
select tests.act_as('99000000-0000-0000-0000-0000000000d2');
select tests.ok((select count(*) = 0 from public.saved_posts), 'nobody else sees what they saved');

-- Pat turns comments off: nobody can comment, the author included.
select tests.act_as('99000000-0000-0000-0000-0000000000d1');
update public.sodia_posts set comments_off = true where id = :'post';
select tests.act_as('99000000-0000-0000-0000-0000000000d2');
select tests.throws(format($$insert into public.sodia_post_comments (post_id, body) values (%L, 'late')$$, :'post'),
  'row-level security', 'no one can comment once comments are off');
update public.sodia_posts set comments_off = false where id = :'post';
select tests.ok((select comments_off from public.sodia_posts where id = :'post'),
  'only the author can turn comments back on');

-- Deleting an account takes its saves and comment likes with it.
select tests.act_as('99000000-0000-0000-0000-0000000000d3');
select public.delete_my_account();
select tests.reset_actor();
select tests.ok((select count(*) = 0 from public.saved_posts where user_id = '99000000-0000-0000-0000-0000000000d3'),
  'a deleted account''s saves are removed');
rollback;
