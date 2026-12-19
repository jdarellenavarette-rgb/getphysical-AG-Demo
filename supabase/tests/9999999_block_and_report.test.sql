\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000c1', 'Ana Blocker');
select tests.create_user('99000000-0000-0000-0000-0000000000c2', 'Troll Tom');
select tests.create_user('99000000-0000-0000-0000-0000000000c3', 'Bystander Bea');
select tests.create_user('99000000-0000-0000-0000-0000000000c4', 'Admin Ada');
update public.profiles set username = 'troll_tom' where id = '99000000-0000-0000-0000-0000000000c2';
insert into private.platform_admins (user_id) values ('99000000-0000-0000-0000-0000000000c4');

-- Tom posts, follows Ana, and they have a chat.
select tests.act_as('99000000-0000-0000-0000-0000000000c2');
insert into public.sodia_posts (content) values ('buy my stuff') returning id as tom_post \gset
insert into public.sodia_stories (media_url) values ('https://x.supabase.co/storage/v1/object/public/post-media/99000000-0000-0000-0000-0000000000c2/s.jpg') returning id as tom_story \gset
insert into public.follows (follower_id, followee_id) values ('99000000-0000-0000-0000-0000000000c2', '99000000-0000-0000-0000-0000000000c1');
select public.open_direct_conversation('99000000-0000-0000-0000-0000000000c1') as conv \gset
insert into public.messages (conversation_id, body) values (:'conv', 'you again') returning id as tom_msg \gset
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000c1');
insert into public.sodia_posts (content) values ('my run') returning id as ana_post \gset
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000c2');
insert into public.sodia_post_comments (post_id, body) values (:'ana_post', 'nice') returning id as tom_comment \gset
select tests.reset_actor();

-- Report
select tests.act_as('99000000-0000-0000-0000-0000000000c1');
select public.report_content('MESSAGE', :'tom_msg', 'HARASSMENT', 'He keeps messaging me') as msg_report \gset
select tests.ok(public.report_content('MESSAGE', :'tom_msg', 'SPAM') = :msg_report,
  'reporting the same thing twice makes one report');
select public.report_content('POST', :'tom_post', 'SPAM') as post_report \gset
select public.report_content('COMMENT', :'tom_comment', 'SPAM') as comment_report \gset
select public.report_content('USER', '99000000-0000-0000-0000-0000000000c2', 'IMPERSONATION');
select public.report_content('STORY', :'tom_story', 'NUDITY');
select tests.throws(format($$select public.report_content('POST', %L, 'SPAM')$$, :'ana_post'), 'CANNOT_REPORT_SELF',
  'nobody reports their own post');
select tests.throws(format($$select public.report_content('POST', %L, 'BORED')$$, :'tom_post'), 'INVALID_REASON',
  'only the listed reasons');
select tests.throws('select * from public.content_reports', 'permission denied', 'reports cannot be read directly');
select tests.throws('select * from public.content_report_inbox()', 'FORBIDDEN', 'and only the team sees the inbox');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000c3');
select tests.throws(format($$select public.report_content('MESSAGE', %L, 'SPAM')$$, :'tom_msg'), 'NOT_FOUND',
  'a message can only be reported by someone in the chat');
select tests.reset_actor();

-- Block
select tests.act_as('99000000-0000-0000-0000-0000000000c1');
select public.block_user('99000000-0000-0000-0000-0000000000c2');
select tests.ok((select count(*) = 0 from public.follows where follower_id = '99000000-0000-0000-0000-0000000000c2'
                   and followee_id = '99000000-0000-0000-0000-0000000000c1'), 'blocking removes their follow');
select tests.ok((select count(*) = 0 from public.sodia_posts where id = :'tom_post'), 'their posts are hidden from me');
select tests.ok((select count(*) = 0 from public.sodia_stories where id = :'tom_story'), 'and their stories');
select tests.ok((select count(*) = 0 from public.sodia_post_comments where id = :'tom_comment'), 'and their comments');
select tests.ok((select count(*) = 0 from public.search_people('troll')), 'they are not in my people search');
select tests.ok((select array_agg(username) = array['troll_tom'] from public.my_blocked_people()), 'I see who I blocked');
select tests.throws(format($$insert into public.messages (conversation_id, body) values (%L, 'stop')$$, :'conv'),
  'BLOCKED', 'I cannot message them');
select tests.throws('select public.block_user(''99000000-0000-0000-0000-0000000000c1'')', 'CANNOT_BLOCK_SELF',
  'nobody blocks themselves');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000c2');
select tests.throws(format($$insert into public.messages (conversation_id, body) values (%L, 'hey')$$, :'conv'),
  'BLOCKED', 'they cannot message me');
select tests.ok((select count(*) = 0 from public.sodia_posts where id = :'ana_post'), 'they do not see my posts');
select tests.throws(
  format($$insert into public.follows (follower_id, followee_id) values (%L, %L)$$,
         '99000000-0000-0000-0000-0000000000c2', '99000000-0000-0000-0000-0000000000c1'),
  'row-level security', 'or follow me again');
select tests.throws(format($$insert into public.sodia_post_likes (post_id) values (%L)$$, :'ana_post'),
  'row-level security', 'or like my posts');
select tests.ok((select count(*) = 0 from public.user_blocks), 'they cannot see that I blocked them');
select tests.ok((select count(*) = 0 from public.search_people('ana')), 'and cannot find me');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000c3');
select tests.ok((select count(*) = 1 from public.sodia_posts where id = :'tom_post'), 'everyone else still sees their posts');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000c1');
select public.unblock_user('99000000-0000-0000-0000-0000000000c2');
select tests.ok((select count(*) = 1 from public.sodia_posts where id = :'tom_post'), 'unblocking shows their posts again');
insert into public.messages (conversation_id, body) values (:'conv', 'ok, truce');
select tests.ok(true, 'and messages work again');
select tests.reset_actor();

-- The team's inbox
select tests.act_as('99000000-0000-0000-0000-0000000000c4');
select tests.ok((select count(*) = 5 from public.content_report_inbox()), 'the team sees every report');
select tests.ok(
  (select snapshot = 'you again' and reporter_name = 'Ana Blocker' and target_user_username = 'troll_tom'
     from public.content_report_inbox() where id = :msg_report),
  'with what was reported, by whom, and about whom');
select public.take_down_reported_content(:post_report);
select tests.reset_actor();
select tests.ok((select count(*) = 0 from public.sodia_posts where id = :'tom_post'), 'a reported post can be taken down');
select tests.ok((select status = 'RESOLVED' and taken_down_at is not null from public.content_reports where id = :post_report),
  'which resolves its reports');
select tests.act_as('99000000-0000-0000-0000-0000000000c4');
select tests.throws(format($$select public.take_down_reported_content(%s)$$, :msg_report), 'CANNOT_TAKE_DOWN',
  'messages are not taken down here');
select public.set_content_report_status(:msg_report, 'SEEN');
select tests.ok((select status = 'SEEN' from public.content_report_inbox() where id = :msg_report), 'reports can be marked seen');
select tests.reset_actor();
rollback;
