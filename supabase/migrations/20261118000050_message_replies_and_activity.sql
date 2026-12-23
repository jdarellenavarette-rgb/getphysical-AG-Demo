-- Messages, as in Meta's apps: swipe to reply, "typing…" and "Active now".
--
-- 1. A message can quote an earlier message in the same chat (reply_to_id).
-- 2. Activity status: when someone was last in the app, shown only to the people
--    they have a direct chat with, and only while both keep it on (as on Instagram,
--    turning yours off also hides everyone else's from you).
-- 3. Typing: realtime broadcasts on a private channel "typing:<conversation id>",
--    which only the chat's own people can send on or listen to.

-- 1. Replies ------------------------------------------------------------------
alter table public.messages
  add column reply_to_id uuid references public.messages (id) on delete set null;
grant insert (reply_to_id) on public.messages to authenticated;
create index messages_reply_to_idx on public.messages (reply_to_id) where reply_to_id is not null;

create function private.guard_message_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reply_to_id is not null and not exists (
       select 1 from public.messages m
        where m.id = new.reply_to_id and m.conversation_id = new.conversation_id) then
    raise exception 'BAD_REPLY' using errcode = 'P0001', hint = 'A reply must quote a message in the same chat.';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_message_reply() from public, anon, authenticated;
create trigger messages_guard_reply before insert on public.messages
  for each row execute function private.guard_message_reply();

-- 2. Activity status ------------------------------------------------------------
create table public.member_activity (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_active_at timestamptz not null default now(),
  show_status boolean not null default true
);
alter table public.member_activity enable row level security;
-- No table access: only the functions below read or write it.
revoke all on public.member_activity from public, anon, authenticated;

-- Called by the app while it is open (about once a minute).
create function public.touch_activity()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.member_activity (user_id, last_active_at)
  select auth.uid(), now() where auth.uid() is not null
  on conflict (user_id) do update set last_active_at = now();
$$;
revoke all on function public.touch_activity() from public, anon;
grant execute on function public.touch_activity() to authenticated;

create function public.set_activity_status(p_show boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.member_activity (user_id, show_status)
  select auth.uid(), p_show where auth.uid() is not null
  on conflict (user_id) do update set show_status = excluded.show_status;
$$;
revoke all on function public.set_activity_status(boolean) from public, anon;
grant execute on function public.set_activity_status(boolean) to authenticated;

create function public.my_activity_status()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select show_status from public.member_activity where user_id = auth.uid()), true);
$$;
revoke all on function public.my_activity_status() from public, anon;
grant execute on function public.my_activity_status() to authenticated;

-- When each of these people was last active, for those you have a direct chat with,
-- where both of you show your status and neither has blocked the other.
create function public.activity_of(p_user_ids uuid[])
returns table (user_id uuid, last_active_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.user_id, a.last_active_at
    from public.member_activity a
   where a.user_id = any (p_user_ids[1:100])
     and a.user_id <> auth.uid()
     and a.show_status
     and public.my_activity_status()
     and not public.blocked_with_me(a.user_id)
     and exists (
       select 1
         from public.conversations c
         join public.conversation_participants me on me.conversation_id = c.id and me.user_id = auth.uid()
         join public.conversation_participants them on them.conversation_id = c.id and them.user_id = a.user_id
        where c.kind = 'DIRECT');
$$;
revoke all on function public.activity_of(uuid[]) from public, anon;
grant execute on function public.activity_of(uuid[]) to authenticated;

-- A deleted account leaves no activity behind.
create function private.purge_deleted_account_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.member_activity where user_id = new.id;
  return null;
end;
$$;
create trigger profiles_purge_activity
  after update of soft_deleted_at on public.profiles
  for each row when (old.soft_deleted_at is null and new.soft_deleted_at is not null)
  execute function private.purge_deleted_account_activity();
revoke all on function private.purge_deleted_account_activity() from public, anon, authenticated;

-- 3. Typing ---------------------------------------------------------------------
-- The chat a "typing:<conversation id>" topic belongs to; null for any other topic.
create function public.typing_conversation(p_topic text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case when p_topic ~ '^typing:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then substring(p_topic from 8)::uuid end;
$$;
revoke all on function public.typing_conversation(text) from public, anon;
grant execute on function public.typing_conversation(text) to authenticated;

-- Realtime's own table exists on the hosted project; local test databases lack it.
do $$
begin
  if to_regclass('realtime.messages') is not null then
    execute $p$
      create policy chat_typing_listen on realtime.messages
        for select to authenticated
        using (public.is_conversation_participant(public.typing_conversation(realtime.topic())))
    $p$;
    execute $p$
      create policy chat_typing_send on realtime.messages
        for insert to authenticated
        with check (
          extension = 'broadcast'
          and public.is_conversation_participant(public.typing_conversation(realtime.topic()))
        )
    $p$;
  end if;
end;
$$;
