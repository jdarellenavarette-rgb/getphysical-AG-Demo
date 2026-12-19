-- =============================================================================
-- GetPhysical — blocking people, and reporting what they post
--
-- Block: a member can block anyone. From then on, between the two of them:
--   * neither sees the other's posts, stories, comments or follows;
--   * neither can follow, like, comment on or message the other (in a direct
--     chat; group chats stay as they are);
--   * each disappears from the other's people search and activity;
--   * any follow between them is removed.
-- The blocked person is not told. Unblocking undoes all of it except the follows.
--
-- Report: a member can report a person, post, story, comment or message they
-- can see. The report keeps a copy of what was reported (a message can later be
-- unsent), and goes to the GetPhysical team's inbox in the Business Suite, where
-- the team can take a post, story or comment down. One report per person per
-- item; 20 an hour per account.
-- =============================================================================

-- ---------------------------------------------------------------- blocks
create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index user_blocks_blocked_idx on public.user_blocks (blocked_id);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from public, anon, authenticated;
grant select on public.user_blocks to authenticated;
create policy user_blocks_own on public.user_blocks
  for select to authenticated using (blocker_id = auth.uid());

-- Whether either of two people has blocked the other.
create function private.blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks
     where (blocker_id = p_a and blocked_id = p_b) or (blocker_id = p_b and blocked_id = p_a));
$$;
revoke all on function private.blocked_between(uuid, uuid) from public, anon, authenticated;

-- Whether the signed-in person and another have a block between them (for access rules).
create function public.blocked_with_me(p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and p_other is not null and p_other <> auth.uid()
     and private.blocked_between(auth.uid(), p_other);
$$;
revoke all on function public.blocked_with_me(uuid) from public, anon;
grant execute on function public.blocked_with_me(uuid) to authenticated;

create function public.block_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id = v_uid then
    raise exception 'CANNOT_BLOCK_SELF' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;
  perform private.enforce_rate_limit('block_user', 100, interval '1 hour');
  insert into public.user_blocks (blocker_id, blocked_id) values (v_uid, p_user_id) on conflict do nothing;
  delete from public.follows
   where (follower_id = v_uid and followee_id = p_user_id) or (follower_id = p_user_id and followee_id = v_uid);
end;
$$;

create function public.unblock_user(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_user_id;
$$;

-- The people I have blocked, most recent first.
create function public.my_blocked_people()
returns table (id uuid, name text, username text, avatar_url text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url, b.created_at
    from public.user_blocks b
    join public.profiles p on p.id = b.blocked_id
   where b.blocker_id = auth.uid()
   order by b.created_at desc;
$$;

revoke all on function public.block_user(uuid), public.unblock_user(uuid), public.my_blocked_people() from public, anon;
grant execute on function public.block_user(uuid), public.unblock_user(uuid), public.my_blocked_people() to authenticated;

-- Posts, stories and follows already go through this check: a block now hides them too.
create or replace function public.can_view_user_content(p_author uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_author = auth.uid()
      or (
        not private.blocked_between(auth.uid(), p_author)
        and exists (
          select 1 from public.profiles p
           where p.id = p_author
             and p.soft_deleted_at is null
             and (
               coalesce(p.is_private, false) = false
               or exists (
                 select 1 from public.follows f
                  where f.follower_id = auth.uid()
                    and f.followee_id = p_author
                    and f.status = 'ACCEPTED')
             )
        )
      );
$$;

create policy follows_not_blocked on public.follows
  as restrictive for insert to authenticated
  with check (not public.blocked_with_me(followee_id));

create policy sodia_post_comments_not_blocked on public.sodia_post_comments
  as restrictive for select to authenticated
  using (not public.blocked_with_me(user_id));
create policy sodia_post_comments_insert_not_blocked on public.sodia_post_comments
  as restrictive for insert to authenticated
  with check (not exists (
    select 1 from public.sodia_posts p where p.id = post_id and public.blocked_with_me(p.user_id)));
create policy sodia_post_likes_insert_not_blocked on public.sodia_post_likes
  as restrictive for insert to authenticated
  with check (not exists (
    select 1 from public.sodia_posts p where p.id = post_id and public.blocked_with_me(p.user_id)));

create policy notifications_not_blocked on public.notifications
  as restrictive for select to authenticated
  using (not public.blocked_with_me(actor_id));

-- No direct messages across a block (the rest as in migration 43).
create or replace function private.guard_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conv public.conversations%rowtype;
begin
  select * into v_conv from public.conversations where id = new.conversation_id;
  if v_conv.kind = 'DIRECT' and exists (
       select 1 from public.conversation_participants cp
        where cp.conversation_id = new.conversation_id
          and cp.user_id <> new.sender_id
          and private.blocked_between(new.sender_id, cp.user_id)) then
    raise exception 'BLOCKED' using errcode = '42501';
  end if;
  if new.attachment_path is not null then
    if v_conv.kind = 'FACILITY' then
      raise exception 'ATTACHMENTS_NOT_ALLOWED' using errcode = 'P0001',
        hint = 'Chats with a business are text only.';
    end if;
    -- The sender's own upload, in this chat's folder.
    if new.attachment_path not like new.conversation_id::text || '/' || new.sender_id::text || '/%' then
      raise exception 'ATTACHMENT_NOT_YOURS' using errcode = '42501';
    end if;
  end if;
  -- The chat's setting decides, whatever the app sent.
  new.expires_at := case when v_conv.kind <> 'FACILITY' and v_conv.disappear_after_seconds is not null
                         then now() + make_interval(secs => v_conv.disappear_after_seconds) end;
  return new;
end;
$$;

-- People search leaves out anyone with a block either way (otherwise as in migration 42).
create or replace function public.search_people(p_query text)
returns table (
  id uuid,
  name text,
  username text,
  avatar_url text,
  is_private boolean,
  follow_status text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_q text := lower(btrim(regexp_replace(coalesce(p_query, ''), '^@', '')));
  v_like text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_q) < 2 then
    return;
  end if;
  v_q := left(v_q, 50);
  perform private.enforce_rate_limit('people_search', 300, interval '1 hour');
  -- Typed % and _ are searched for as themselves.
  v_like := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');

  return query
  select p.id, p.name, p.username::text, p.avatar_url, coalesce(p.is_private, false),
         coalesce(f.status, 'NONE')
    from public.profiles p
    left join public.follows f on f.follower_id = v_uid and f.followee_id = p.id
   where p.id <> v_uid
     and p.soft_deleted_at is null
     and not private.blocked_between(v_uid, p.id)
     and (lower(p.username::text) like v_like || '%' or lower(p.name) like '%' || v_like || '%')
   order by
     case when lower(p.username::text) = v_q then 0
          when lower(p.username::text) like v_like || '%' then 1
          when lower(p.name) like v_like || '%' then 2
          else 3 end,
     (f.status is not null) desc,
     p.name
   limit 20;
end;
$$;

-- ---------------------------------------------------------------- reports
create table public.content_reports (
  id              bigint generated always as identity primary key,
  created_at      timestamptz not null default now(),
  reporter_id     uuid references public.profiles (id) on delete set null,
  target_kind     text not null check (target_kind in ('USER', 'POST', 'STORY', 'COMMENT', 'MESSAGE')),
  target_id       uuid not null,
  -- Whose it is: the person reported, or who posted or sent the item.
  target_user_id  uuid references public.profiles (id) on delete set null,
  reason          text not null check (reason in
                    ('SPAM', 'HARASSMENT', 'HATE', 'NUDITY', 'VIOLENCE', 'SELF_HARM', 'SCAM', 'IMPERSONATION', 'OTHER')),
  details         text check (details is null or char_length(details) <= 1000),
  -- What was reported, as it was then.
  snapshot        text check (snapshot is null or char_length(snapshot) <= 4000),
  snapshot_media  text check (snapshot_media is null or char_length(snapshot_media) <= 500),
  status          public.problem_report_status not null default 'NEW',
  taken_down_at   timestamptz,
  handled_at      timestamptz,
  handled_by      uuid references public.profiles (id) on delete set null
);
create unique index content_reports_once_idx on public.content_reports (reporter_id, target_kind, target_id);
create index content_reports_status_idx on public.content_reports (status, id desc);
alter table public.content_reports enable row level security;
revoke all on public.content_reports from public, anon, authenticated;
-- Reports are written and read only through the functions below.

create function public.report_content(p_kind text, p_target_id uuid, p_reason text, p_details text default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_snapshot text;
  v_media text;
  v_details text := nullif(btrim(coalesce(p_details, '')), '');
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_reason not in ('SPAM', 'HARASSMENT', 'HATE', 'NUDITY', 'VIOLENCE', 'SELF_HARM', 'SCAM', 'IMPERSONATION', 'OTHER') then
    raise exception 'INVALID_REASON' using errcode = '22023';
  end if;
  if char_length(coalesce(v_details, '')) > 1000 then
    raise exception 'DETAILS_TOO_LONG' using errcode = '22023';
  end if;

  -- Only what the reporter can see, and not their own.
  if p_kind = 'USER' then
    select id, coalesce(nullif(name, ''), '') || ' (@' || coalesce(username::text, '') || ')' || coalesce(E'\n' || bio, ''),
           avatar_url
      into v_owner, v_snapshot, v_media
      from public.profiles where id = p_target_id and soft_deleted_at is null;
  elsif p_kind = 'POST' then
    select user_id, content, media_url into v_owner, v_snapshot, v_media
      from public.sodia_posts where id = p_target_id and public.can_view_user_content(user_id);
  elsif p_kind = 'STORY' then
    select user_id, caption, media_url into v_owner, v_snapshot, v_media
      from public.sodia_stories where id = p_target_id and public.can_view_user_content(user_id);
  elsif p_kind = 'COMMENT' then
    select c.user_id, c.body into v_owner, v_snapshot
      from public.sodia_post_comments c
      join public.sodia_posts p on p.id = c.post_id
     where c.id = p_target_id and public.can_view_user_content(p.user_id);
  elsif p_kind = 'MESSAGE' then
    select m.sender_id, m.body, m.attachment_path into v_owner, v_snapshot, v_media
      from public.messages m
     where m.id = p_target_id and m.sender_kind = 'USER' and m.unsent_at is null
       and (m.expires_at is null or m.expires_at > now())
       and public.is_conversation_participant(m.conversation_id);
  else
    raise exception 'INVALID_KIND' using errcode = '22023';
  end if;
  if v_owner is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_owner = v_uid then
    raise exception 'CANNOT_REPORT_SELF' using errcode = 'P0001';
  end if;

  select id into v_id from public.content_reports
   where reporter_id = v_uid and target_kind = p_kind and target_id = p_target_id;
  if v_id is not null then
    return v_id;
  end if;
  perform private.enforce_rate_limit('content_report', 20, interval '1 hour');
  insert into public.content_reports
    (reporter_id, target_kind, target_id, target_user_id, reason, details, snapshot, snapshot_media)
  values (v_uid, p_kind, p_target_id, v_owner, p_reason, v_details, left(v_snapshot, 4000), left(v_media, 500))
  returning id into v_id;
  return v_id;
end;
$$;

-- The GetPhysical team's inbox of reported content, newest first.
create function public.content_report_inbox(
  p_status public.problem_report_status default null,
  p_before bigint default null,
  p_limit integer default 50
)
returns table (
  id bigint,
  created_at timestamptz,
  target_kind text,
  target_id uuid,
  reason text,
  details text,
  snapshot text,
  snapshot_media text,
  status public.problem_report_status,
  taken_down_at timestamptz,
  still_there boolean,
  reports_on_target integer,
  reporter_name text,
  target_user_id uuid,
  target_user_name text,
  target_user_username text,
  handled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select r.id, r.created_at, r.target_kind, r.target_id, r.reason, r.details, r.snapshot, r.snapshot_media,
         r.status, r.taken_down_at,
         case r.target_kind
           when 'POST' then exists (select 1 from public.sodia_posts x where x.id = r.target_id)
           when 'STORY' then exists (select 1 from public.sodia_stories x where x.id = r.target_id and x.expires_at > now())
           when 'COMMENT' then exists (select 1 from public.sodia_post_comments x where x.id = r.target_id)
           when 'MESSAGE' then exists (select 1 from public.messages x where x.id = r.target_id and x.unsent_at is null)
           else exists (select 1 from public.profiles x where x.id = r.target_id and x.soft_deleted_at is null)
         end,
         (select count(*)::integer from public.content_reports o
           where o.target_kind = r.target_kind and o.target_id = r.target_id),
         coalesce(nullif(rp.name, ''), '@' || rp.username::text, 'Deleted account'),
         r.target_user_id,
         coalesce(nullif(tp.name, ''), 'Deleted account'),
         tp.username::text,
         r.handled_at
    from public.content_reports r
    left join public.profiles rp on rp.id = r.reporter_id
    left join public.profiles tp on tp.id = r.target_user_id
   where (p_status is null or r.status = p_status)
     and (p_before is null or r.id < p_before)
   order by r.id desc
   limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

create function public.set_content_report_status(p_id bigint, p_status public.problem_report_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.content_reports
     set status = p_status,
         handled_at = case when p_status = 'NEW' then null else now() end,
         handled_by = case when p_status = 'NEW' then null else auth.uid() end
   where id = p_id;
  if not found then
    raise exception 'REPORT_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

-- Takes a reported post, story or comment down, and resolves every report of it.
create function public.take_down_reported_content(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report public.content_reports%rowtype;
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select * into v_report from public.content_reports where id = p_id;
  if not found then
    raise exception 'REPORT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_report.target_kind = 'POST' then
    delete from public.sodia_posts where id = v_report.target_id;
  elsif v_report.target_kind = 'STORY' then
    delete from public.sodia_stories where id = v_report.target_id;
  elsif v_report.target_kind = 'COMMENT' then
    delete from public.sodia_post_comments where id = v_report.target_id;
  else
    raise exception 'CANNOT_TAKE_DOWN' using errcode = 'P0001',
      hint = 'People and messages cannot be taken down here.';
  end if;
  update public.content_reports
     set status = 'RESOLVED', taken_down_at = now(), handled_at = now(), handled_by = auth.uid()
   where target_kind = v_report.target_kind and target_id = v_report.target_id;
end;
$$;

revoke all on function
  public.report_content(text, uuid, text, text),
  public.content_report_inbox(public.problem_report_status, bigint, integer),
  public.set_content_report_status(bigint, public.problem_report_status),
  public.take_down_reported_content(bigint)
  from public, anon;
grant execute on function
  public.report_content(text, uuid, text, text),
  public.content_report_inbox(public.problem_report_status, bigint, integer),
  public.set_content_report_status(bigint, public.problem_report_status),
  public.take_down_reported_content(bigint)
  to authenticated;
