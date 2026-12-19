-- =============================================================================
-- GetPhysical — photos, videos and files in chats, and disappearing messages
--
-- In a chat between members (direct or group), a message can now carry one
-- photo, video or file, taken with the camera or picked from the phone, with
-- or without a caption. Attachments live in a private storage bucket: only
-- the people in that chat can open one, and only while its message exists.
-- Chats with a business stay text only (the Business Suite keeps records and
-- does not show attachments).
--
-- Either person in a member chat can make it disappearing: new messages are
-- removed for everyone 24 hours or 7 days after they are sent, attachments
-- included. Expired messages are hidden at once and removed every 15 minutes;
-- each sender's app then deletes the files they sent. Messages stay append-
-- only otherwise: the one exception is removing a disappearing message whose
-- time is up.
-- =============================================================================

-- ---------------------------------------------------------------- columns
alter table public.messages
  add column attachment_kind text check (attachment_kind in ('PHOTO', 'VIDEO', 'FILE')),
  add column attachment_path text check (attachment_path is null or char_length(attachment_path) <= 300),
  add column attachment_name text check (attachment_name is null or char_length(attachment_name) <= 200),
  add column attachment_size bigint check (attachment_size is null or attachment_size between 1 and 52428800),
  add column attachment_mime text check (attachment_mime is null or char_length(attachment_mime) <= 120),
  add column expires_at timestamptz,
  add constraint messages_attachment_complete check (
    (attachment_path is null) = (attachment_kind is null) and (attachment_path is null or attachment_name is not null));

-- A message with an attachment may have no text.
alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_check check (
  char_length(body) <= 4000 and (char_length(btrim(body)) >= 1 or attachment_path is not null));

create index messages_expiry_idx on public.messages (expires_at) where expires_at is not null;
create unique index messages_attachment_path_idx on public.messages (attachment_path) where attachment_path is not null;

grant insert (attachment_kind, attachment_path, attachment_name, attachment_size, attachment_mime)
  on public.messages to authenticated;

alter table public.conversations
  add column disappear_after_seconds integer check (disappear_after_seconds in (86400, 604800));

-- Expired messages are gone for everyone at once, before the clean-up removes them.
create policy messages_not_expired on public.messages
  as restrictive for select to authenticated
  using (expires_at is null or expires_at > now());

-- ---------------------------------------------------------------- what may be sent
create function private.guard_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conv public.conversations%rowtype;
begin
  select * into v_conv from public.conversations where id = new.conversation_id;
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

create trigger messages_guard before insert on public.messages
  for each row execute function private.guard_message();

-- ---------------------------------------------------------------- disappearing
create function public.set_disappearing_messages(p_conversation_id uuid, p_seconds integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind public.conversation_kind;
begin
  if not public.is_conversation_participant(p_conversation_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select kind into v_kind from public.conversations where id = p_conversation_id;
  if v_kind = 'FACILITY' then
    raise exception 'NOT_AVAILABLE' using errcode = 'P0001', hint = 'Chats with a business keep their messages.';
  end if;
  if p_seconds is not null and p_seconds not in (86400, 604800) then
    raise exception 'INVALID_TIMER' using errcode = '22023';
  end if;
  update public.conversations set disappear_after_seconds = p_seconds where id = p_conversation_id;
  -- Both people see the change in the chat.
  insert into public.messages (conversation_id, sender_id, body)
  values (p_conversation_id, auth.uid(),
          case p_seconds when 86400 then 'Turned on disappearing messages: 24 hours.'
                         when 604800 then 'Turned on disappearing messages: 7 days.'
                         else 'Turned off disappearing messages.' end);
end;
$$;

revoke all on function public.set_disappearing_messages(uuid, integer) from public, anon;
grant execute on function public.set_disappearing_messages(uuid, integer) to authenticated;

-- Messages stay as written, except that a disappearing message whose time is up is removed.
create function private.messages_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and old.expires_at is not null and old.expires_at <= now() then
    return old;
  end if;
  raise exception 'RECORD_IS_APPEND_ONLY' using errcode = 'P0001';
end;
$$;

drop trigger if exists messages_append_only on public.messages;
create trigger messages_append_only before update or delete on public.messages
  for each row execute function private.messages_append_only();

-- Files of removed messages, waiting for their sender's app to delete them from storage.
create table private.message_files_to_remove (
  path text primary key,
  owner_id uuid not null,
  queued_at timestamptz not null default now()
);
alter table private.message_files_to_remove enable row level security;
revoke all on private.message_files_to_remove from public, anon, authenticated;

create function private.purge_expired_messages()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into private.message_files_to_remove (path, owner_id)
  select m.attachment_path, m.sender_id
    from public.messages m
   where m.expires_at <= now() and m.attachment_path is not null
  on conflict do nothing;
  delete from public.messages m where m.expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create function public.my_message_files_to_remove()
returns table (path text)
language sql
stable
security definer
set search_path = ''
as $$
  select f.path from private.message_files_to_remove f where f.owner_id = auth.uid() order by f.queued_at limit 100;
$$;

create function public.forget_message_files(p_paths text[])
returns integer
language sql
security definer
set search_path = ''
as $$
  with gone as (
    delete from private.message_files_to_remove f where f.owner_id = auth.uid() and f.path = any (p_paths) returning 1
  )
  select count(*)::integer from gone;
$$;

revoke all on function public.my_message_files_to_remove(), public.forget_message_files(text[]) from public, anon;
grant execute on function public.my_message_files_to_remove(), public.forget_message_files(text[]) to authenticated;
revoke all on function private.purge_expired_messages() from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron is not available here; expired messages are hidden but not removed on a schedule';
    return;
  end if;
  create extension if not exists pg_cron;
  perform cron.schedule('purge-expired-messages', '*/15 * * * *', 'select private.purge_expired_messages()');
exception when others then
  raise warning 'Could not schedule the clean-up (%). Expired messages stay hidden.', sqlerrm;
end;
$$;

-- ---------------------------------------------------------------- storage
-- Who may open a chat file: its sender, or anyone in the chat while its message exists.
create function public.can_read_message_file(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(p_path, '/', 2) = auth.uid()::text
      or exists (
        select 1 from public.messages m
         where m.attachment_path = p_path
           and (m.expires_at is null or m.expires_at > now())
           and public.is_conversation_participant(m.conversation_id));
$$;

grant execute on function public.can_read_message_file(text) to authenticated;

do $$
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit)
  values ('message-media', 'message-media', false, 52428800)
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

  execute $p$
    create policy message_media_upload on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'message-media'
        and (storage.foldername(name))[2] = auth.uid()::text
        and public.is_conversation_participant(((storage.foldername(name))[1])::uuid))
  $p$;
  execute $p$
    create policy message_media_read on storage.objects
      for select to authenticated
      using (bucket_id = 'message-media' and public.can_read_message_file(name))
  $p$;
  execute $p$
    create policy message_media_delete_own on storage.objects
      for delete to authenticated
      using (bucket_id = 'message-media' and (storage.foldername(name))[2] = auth.uid()::text)
  $p$;
end;
$$;

-- ---------------------------------------------------------------- notifications
-- A message that is only an attachment is announced as one.
create or replace function private.message_push_payload(p_message_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with m as (
    select msg.id, msg.conversation_id, msg.sender_id, msg.sender_kind,
           case when btrim(msg.body) <> '' then msg.body
                when msg.attachment_kind = 'PHOTO' then 'Sent a photo'
                when msg.attachment_kind = 'VIDEO' then 'Sent a video'
                else 'Sent a file' end as body,
           c.kind, c.athlete_id, f.name as facility_name, p.name as sender_name
      from public.messages msg
      join public.conversations c on c.id = msg.conversation_id
      left join public.facilities f on f.id = c.facility_id
      left join public.profiles p on p.id = msg.sender_id
     where msg.id = p_message_id
  ),
  recipients as (
    select cp.user_id from public.conversation_participants cp join m on m.conversation_id = cp.conversation_id
    union
    select m.athlete_id from m where m.sender_kind = 'FACILITY' and m.athlete_id is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'to', t.token,
           'title', case
                      when m.sender_kind = 'FACILITY' then coalesce(nullif(m.facility_name, ''), 'GetPhysical')
                      else coalesce(nullif(m.sender_name, ''), 'New message')
                    end,
           'body', case when char_length(m.body) > 140 then left(m.body, 139) || '…' else m.body end,
           'sound', 'default',
           'data', jsonb_build_object('type', 'message', 'conversationId', m.conversation_id)
         ) order by t.token), '[]'::jsonb)
    from m
    join recipients r on r.user_id is distinct from m.sender_id
    join public.profiles rp on rp.id = r.user_id and rp.soft_deleted_at is null
    join public.push_tokens t on t.user_id = r.user_id;
$$;
