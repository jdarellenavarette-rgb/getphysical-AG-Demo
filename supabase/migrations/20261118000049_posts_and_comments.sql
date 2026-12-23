-- Posts and comments as in Meta's apps: save posts, turn off comments, several photos in a post,
-- reply to a comment and like it, and @mention people (who are told).

-- ---------------------------------------------------------------- saved posts
create table public.saved_posts (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id uuid not null references public.sodia_posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index saved_posts_user_idx on public.saved_posts (user_id, created_at desc);

alter table public.saved_posts enable row level security;
revoke all on public.saved_posts from anon, authenticated;
grant select, insert, delete on public.saved_posts to authenticated;
-- Only your own saves; only posts you can see.
create policy saved_posts_own on public.saved_posts
  for select to authenticated using (user_id = (select auth.uid()));
create policy saved_posts_insert_own on public.saved_posts
  for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.sodia_posts p where p.id = post_id));
create policy saved_posts_delete_own on public.saved_posts
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- posts: comments off, several photos
alter table public.sodia_posts
  add column comments_off boolean not null default false,
  add column media_urls text[] check (media_urls is null or cardinality(media_urls) between 1 and 10);
grant insert (media_urls) on public.sodia_posts to authenticated;
grant update (comments_off) on public.sodia_posts to authenticated;

-- Every photo must be the author's own upload, as the single photo already must be.
create function private.guard_post_photos()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_url text;
begin
  foreach v_url in array coalesce(new.media_urls, '{}') loop
    if position('/storage/v1/object/public/post-media/' || new.user_id::text || '/' in v_url) = 0 then
      raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023', hint = 'Upload the photos with the app first.';
    end if;
  end loop;
  return new;
end;
$$;
create trigger sodia_posts_guard_photos
  before insert or update of media_urls on public.sodia_posts
  for each row execute function private.guard_post_photos();

-- Nobody can comment once the author turns comments off.
create policy sodia_post_comments_open on public.sodia_post_comments
  as restrictive for insert to authenticated
  with check (not exists (select 1 from public.sodia_posts p where p.id = post_id and p.comments_off));

-- ---------------------------------------------------------------- comment replies and likes
alter table public.sodia_post_comments
  add column parent_id uuid references public.sodia_post_comments (id) on delete cascade;
create index sodia_post_comments_parent_idx on public.sodia_post_comments (parent_id);

-- A reply answers a comment on the same post, one level deep (as on Instagram).
create function private.guard_comment_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.sodia_post_comments c
     where c.id = new.parent_id and c.post_id = new.post_id and c.parent_id is null) then
    raise exception 'BAD_REPLY' using errcode = '22023', hint = 'Reply to a comment on the same post.';
  end if;
  return new;
end;
$$;
create trigger sodia_post_comments_guard_reply
  before insert on public.sodia_post_comments
  for each row execute function private.guard_comment_reply();

create table public.sodia_comment_likes (
  comment_id uuid not null references public.sodia_post_comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.sodia_comment_likes enable row level security;
revoke all on public.sodia_comment_likes from anon, authenticated;
grant select, insert, delete on public.sodia_comment_likes to authenticated;
-- Seen by whoever can see the comment; liked only as yourself, and not across a block.
create policy sodia_comment_likes_read on public.sodia_comment_likes
  for select to authenticated
  using (exists (select 1 from public.sodia_post_comments c where c.id = comment_id));
create policy sodia_comment_likes_insert_self on public.sodia_comment_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.sodia_post_comments c
                 where c.id = comment_id and not public.blocked_with_me(c.user_id)));
create policy sodia_comment_likes_delete_self on public.sodia_comment_likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- At most 1,000 comment likes an hour per person, as with post likes.
create function private.limit_comment_likes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    perform private.enforce_rate_limit('comment_like', 1000, interval '1 hour');
  end if;
  return new;
end;
$$;
create trigger sodia_comment_likes_limit before insert on public.sodia_comment_likes
  for each row execute function private.limit_comment_likes();

-- ---------------------------------------------------------------- activity: replies, comment likes, mentions
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'LIKE', 'COMMENT', 'FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW_ACCEPTED', 'COACH_INVITE', 'FRIEND_REQUEST',
  'FRIEND_ACCEPTED', 'COMMENT_REPLY', 'COMMENT_LIKE', 'MENTION'));
drop index public.notifications_once;
create unique index notifications_once on public.notifications (user_id, actor_id, kind, coalesce(post_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where kind in ('LIKE', 'FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW_ACCEPTED', 'COACH_INVITE', 'FRIEND_REQUEST',
                 'FRIEND_ACCEPTED', 'COMMENT_LIKE');

-- @handles in a text, once each, at most ten: the people it mentions.
create function private.mentioned_users(p_text text, p_author uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct p.id
    from (select (regexp_matches(coalesce(p_text, ''), '@([A-Za-z0-9_.]{3,24})', 'g'))[1] as handle limit 10) m
    join public.profiles p on p.username = m.handle::extensions.citext
   where p.soft_deleted_at is null and p.id <> p_author
     and not private.blocked_between(p_author, p.id);
$$;

create function private.notify_comment_extras()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  -- The person replied to is told (the post's author already hears about every comment).
  if new.parent_id is not null then
    select c.user_id into v_user from public.sodia_post_comments c where c.id = new.parent_id;
    if v_user is distinct from (select p.user_id from public.sodia_posts p where p.id = new.post_id) then
      perform private.notify(v_user, new.user_id, 'COMMENT_REPLY', new.post_id, new.body);
    end if;
  end if;
  for v_user in select * from private.mentioned_users(new.body, new.user_id) loop
    perform private.notify(v_user, new.user_id, 'MENTION', new.post_id, new.body);
  end loop;
  return null;
end;
$$;
create trigger sodia_post_comments_notify_extras
  after insert on public.sodia_post_comments
  for each row execute function private.notify_comment_extras();

create function private.notify_post_mentions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  for v_user in select * from private.mentioned_users(new.content, new.user_id) loop
    perform private.notify(v_user, new.user_id, 'MENTION', new.id, new.content);
  end loop;
  return null;
end;
$$;
create trigger sodia_posts_notify_mentions
  after insert on public.sodia_posts
  for each row execute function private.notify_post_mentions();

create function private.notify_comment_like()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_comment record;
begin
  if tg_op = 'INSERT' then
    select c.user_id, c.post_id, c.body into v_comment from public.sodia_post_comments c where c.id = new.comment_id;
    perform private.notify(v_comment.user_id, new.user_id, 'COMMENT_LIKE', v_comment.post_id, v_comment.body);
  end if;
  return null;
end;
$$;
create trigger sodia_comment_likes_notify
  after insert on public.sodia_comment_likes
  for each row execute function private.notify_comment_like();

revoke all on function private.guard_post_photos(), private.guard_comment_reply(), private.limit_comment_likes(),
  private.mentioned_users(text, uuid), private.notify_comment_extras(), private.notify_post_mentions(),
  private.notify_comment_like() from public, anon, authenticated;

-- Push: replies and mentions reach the phone; comment likes stay in the list, as likes do.
create or replace function private.activity_push_payload(p_ids uuid[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'to', t.token,
           'title', coalesce(nullif(a.name, ''), a.username::text, 'GetPhysical'),
           'body', case n.kind
                     when 'COMMENT' then 'Commented: ' || coalesce(n.excerpt, '')
                     when 'COMMENT_REPLY' then 'Replied: ' || coalesce(n.excerpt, '')
                     when 'MENTION' then 'Mentioned you: ' || coalesce(n.excerpt, '')
                     when 'FOLLOW' then 'Started following you.'
                     when 'FOLLOW_REQUEST' then 'Asked to follow you.'
                     when 'FOLLOW_ACCEPTED' then 'Accepted your follow request.'
                     when 'COACH_INVITE' then 'Invited you to train with them.'
                     when 'FRIEND_REQUEST' then 'Sent you a friend request.'
                     when 'FRIEND_ACCEPTED' then 'Accepted your friend request.'
                   end,
           'sound', 'default',
           'data', jsonb_build_object('type', 'activity', 'kind', n.kind)
         ) order by n.created_at), '[]'::jsonb)
    from public.notifications n
    join public.profiles a on a.id = n.actor_id
    join public.profiles r on r.id = n.user_id and r.soft_deleted_at is null
    join public.push_tokens t on t.user_id = n.user_id
   where n.id = any (p_ids) and n.kind not in ('LIKE', 'COMMENT_LIKE');
$$;

-- ---------------------------------------------------------------- deleting an account
-- A deleted account's saves and comment likes go too.
create function private.purge_deleted_account_social()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.saved_posts where user_id = new.id;
  delete from public.sodia_comment_likes where user_id = new.id;
  return null;
end;
$$;
create trigger profiles_purge_social
  after update of soft_deleted_at on public.profiles
  for each row when (old.soft_deleted_at is null and new.soft_deleted_at is not null)
  execute function private.purge_deleted_account_social();
revoke all on function private.purge_deleted_account_social() from public, anon, authenticated;
