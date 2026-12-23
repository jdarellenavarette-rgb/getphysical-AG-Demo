\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000f1', 'Pia Poster');
select tests.create_user('99000000-0000-0000-0000-0000000000f2', 'Lou Liker');
select tests.create_user('99000000-0000-0000-0000-0000000000f3', 'Viv Viewer');
select tests.create_user('99000000-0000-0000-0000-0000000000f4', 'Bo Blocked');

-- Pia posts; Lou and Bo like it; Lou and Bo follow Pia; Pia follows Lou.
select tests.act_as('99000000-0000-0000-0000-0000000000f1');
insert into public.sodia_posts (content) values ('Morning 10K') returning id as post \gset
insert into public.follows (follower_id, followee_id) values ('99000000-0000-0000-0000-0000000000f1', '99000000-0000-0000-0000-0000000000f2');
select tests.act_as('99000000-0000-0000-0000-0000000000f2');
insert into public.sodia_post_likes (post_id) values (:'post');
insert into public.follows (follower_id, followee_id) values ('99000000-0000-0000-0000-0000000000f2', '99000000-0000-0000-0000-0000000000f1');
select tests.act_as('99000000-0000-0000-0000-0000000000f4');
insert into public.sodia_post_likes (post_id) values (:'post');
insert into public.follows (follower_id, followee_id) values ('99000000-0000-0000-0000-0000000000f4', '99000000-0000-0000-0000-0000000000f1');

-- Viv sees who liked, Pia's followers and whom she follows.
select tests.act_as('99000000-0000-0000-0000-0000000000f3');
select tests.ok((select count(*) = 2 from public.post_likers(:'post')),
  'anyone who can see a post sees who liked it');
select tests.ok((select count(*) = 2 from public.followers_of('99000000-0000-0000-0000-0000000000f1')),
  'a public profile''s followers are listed');
select tests.ok((select array_agg(name) = array['Lou Liker'] from public.following_of('99000000-0000-0000-0000-0000000000f1')),
  'and whom they follow');

-- Viv blocks Bo: Bo drops out of every list Viv sees.
select public.block_user('99000000-0000-0000-0000-0000000000f4');
select tests.ok((select count(*) = 1 from public.post_likers(:'post')),
  'a blocked person is left out of who liked');
select tests.ok((select count(*) = 1 from public.followers_of('99000000-0000-0000-0000-0000000000f1')),
  'and out of followers');

-- Pia goes private: Viv, who doesn't follow her, sees none of her lists; Lou, who does, still does.
select tests.act_as('99000000-0000-0000-0000-0000000000f1');
update public.profiles set is_private = true where id = '99000000-0000-0000-0000-0000000000f1';
select tests.act_as('99000000-0000-0000-0000-0000000000f3');
select tests.ok((select count(*) = 0 from public.followers_of('99000000-0000-0000-0000-0000000000f1')),
  'a private profile''s followers are hidden from people who don''t follow them');
select tests.ok((select count(*) = 0 from public.post_likers(:'post')),
  'and so are the likes on their posts');
select tests.act_as('99000000-0000-0000-0000-0000000000f2');
select tests.ok((select count(*) = 1 from public.following_of('99000000-0000-0000-0000-0000000000f1')),
  'an approved follower still sees them');
select tests.ok((select bool_and(i_follow = false) from public.following_of('99000000-0000-0000-0000-0000000000f1')),
  'and whether they follow each person');
select tests.reset_actor();

-- Signed out: nothing.
select tests.act_as_anon();
select tests.throws($$select * from public.followers_of('99000000-0000-0000-0000-0000000000f1')$$,
  'permission denied', 'signed-out visitors cannot list followers');
select tests.reset_actor();

rollback;
