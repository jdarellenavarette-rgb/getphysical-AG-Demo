-- =============================================================================
-- GetPhysical — customizable profiles, and friends
--
-- People: a profile photo and a cover photo (uploaded with the app, into the
-- person's own folder of post-media), name, username, bio, city, a website and
-- the sports they do.
--
-- Businesses: a logo and a cover photo (uploaded in the Business Suite into the
-- business's folder of a new public business-media bucket), and how to reach
-- them: phone, email, website.
--
-- Friends: two people are friends once one asks and the other confirms. Either
-- can cancel a request, decline one, or unfriend. Requests and acceptances show
-- in Activity and as push notifications. A block ends a friendship and stops
-- requests. Following stays as it is, alongside.
-- =============================================================================

-- ---------------------------------------------------------------- people
alter table public.profiles
  add column city text check (city is null or char_length(city) <= 60),
  add column website_url text check (website_url is null or (char_length(website_url) <= 200 and website_url ~ '^https?://')),
  add column sports text[] check (sports is null or (cardinality(sports) <= 8 and char_length(array_to_string(sports, ',')) <= 240));

grant select (city, website_url, sports) on public.profiles to authenticated;
grant update (city, website_url, sports) on public.profiles to authenticated;

-- A profile or cover photo a person sets is one of their own uploads (sign-in may still bring one in).
create function private.guard_profile_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if new.avatar_url is distinct from old.avatar_url and new.avatar_url is not null
       and position('/storage/v1/object/public/post-media/' || new.id::text || '/' in new.avatar_url) = 0 then
      raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023', hint = 'Upload the photo with the app first.';
    end if;
    if new.cover_url is distinct from old.cover_url and new.cover_url is not null
       and position('/storage/v1/object/public/post-media/' || new.id::text || '/' in new.cover_url) = 0 then
      raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023', hint = 'Upload the photo with the app first.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_media
  before update on public.profiles
  for each row execute function private.guard_profile_media();

-- ---------------------------------------------------------------- businesses
alter table public.facilities
  add column contact_phone text check (contact_phone is null or contact_phone ~ '^[0-9+() -]{6,30}$'),
  add column contact_email text check (contact_email is null or (char_length(contact_email) <= 120 and contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  add column website_url text check (website_url is null or (char_length(website_url) <= 200 and website_url ~ '^https?://'));

grant update (contact_phone, contact_email, website_url) on public.facilities to authenticated;

-- A business's logo and cover are its own uploads.
create function private.guard_facility_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if new.logo_url is distinct from old.logo_url and new.logo_url is not null
       and position('/storage/v1/object/public/business-media/' || new.id || '/' in new.logo_url) = 0 then
      raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023', hint = 'Upload the logo in the Business Suite first.';
    end if;
    if new.cover_url is distinct from old.cover_url and new.cover_url is not null
       and position('/storage/v1/object/public/business-media/' || new.id || '/' in new.cover_url) = 0 then
      raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023', hint = 'Upload the cover in the Business Suite first.';
    end if;
  end if;
  return new;
end;
$$;

create trigger facilities_guard_media
  before update on public.facilities
  for each row execute function private.guard_facility_media();

do $$
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('business-media', 'business-media', true, 10485760,
          array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
  on conflict (id) do update
    set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  -- The business's owner and admins upload and remove in its own folder.
  execute $p$
    create policy business_media_upload on storage.objects
      for insert to authenticated
      with check (bucket_id = 'business-media' and public.is_facility_admin((storage.foldername(name))[1]))
  $p$;
  execute $p$
    create policy business_media_delete on storage.objects
      for delete to authenticated
      using (bucket_id = 'business-media' and public.is_facility_admin((storage.foldername(name))[1]))
  $p$;
end;
$$;

-- ---------------------------------------------------------------- friends
create table public.friendships (
  user_a       uuid not null references public.profiles (id) on delete cascade,
  user_b       uuid not null references public.profiles (id) on delete cascade,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED')),
  created_at   timestamptz not null default now(),
  accepted_at  timestamptz,
  primary key (user_a, user_b),
  check (user_a < user_b),
  check (requested_by in (user_a, user_b))
);
create index friendships_b_idx on public.friendships (user_b);
alter table public.friendships enable row level security;
revoke all on public.friendships from public, anon, authenticated;
grant select on public.friendships to authenticated;
-- Each person sees their own friendships and requests; friends lists go through friends_of().
create policy friendships_own on public.friendships
  for select to authenticated using (auth.uid() in (user_a, user_b));

-- NONE, OUTGOING (I asked), INCOMING (they asked) or FRIENDS, between me and someone.
create function public.friendship_status(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case when f.status = 'ACCEPTED' then 'FRIENDS'
                when f.requested_by = auth.uid() then 'OUTGOING'
                else 'INCOMING' end
      from public.friendships f
     where f.user_a = least(auth.uid(), p_user) and f.user_b = greatest(auth.uid(), p_user)), 'NONE');
$$;

-- Ask someone to be friends, or confirm their request if they already asked. Returns the new status.
create function public.send_friend_request(p_user uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.friendships%rowtype;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_user is null or p_user = v_uid then
    raise exception 'CANNOT_FRIEND_SELF' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user and soft_deleted_at is null)
     or private.blocked_between(v_uid, p_user) then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into v_row from public.friendships
   where user_a = least(v_uid, p_user) and user_b = greatest(v_uid, p_user)
   for update;
  if found then
    if v_row.status = 'PENDING' and v_row.requested_by = p_user then
      return public.respond_friend_request(p_user, true);
    end if;
    return public.friendship_status(p_user);
  end if;
  perform private.enforce_rate_limit('friend_request', 50, interval '1 hour');
  insert into public.friendships (user_a, user_b, requested_by)
  values (least(v_uid, p_user), greatest(v_uid, p_user), v_uid);
  insert into public.notifications (user_id, actor_id, kind)
  values (p_user, v_uid, 'FRIEND_REQUEST')
  on conflict do nothing;
  return 'OUTGOING';
end;
$$;

-- Confirm (true) or delete (false) a request someone sent me.
create function public.respond_friend_request(p_user uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not exists (
    select 1 from public.friendships
     where user_a = least(v_uid, p_user) and user_b = greatest(v_uid, p_user)
       and status = 'PENDING' and requested_by = p_user) then
    raise exception 'NO_REQUEST' using errcode = 'P0002';
  end if;
  delete from public.notifications where user_id = v_uid and actor_id = p_user and kind = 'FRIEND_REQUEST';
  if not p_accept then
    delete from public.friendships where user_a = least(v_uid, p_user) and user_b = greatest(v_uid, p_user);
    return 'NONE';
  end if;
  update public.friendships set status = 'ACCEPTED', accepted_at = now()
   where user_a = least(v_uid, p_user) and user_b = greatest(v_uid, p_user);
  insert into public.notifications (user_id, actor_id, kind)
  values (p_user, v_uid, 'FRIEND_ACCEPTED')
  on conflict do nothing;
  return 'FRIENDS';
end;
$$;

-- Take back a request I sent, or unfriend. Either way, nothing is left between us.
create function public.remove_friend(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  delete from public.friendships where user_a = least(v_uid, p_user) and user_b = greatest(v_uid, p_user);
  delete from public.notifications
   where kind in ('FRIEND_REQUEST', 'FRIEND_ACCEPTED')
     and ((user_id = p_user and actor_id = v_uid) or (user_id = v_uid and actor_id = p_user));
end;
$$;

-- Someone's friends, when their profile can be seen. Mine first if they are mutual.
create function public.friends_of(p_user uuid)
returns table (id uuid, name text, username text, avatar_url text, mutual boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url,
         p.id <> auth.uid() and exists (
           select 1 from public.friendships m
            where m.status = 'ACCEPTED'
              and m.user_a = least(auth.uid(), p.id) and m.user_b = greatest(auth.uid(), p.id))
    from public.friendships f
    join public.profiles p on p.id = case when f.user_a = p_user then f.user_b else f.user_a end
   where p_user in (f.user_a, f.user_b) and f.status = 'ACCEPTED'
     and p.soft_deleted_at is null
     and public.can_view_user_content(p_user)
     and not private.blocked_between(auth.uid(), p.id)
   order by 5 desc, p.name
   limit 500;
$$;

-- Requests waiting for me, newest first.
create function public.my_friend_requests()
returns table (id uuid, name text, username text, avatar_url text, requested_at timestamptz, mutual_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url, f.created_at,
         (select count(*)::integer
            from public.friendships x
            join public.friendships y
              on y.status = 'ACCEPTED'
             and (case when y.user_a = p.id then y.user_b else y.user_a end)
               = (case when x.user_a = auth.uid() then x.user_b else x.user_a end)
             and p.id in (y.user_a, y.user_b)
           where x.status = 'ACCEPTED' and auth.uid() in (x.user_a, x.user_b))
    from public.friendships f
    join public.profiles p on p.id = f.requested_by
   where auth.uid() in (f.user_a, f.user_b) and f.requested_by <> auth.uid() and f.status = 'PENDING'
     and p.soft_deleted_at is null
   order by f.created_at desc
   limit 200;
$$;

-- Everything a profile's header needs, in one call.
create function public.profile_summary(p_user uuid)
returns table (
  id uuid,
  name text,
  username text,
  avatar_url text,
  cover_url text,
  bio text,
  city text,
  website_url text,
  sports text[],
  is_private boolean,
  can_view boolean,
  friends integer,
  followers integer,
  following integer,
  posts integer,
  mutual_friends integer,
  friendship text,
  follow_status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url, p.cover_url, p.bio, p.city, p.website_url, p.sports,
         coalesce(p.is_private, false),
         public.can_view_user_content(p.id),
         (select count(*)::integer from public.friendships f
           where f.status = 'ACCEPTED' and p.id in (f.user_a, f.user_b)),
         (select count(*)::integer from public.follows f where f.followee_id = p.id and f.status = 'ACCEPTED'),
         (select count(*)::integer from public.follows f where f.follower_id = p.id and f.status = 'ACCEPTED'),
         (select count(*)::integer from public.sodia_posts s
           where s.user_id = p.id and public.can_view_user_content(p.id)),
         case when p.id = auth.uid() then 0 else (
           select count(*)::integer
             from public.friendships x
             join public.friendships y
               on y.status = 'ACCEPTED'
              and (case when y.user_a = p.id then y.user_b else y.user_a end)
                = (case when x.user_a = auth.uid() then x.user_b else x.user_a end)
              and p.id in (y.user_a, y.user_b)
            where x.status = 'ACCEPTED' and auth.uid() in (x.user_a, x.user_b)) end,
         public.friendship_status(p.id),
         coalesce((select f.status from public.follows f where f.follower_id = auth.uid() and f.followee_id = p.id), 'NONE')
    from public.profiles p
   where p.id = p_user and p.soft_deleted_at is null
     and (p.id = auth.uid() or not private.blocked_between(auth.uid(), p.id));
$$;

revoke all on function
  public.friendship_status(uuid),
  public.send_friend_request(uuid),
  public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid),
  public.friends_of(uuid),
  public.my_friend_requests(),
  public.profile_summary(uuid)
  from public, anon;
grant execute on function
  public.friendship_status(uuid),
  public.send_friend_request(uuid),
  public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid),
  public.friends_of(uuid),
  public.my_friend_requests(),
  public.profile_summary(uuid)
  to authenticated;

-- A block ends any friendship or request between the two.
create function private.unfriend_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.friendships
   where user_a = least(new.blocker_id, new.blocked_id) and user_b = greatest(new.blocker_id, new.blocked_id);
  return new;
end;
$$;

create trigger user_blocks_unfriend
  after insert on public.user_blocks
  for each row execute function private.unfriend_on_block();

-- ---------------------------------------------------------------- activity
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'LIKE', 'COMMENT', 'FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW_ACCEPTED', 'COACH_INVITE', 'FRIEND_REQUEST', 'FRIEND_ACCEPTED'));
drop index public.notifications_once;
create unique index notifications_once on public.notifications (user_id, actor_id, kind, coalesce(post_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where kind in ('LIKE', 'FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW_ACCEPTED', 'COACH_INVITE', 'FRIEND_REQUEST', 'FRIEND_ACCEPTED');

create or replace function public.my_notifications()
returns table (
  id uuid,
  kind text,
  actor_id uuid,
  actor_name text,
  actor_avatar text,
  post_id uuid,
  post_media text,
  excerpt text,
  created_at timestamptz,
  read_at timestamptz,
  request_open boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.kind, n.actor_id,
         coalesce(nullif(a.name, ''), a.username::text, 'Someone'), a.avatar_url,
         n.post_id, p.media_url, n.excerpt, n.created_at, n.read_at,
         -- A follow or friend request can still be answered while it is waiting.
         (n.kind = 'FOLLOW_REQUEST' and exists (
            select 1 from public.follows f
             where f.follower_id = n.actor_id and f.followee_id = n.user_id and f.status = 'PENDING'))
         or (n.kind = 'FRIEND_REQUEST' and exists (
            select 1 from public.friendships f
             where f.user_a = least(n.actor_id, n.user_id) and f.user_b = greatest(n.actor_id, n.user_id)
               and f.status = 'PENDING' and f.requested_by = n.actor_id))
    from public.notifications n
    join public.profiles a on a.id = n.actor_id and a.soft_deleted_at is null
    left join public.sodia_posts p on p.id = n.post_id
   where n.user_id = auth.uid() and n.created_at > now() - interval '90 days'
   order by n.created_at desc
   limit 100;
$$;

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
   where n.id = any (p_ids) and n.kind <> 'LIKE';
$$;
