-- Stories as on Instagram: who viewed yours ("Seen by"), a heart on a story, public comments
-- on a story, muting someone's stories, and text across the photo. A story's viewers, likes and comments go when it does.

-- Where the words sit: a caption at the bottom, or large text across the middle of the photo.
alter table public.sodia_stories
  add column caption_style text not null default 'BOTTOM' check (caption_style in ('BOTTOM', 'CENTER'));
grant insert (caption_style) on public.sodia_stories to authenticated;

-- A story the signed-in person can see now (not expired, not blocked, account open, allowed to follow).
create function public.can_see_story(p_story uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sodia_stories s
     where s.id = p_story and s.expires_at > now() and public.can_view_user_content(s.user_id));
$$;
revoke all on function public.can_see_story(uuid) from public, anon;
grant execute on function public.can_see_story(uuid) to authenticated;

create function public.story_author(p_story uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select user_id from public.sodia_stories where id = p_story;
$$;
revoke all on function public.story_author(uuid) from public, anon;
grant execute on function public.story_author(uuid) to authenticated;

-- ---------------------------------------------------------------- views
create table public.story_views (
  story_id uuid not null references public.sodia_stories (id) on delete cascade,
  viewer_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);
alter table public.story_views enable row level security;
revoke all on public.story_views from anon, authenticated;
grant select, insert on public.story_views to authenticated;
-- You record your own view of someone else's story; the story's author sees who viewed it.
create policy story_views_insert_own on public.story_views
  for insert to authenticated
  with check (
    viewer_id = (select auth.uid())
    and public.can_see_story(story_id)
    and public.story_author(story_id) <> (select auth.uid()));
create policy story_views_read on public.story_views
  for select to authenticated
  using (viewer_id = (select auth.uid()) or public.story_author(story_id) = (select auth.uid()));

-- ---------------------------------------------------------------- likes
create table public.story_likes (
  story_id uuid not null references public.sodia_stories (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
alter table public.story_likes enable row level security;
revoke all on public.story_likes from anon, authenticated;
grant select, insert, delete on public.story_likes to authenticated;
-- A like is private between the two of you, as on Instagram.
create policy story_likes_insert_own on public.story_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_see_story(story_id)
    and public.story_author(story_id) <> (select auth.uid()));
create policy story_likes_read on public.story_likes
  for select to authenticated
  using (user_id = (select auth.uid()) or public.story_author(story_id) = (select auth.uid()));
create policy story_likes_delete_own on public.story_likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- comments
create table public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.sodia_stories (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index story_comments_story_idx on public.story_comments (story_id, created_at);
alter table public.story_comments enable row level security;
revoke all on public.story_comments from anon, authenticated;
grant select, delete on public.story_comments to authenticated;
grant insert (story_id, body) on public.story_comments to authenticated;
-- Everyone who can see the story sees its comments, except from people blocked either way.
create policy story_comments_read on public.story_comments
  for select to authenticated
  using (public.can_see_story(story_id) and not public.blocked_with_me(user_id));
create policy story_comments_insert_own on public.story_comments
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_see_story(story_id));
-- Your own comment, or any comment on your story.
create policy story_comments_delete on public.story_comments
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.story_author(story_id) = (select auth.uid()));

create function private.limit_story_comments()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    perform private.enforce_rate_limit('story_comment', 200, interval '1 hour');
  end if;
  return new;
end;
$$;
revoke all on function private.limit_story_comments() from public, anon, authenticated;
create trigger story_comments_limit before insert on public.story_comments
  for each row execute function private.limit_story_comments();

-- ---------------------------------------------------------------- mutes
create table public.story_mutes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  muted_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, muted_id),
  check (user_id <> muted_id)
);
alter table public.story_mutes enable row level security;
revoke all on public.story_mutes from anon, authenticated;
grant select, insert, delete on public.story_mutes to authenticated;
-- Only you know whom you muted.
create policy story_mutes_own on public.story_mutes
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- "Seen by"
-- Who viewed your story, newest first, with a heart for those who liked it. Only for the author.
create function public.story_viewers(p_story uuid)
returns table (user_id uuid, name text, avatar_url text, viewed_at timestamptz, liked boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.avatar_url, v.viewed_at,
         exists (select 1 from public.story_likes l where l.story_id = v.story_id and l.user_id = v.viewer_id)
    from public.story_views v
    join public.profiles p on p.id = v.viewer_id and p.soft_deleted_at is null
   where v.story_id = p_story
     and public.story_author(p_story) = auth.uid()
     and not public.blocked_with_me(v.viewer_id)
   order by v.viewed_at desc
   limit 500;
$$;
revoke all on function public.story_viewers(uuid) from public, anon;
grant execute on function public.story_viewers(uuid) to authenticated;

-- ---------------------------------------------------------------- account deletion
create function private.purge_deleted_account_stories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.story_views where viewer_id = new.id;
  delete from public.story_likes where user_id = new.id;
  delete from public.story_comments where user_id = new.id;
  delete from public.story_mutes where user_id = new.id or muted_id = new.id;
  return null;
end;
$$;
create trigger profiles_purge_story_social
  after update of soft_deleted_at on public.profiles
  for each row when (old.soft_deleted_at is null and new.soft_deleted_at is not null)
  execute function private.purge_deleted_account_stories();
revoke all on function private.purge_deleted_account_stories() from public, anon, authenticated;
