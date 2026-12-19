-- =============================================================================
-- GetPhysical — unsend, delete for me, edit, and reactions in chats
--
-- In a chat between members (direct or group):
--   * Unsend: the sender removes a message for everyone, at any time. Its text
--     and attachment are wiped from the database (the file is removed from
--     storage by the sender's app); the chat shows "Message unsent" in its place.
--   * Edit: the sender changes the text or caption of a message within 48 hours.
--     The chat shows "edited". Earlier wording is not kept.
--   * React: each person may put one emoji on a message, from a fixed set, and
--     change or take it back.
-- In any chat, a person may delete a message for themselves only: it is hidden
-- from them and stays for the others.
--
-- Chats with a business keep their records, as for disappearing messages: no
-- unsend, edit or reactions there.
-- =============================================================================

-- ---------------------------------------------------------------- columns
alter table public.messages
  add column edited_at timestamptz,
  add column unsent_at timestamptz;

-- An unsent message keeps its place in the chat with nothing in it.
alter table public.messages drop constraint messages_body_check;
alter table public.messages add constraint messages_body_check check (
  char_length(body) <= 4000
  and (char_length(btrim(body)) >= 1 or attachment_path is not null or unsent_at is not null));

-- Messages change only through the functions below, and only in what they may change.
create or replace function private.messages_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and old.expires_at is not null and old.expires_at <= now() then
    return old;
  end if;
  if tg_op = 'UPDATE'
     and coalesce(current_setting('getphysical.message_change', true), '') = 'on'
     and new.id = old.id
     and new.conversation_id = old.conversation_id
     and new.sender_id = old.sender_id
     and new.sender_kind = old.sender_kind
     and new.broadcast_id is not distinct from old.broadcast_id
     and new.created_at is not distinct from old.created_at
     and new.expires_at is not distinct from old.expires_at then
    return new;
  end if;
  raise exception 'RECORD_IS_APPEND_ONLY' using errcode = 'P0001';
end;
$$;

-- The message a person may change: their own, in a member chat, still there.
create function private.own_member_message(p_message_id uuid)
returns public.messages
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_message public.messages%rowtype;
  v_kind public.conversation_kind;
begin
  select * into v_message from public.messages where id = p_message_id;
  if not found or (v_message.expires_at is not null and v_message.expires_at <= now()) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_message.sender_id <> auth.uid() or v_message.sender_kind <> 'USER' or v_message.broadcast_id is not null then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select kind into v_kind from public.conversations where id = v_message.conversation_id;
  if v_kind = 'FACILITY' then
    raise exception 'NOT_AVAILABLE' using errcode = 'P0001', hint = 'Chats with a business keep their messages.';
  end if;
  if v_message.unsent_at is not null then
    raise exception 'ALREADY_UNSENT' using errcode = 'P0001';
  end if;
  return v_message;
end;
$$;

revoke all on function private.own_member_message(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- unsend
create function public.unsend_message(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message public.messages%rowtype;
begin
  v_message := private.own_member_message(p_message_id);
  if v_message.attachment_path is not null then
    insert into private.message_files_to_remove (path, owner_id)
    values (v_message.attachment_path, v_message.sender_id)
    on conflict do nothing;
  end if;
  perform set_config('getphysical.message_change', 'on', true);
  update public.messages
     set body = '', attachment_kind = null, attachment_path = null, attachment_name = null,
         attachment_size = null, attachment_mime = null, edited_at = null, unsent_at = now()
   where id = p_message_id;
  perform set_config('getphysical.message_change', 'off', true);
  update public.message_reactions set emoji = null, updated_at = now()
   where message_id = p_message_id and emoji is not null;
end;
$$;

-- ---------------------------------------------------------------- edit
create function public.edit_message(p_message_id uuid, p_body text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message public.messages%rowtype;
  v_body text := btrim(coalesce(p_body, ''));
  v_now timestamptz := now();
begin
  v_message := private.own_member_message(p_message_id);
  if v_message.created_at < v_now - interval '48 hours' then
    raise exception 'EDIT_WINDOW_OVER' using errcode = 'P0001', hint = 'Messages can be edited for 48 hours.';
  end if;
  if char_length(v_body) > 4000 or (v_body = '' and v_message.attachment_path is null) then
    raise exception 'INVALID_BODY' using errcode = '22023';
  end if;
  if v_body = v_message.body then
    return v_message.edited_at;
  end if;
  perform set_config('getphysical.message_change', 'on', true);
  update public.messages set body = v_body, edited_at = v_now where id = p_message_id;
  perform set_config('getphysical.message_change', 'off', true);
  return v_now;
end;
$$;

revoke all on function public.unsend_message(uuid), public.edit_message(uuid, text) from public, anon;
grant execute on function public.unsend_message(uuid), public.edit_message(uuid, text) to authenticated;

-- ---------------------------------------------------------------- delete for me
create table public.message_hidden (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message_id uuid not null references public.messages (id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
create index message_hidden_message_idx on public.message_hidden (message_id);
alter table public.message_hidden enable row level security;
revoke all on public.message_hidden from public, anon, authenticated;
grant select on public.message_hidden to authenticated;
create policy message_hidden_own on public.message_hidden
  for select to authenticated using (user_id = auth.uid());

create policy messages_not_hidden on public.messages
  as restrictive for select to authenticated
  using (not exists (
    select 1 from public.message_hidden h where h.user_id = auth.uid() and h.message_id = messages.id));

create function public.delete_message_for_me(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conversation uuid;
begin
  select conversation_id into v_conversation from public.messages where id = p_message_id;
  if v_conversation is null or not public.can_access_conversation(v_conversation) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.message_hidden (user_id, message_id)
  values (auth.uid(), p_message_id)
  on conflict do nothing;
end;
$$;

revoke all on function public.delete_message_for_me(uuid) from public, anon;
grant execute on function public.delete_message_for_me(uuid) to authenticated;

-- ---------------------------------------------------------------- reactions
-- One emoji per person per message. Taking it back sets it to null rather than
-- deleting the row, so live updates go only to people who can see the chat (a
-- removed row would be announced to every listener, by its number alone).
create table public.message_reactions (
  id bigint generated always as identity primary key,
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  emoji text check (emoji in ('❤️', '👍', '😂', '😮', '😢', '🔥', '💪')),
  updated_at timestamptz not null default now(),
  unique (message_id, user_id)
);
create index message_reactions_conversation_idx on public.message_reactions (conversation_id);
alter table public.message_reactions enable row level security;
revoke all on public.message_reactions from public, anon, authenticated;
grant select on public.message_reactions to authenticated;
create policy message_reactions_read on public.message_reactions
  for select to authenticated using (public.is_conversation_participant(conversation_id));

create function public.react_to_message(p_message_id uuid, p_emoji text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message public.messages%rowtype;
  v_kind public.conversation_kind;
begin
  select * into v_message from public.messages where id = p_message_id;
  if not found or (v_message.expires_at is not null and v_message.expires_at <= now())
     or not public.is_conversation_participant(v_message.conversation_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select kind into v_kind from public.conversations where id = v_message.conversation_id;
  if v_kind = 'FACILITY' then
    raise exception 'NOT_AVAILABLE' using errcode = 'P0001';
  end if;
  if v_message.unsent_at is not null then
    raise exception 'ALREADY_UNSENT' using errcode = 'P0001';
  end if;
  if p_emoji is not null and p_emoji not in ('❤️', '👍', '😂', '😮', '😢', '🔥', '💪') then
    raise exception 'INVALID_REACTION' using errcode = '22023';
  end if;
  insert into public.message_reactions (message_id, user_id, conversation_id, emoji, updated_at)
  values (p_message_id, auth.uid(), v_message.conversation_id, p_emoji, now())
  on conflict (message_id, user_id) do update set emoji = excluded.emoji, updated_at = excluded.updated_at;
end;
$$;

revoke all on function public.react_to_message(uuid, text) from public, anon;
grant execute on function public.react_to_message(uuid, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.message_reactions;
  end if;
end;
$$;
