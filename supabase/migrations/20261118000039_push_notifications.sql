-- =============================================================================
-- Push notifications for new messages.
--
-- The phone app registers its Expo push token after sign-in and removes it on
-- sign-out. When a message is saved, everyone else in the conversation who has
-- a phone registered gets a notification: direct messages, a business's
-- replies, broadcasts and the automated reminders (pass ending, welcome,
-- event reminders), which are all messages.
--
-- Notifications are sent from the database through the HTTP extension, which
-- queues the request and sends it only once the message is committed. The
-- extension exists on Supabase but not on a plain Postgres (the database
-- tests): there, messages are saved as usual and nothing is sent.
-- =============================================================================

do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_net') then
    raise notice 'pg_net is not available here; push notifications are not sent';
    return;
  end if;
  create extension if not exists pg_net;
exception when others then
  raise warning 'Could not enable pg_net (%). Messages are saved, but no push notifications are sent.', sqlerrm;
end;
$$;

create table public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[^\]]{1,200}\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id, updated_at desc);

alter table public.push_tokens enable row level security;

-- People can see which of their own phones are registered; changes go through the functions below.
create policy push_tokens_select_own on public.push_tokens
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.push_tokens from anon, authenticated;
grant select (token, platform, created_at, updated_at) on public.push_tokens to authenticated;

/** Most phones one account keeps registered; the oldest is dropped when a new one signs in. */
create function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'NOT_SIGNED_IN' using errcode = '42501';
  end if;
  -- A phone that changes account notifies only the account now signed in on it.
  insert into public.push_tokens (token, user_id, platform)
  values (p_token, v_user, p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();

  delete from public.push_tokens
   where user_id = v_user
     and token not in (
       select token from public.push_tokens where user_id = v_user order by updated_at desc limit 10
     );
end;
$$;

create function public.unregister_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

revoke all on function public.register_push_token(text, text) from public, anon;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

/**
 * The notifications for one message, in the push service's format: one per registered phone of
 * every person in the conversation except the sender. A business's message is titled with the
 * business's name; a person's with theirs.
 */
create function private.message_push_payload(p_message_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with m as (
    select msg.id, msg.conversation_id, msg.sender_id, msg.sender_kind, msg.body,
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
    join public.push_tokens t on t.user_id = r.user_id;
$$;

revoke all on function private.message_push_payload(uuid) from public, anon, authenticated;

create function private.send_message_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload jsonb;
  v_total int;
  v_from int := 0;
begin
  if to_regprocedure('net.http_post(text, jsonb, jsonb, jsonb, integer)') is null then
    return null;
  end if;
  v_payload := private.message_push_payload(new.id);
  v_total := jsonb_array_length(v_payload);
  -- The push service takes at most 100 notifications per request.
  while v_from < v_total loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := (select jsonb_agg(e.value order by e.ordinality)
                 from jsonb_array_elements(v_payload) with ordinality e
                where e.ordinality > v_from and e.ordinality <= v_from + 100),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
    );
    v_from := v_from + 100;
  end loop;
  return null;
exception when others then
  -- A notification that cannot be sent never stops the message from being saved.
  raise warning 'Push notification not sent for message %: %', new.id, sqlerrm;
  return null;
end;
$$;

create trigger messages_send_push
  after insert on public.messages
  for each row execute function private.send_message_push();
