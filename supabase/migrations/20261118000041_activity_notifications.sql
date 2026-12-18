-- =============================================================================
-- GetPhysical — the Activity list
--
-- The app's Activity screen was an empty placeholder. People now see who
-- liked or commented on their posts, who followed them, who asked to follow
-- their private profile (and can accept or decline there; until now such a
-- request could never be answered), when a request of theirs was accepted,
-- and when a coach invited them. Comments, follows, follow requests and coach
-- invitations also arrive as push notifications; likes only appear in the
-- list, so a popular post does not buzz the phone all day.
--
-- Rows are written by triggers, never by the app; people read and mark their
-- own. Unliking removes the like's entry; undoing a follow removes the follow
-- entry. Entries older than 90 days are of no use and are not shown.
-- =============================================================================

create table public.notifications (
  id         uuid primary key default extensions.gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  actor_id   uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('LIKE', 'COMMENT', 'FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW_ACCEPTED', 'COACH_INVITE')),
  post_id    uuid references public.sodia_posts (id) on delete cascade,
  -- What the comment said, as it was when it was written (shortened).
  excerpt    text check (excerpt is null or char_length(excerpt) <= 140),
  created_at timestamptz not null default now(),
  read_at    timestamptz,
  check (user_id <> actor_id)
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);
-- One entry per like, per follow and per invitation: doing it again does not repeat it.
create unique index notifications_once on public.notifications (user_id, actor_id, kind, coalesce(post_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where kind in ('LIKE', 'FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW_ACCEPTED', 'COACH_INVITE');

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy notifications_read_own on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_mark_own on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- writing entries
create function private.notify(p_user uuid, p_actor uuid, p_kind text, p_post uuid default null, p_excerpt text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user is null or p_actor is null or p_user = p_actor then
    return;
  end if;
  insert into public.notifications (user_id, actor_id, kind, post_id, excerpt)
  values (p_user, p_actor, p_kind, p_post,
          case when p_excerpt is null then null
               when char_length(p_excerpt) > 140 then left(p_excerpt, 139) || '…'
               else p_excerpt end)
  on conflict do nothing;
end;
$$;

create function private.notify_like()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify((select p.user_id from public.sodia_posts p where p.id = new.post_id), new.user_id, 'LIKE', new.post_id);
    return null;
  end if;
  delete from public.notifications n
   where n.kind = 'LIKE' and n.actor_id = old.user_id and n.post_id = old.post_id;
  return null;
end;
$$;

create trigger sodia_post_likes_notify
  after insert or delete on public.sodia_post_likes
  for each row execute function private.notify_like();

create function private.notify_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.notify((select p.user_id from public.sodia_posts p where p.id = new.post_id),
                         new.user_id, 'COMMENT', new.post_id, new.body);
  return null;
end;
$$;

create trigger sodia_post_comments_notify
  after insert on public.sodia_post_comments
  for each row execute function private.notify_comment();

create function private.notify_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify(new.followee_id, new.follower_id,
                           case when new.status = 'PENDING' then 'FOLLOW_REQUEST' else 'FOLLOW' end);
  elsif tg_op = 'UPDATE' then
    if old.status = 'PENDING' and new.status = 'ACCEPTED' then
      -- The request is answered: it becomes a follower, and the person who asked is told.
      update public.notifications set kind = 'FOLLOW'
       where user_id = new.followee_id and actor_id = new.follower_id and kind = 'FOLLOW_REQUEST';
      perform private.notify(new.follower_id, new.followee_id, 'FOLLOW_ACCEPTED');
    end if;
  else
    delete from public.notifications n
     where n.user_id = old.followee_id and n.actor_id = old.follower_id and n.kind in ('FOLLOW', 'FOLLOW_REQUEST');
  end if;
  return null;
end;
$$;

create trigger follows_notify
  after insert or update of status or delete on public.follows
  for each row execute function private.notify_follow();

create function private.notify_coach_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'PENDING' and (tg_op = 'INSERT' or old.status is distinct from 'PENDING') then
    perform private.notify(new.client_id, new.coach_id, 'COACH_INVITE');
  end if;
  return null;
end;
$$;

create trigger coach_clients_notify
  after insert or update of status on public.coach_clients
  for each row execute function private.notify_coach_invite();

-- ---------------------------------------------------------------- reading them
/** The latest 100 entries of the last 90 days, with who did it and the post it was about. */
create function public.my_notifications()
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
         -- A follow request can still be answered while it is waiting.
         n.kind = 'FOLLOW_REQUEST' and exists (
           select 1 from public.follows f
            where f.follower_id = n.actor_id and f.followee_id = n.user_id and f.status = 'PENDING')
    from public.notifications n
    join public.profiles a on a.id = n.actor_id and a.soft_deleted_at is null
    left join public.sodia_posts p on p.id = n.post_id
   where n.user_id = auth.uid() and n.created_at > now() - interval '90 days'
   order by n.created_at desc
   limit 100;
$$;

create function public.mark_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null;
$$;

revoke all on function public.my_notifications(), public.mark_notifications_read() from public, anon;
grant execute on function public.my_notifications(), public.mark_notifications_read() to authenticated;

-- ---------------------------------------------------------------- push
-- Sends notifications already in the push service's format, at most 100 per request.
create function private.send_push(p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total int := jsonb_array_length(coalesce(p_payload, '[]'::jsonb));
  v_from int := 0;
begin
  if v_total = 0 or to_regprocedure('net.http_post(text, jsonb, jsonb, jsonb, integer)') is null then
    return;
  end if;
  while v_from < v_total loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := (select jsonb_agg(e.value order by e.ordinality)
                 from jsonb_array_elements(p_payload) with ordinality e
                where e.ordinality > v_from and e.ordinality <= v_from + 100),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
    );
    v_from := v_from + 100;
  end loop;
end;
$$;

/** The push notifications for new Activity entries: every kind but likes. */
create function private.activity_push_payload(p_ids uuid[])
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

create function private.send_activity_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.send_push(private.activity_push_payload(array(select id from new_notifications)));
  return null;
exception when others then
  raise warning 'Push notifications not sent: %', sqlerrm;
  return null;
end;
$$;

create trigger notifications_send_push
  after insert on public.notifications
  referencing new table as new_notifications
  for each statement execute function private.send_activity_push();

revoke all on function private.notify(uuid, uuid, text, uuid, text), private.send_push(jsonb),
  private.activity_push_payload(uuid[]) from public, anon, authenticated;

-- =============================================================================
-- Expired stories: their photos stayed in public storage for good. The app now
-- asks for its member's own expired stories when they open it, removes each
-- photo from storage (only the owner may), then removes the story.
-- =============================================================================
create function public.my_expired_stories()
returns table (id uuid, media_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.media_url
    from public.sodia_stories s
   where s.user_id = auth.uid() and s.expires_at <= now()
   order by s.expires_at
   limit 50;
$$;

create function public.forget_expired_stories(p_ids uuid[])
returns integer
language sql
security definer
set search_path = ''
as $$
  with gone as (
    delete from public.sodia_stories s
     where s.id = any (p_ids) and s.user_id = auth.uid() and s.expires_at <= now()
    returning 1
  )
  select count(*)::integer from gone;
$$;

revoke all on function public.my_expired_stories(), public.forget_expired_stories(uuid[]) from public, anon;
grant execute on function public.my_expired_stories(), public.forget_expired_stories(uuid[]) to authenticated;
