-- =============================================================================
-- GetPhysical — fixes from the second QA pass
--
-- Events
--  1. Someone removed from a business's team kept control of the events they
--     had created there. An event at a business is now managed by its current
--     team; only an organizer's own event (no business) is managed by them.
--     Events are never deleted, only called off, so sign-ups, walk-ins and the
--     payments for them stay on record.
--  2. Members could write their sign-up row directly and skip the rules
--     (category, check-in, sign-up time). Sign-ups now go only through
--     register_for_event and cancel_event_registration.
--  3. Signing up again after cancelling kept the old check-in.
--  4. Someone entered at the door from the contact list, who later signs up in
--     the app, held two places. Either way round it is now refused.
-- Coaching
--  5. A free coach could sell packs to unlimited clients by leaving them as
--     unanswered invitations. A pack needs an active client.
--  6. A client without the app counted toward the free plan's 3 clients for
--     good, even after their pack was used up. Only a contact with sessions
--     left on a pack counts now.
-- Front desk
--  7. A reversal made after its shift closed, by someone with no till open,
--     landed in no drawer. It goes into an open till at the venue; handing
--     back cash taken through a till, with no till open anywhere, is refused.
--  8. A payment taken while the shift was being closed went into the closed
--     shift without being counted. Taking a payment now waits for the close.
--  9. Two people recording the same payment for the same thing were both
--     accepted, while two months of a pass sold one after the other were
--     refused. The duplicate check no longer depends on who records it, and a
--     pass sale is never a duplicate (each one adds time to the pass).
-- Messages and notifications
-- 10. A broadcast counted every recipient against the staff member's own
--     message limit, so gyms over 2,000 members could not broadcast at all.
--     Broadcasts have their own limit: 20 an hour.
-- 11. A broadcast sent one request to the push service per recipient; one
--     statement now sends at most one request per 100 notifications.
-- 12. A deleted account's phones kept receiving messages. Deleting an account
--     removes its phones, and nobody is notified on a deleted account.
-- 13. A phone signed out while offline stayed registered. The app can now
--     remove its own phone's token without being signed in.
-- =============================================================================

-- ---------------------------------------------------------------- 1. events
create or replace function public.can_manage_event(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.events e
     where e.id = p_event_id
       and case when e.facility_id is null then e.organizer_id = auth.uid()
                else public.is_facility_staff(e.facility_id) end
  );
$$;

drop policy if exists events_delete on public.events;
revoke delete on public.events from authenticated;

-- ---------------------------------------------------------------- 2. sign-ups only through the functions
revoke insert, update on public.event_registrations from authenticated;
revoke insert (category), update (status) on public.event_registrations from authenticated;
drop policy if exists event_registrations_insert_self on public.event_registrations;
drop policy if exists event_registrations_update on public.event_registrations;

-- ---------------------------------------------------------------- 3. a new sign-up starts unchecked
create or replace function public.register_for_event(p_event_id uuid, p_category text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_categories text[];
  v_category text := nullif(btrim(coalesce(p_category, '')), '');
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  select e.categories into v_categories from public.events e where e.id = p_event_id;
  if not found then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if cardinality(v_categories) > 0 and v_category is null then
    raise exception 'CATEGORY_REQUIRED' using errcode = '22023';
  end if;

  insert into public.event_registrations as r (event_id, user_id, category)
  values (p_event_id, v_uid, v_category)
  on conflict (event_id, user_id) do update
    set status = 'REGISTERED',
        category = excluded.category,
        registered_at = case when r.status = 'CANCELLED' then now() else r.registered_at end,
        checked_in_at = case when r.status = 'CANCELLED' then null else r.checked_in_at end,
        checked_in_by = case when r.status = 'CANCELLED' then null else r.checked_in_by end;
  return 'REGISTERED';
end;
$$;

-- ---------------------------------------------------------------- 4. one place per person
create function private.refuse_double_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'REGISTERED' then
    return new;
  end if;
  if tg_table_name = 'event_walk_ins' then
    if new.contact_id is not null and exists (
      select 1
        from public.facility_imported_members c
        join public.event_registrations r on r.user_id = c.user_id and r.event_id = new.event_id
       where c.id = new.contact_id and r.status = 'REGISTERED'
    ) then
      raise exception 'ALREADY_REGISTERED' using errcode = 'P0001',
        hint = 'This person has already signed up in the app.';
    end if;
  elsif exists (
    select 1
      from public.event_walk_ins w
      join public.facility_imported_members c on c.id = w.contact_id
     where w.event_id = new.event_id and w.status = 'REGISTERED' and c.user_id = new.user_id
  ) then
    raise exception 'ALREADY_ENTERED' using errcode = 'P0001',
      hint = 'The organizer has already entered you for this event.';
  end if;
  return new;
end;
$$;

create trigger event_walk_ins_one_place
  before insert or update of status on public.event_walk_ins
  for each row execute function private.refuse_double_entry();

-- After event_registrations_link_contact (triggers run in name order), so a contact matched by
-- this very sign-up is seen.
create trigger event_registrations_one_place
  after insert or update of status on public.event_registrations
  for each row execute function private.refuse_double_entry();

-- ---------------------------------------------------------------- 5 & 6. coaching clients
-- Contacts of a coach with sessions still to use on a pack: they count as active clients.
create function private.coach_contact_clients(p_coach_id uuid, p_except uuid default null)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(distinct p.contact_id)::integer
    from public.coach_packs p
   where p.coach_id = p_coach_id
     and p.contact_id is not null
     and p.contact_id is distinct from p_except
     and p.sessions_total > (select count(*) from public.coach_sessions s where s.pack_id = p.id);
$$;

create or replace function public.guard_coach_pack()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.subscription_plan;
  v_active integer;
begin
  if new.client_id is not null then
    -- Only someone who accepted: an unanswered invitation is not a client yet.
    if not exists (
      select 1 from public.coach_clients cc
       where cc.coach_id = new.coach_id and cc.client_id = new.client_id and cc.status = 'ACTIVE'
    ) then
      raise exception 'NOT_A_CLIENT' using errcode = 'P0001';
    end if;
    return new;
  end if;

  if new.facility_id is null or not exists (
    select 1
      from public.facility_imported_members c
      join public.facility_staff s on s.facility_id = c.facility_id and s.user_id = new.coach_id
     where c.id = new.contact_id and c.facility_id = new.facility_id
  ) then
    raise exception 'CONTACT_NOT_FOUND' using errcode = 'P0002';
  end if;

  select coach_plan into v_plan from public.profiles where id = new.coach_id for update;
  if v_plan = 'FREE' then
    select (select count(*) from public.coach_clients cc where cc.coach_id = new.coach_id and cc.status = 'ACTIVE')
         + private.coach_contact_clients(new.coach_id, new.contact_id)
      into v_active;
    if v_active >= 3 then
      raise exception 'COACH_FREE_CLIENT_CAP_REACHED' using errcode = 'P0001',
        hint = 'Free coach profiles are limited to 3 clients.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.enforce_coach_client_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.subscription_plan;
  v_active integer;
begin
  if new.status <> 'ACTIVE' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'ACTIVE' then
    return new;
  end if;

  select coach_plan into v_plan from public.profiles where id = new.coach_id for update;
  if v_plan = 'FREE' then
    select (select count(*) from public.coach_clients
             where coach_id = new.coach_id and status = 'ACTIVE' and client_id <> new.client_id)
         + private.coach_contact_clients(new.coach_id)
      into v_active;
    if v_active >= 3 then
      raise exception 'COACH_FREE_CLIENT_CAP_REACHED'
        using errcode = 'P0001',
              hint = 'Free coach profiles are limited to 3 clients. Upgrade to PRO.';
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- 7 & 8. till shifts
create or replace function public.attach_payment_to_shift()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- "for share" waits for a close in progress; a shift closed meanwhile no longer matches.
  if new.reverses is not null then
    -- Undoing an entry that never went through a till touches no till either.
    if (select d.shift_id from public.desk_payments d where d.id = new.reverses) is null then
      new.shift_id := null;
      return new;
    end if;
    select s.id into new.shift_id
      from public.desk_payments d
      join public.desk_shifts s on s.id = d.shift_id
     where d.id = new.reverses and s.closed_at is null
       for share of s;
    if new.shift_id is not null then
      return new;
    end if;
  end if;
  select s.id into new.shift_id
    from public.desk_shifts s
   where s.facility_id = new.facility_id and s.opened_by = auth.uid() and s.closed_at is null
     for share;
  if new.shift_id is null and new.reverses is not null then
    -- A reversal by someone with no till open goes into the venue's most recently opened till.
    select s.id into new.shift_id
      from public.desk_shifts s
     where s.facility_id = new.facility_id and s.closed_at is null
     order by s.opened_at desc
     limit 1
       for share;
    if new.shift_id is null and new.method = 'CASH' then
      raise exception 'OPEN_SHIFT_REQUIRED' using errcode = 'P0001',
        hint = 'Open a till shift to hand back cash.';
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- 9. duplicates
create or replace function private.refuse_duplicate_desk_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reverses is not null or new.kind = 'PASS' then
    return new;
  end if;
  -- Two screens recording at the same moment: the second waits for the first, then sees it.
  perform pg_advisory_xact_lock(hashtextextended(
    concat_ws('|', 'desk', new.facility_id, new.kind, new.ref_id, new.user_id), 0));
  if exists (
    select 1 from public.desk_payments d
     where d.facility_id = new.facility_id
       and d.kind = new.kind
       and d.ref_id is not distinct from new.ref_id
       and d.user_id is not distinct from new.user_id
       and d.amount_php = new.amount_php
       and d.reverses is null
       and d.created_at > now() - interval '2 minutes'
       and not exists (select 1 from public.desk_payments r where r.reverses = d.id)
  ) then
    raise exception 'DUPLICATE_PAYMENT' using errcode = 'P0001',
      hint = 'The same payment was recorded a moment ago.';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- 10. broadcast limits
create or replace function private.limit_per_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Sample workspaces are created in one go by the suite itself. (Read through jsonb: not every table has an id.)
  if tg_table_name = 'facilities' and (to_jsonb(new) ->> 'id') like 'demo\_%' then
    return new;
  end if;
  case tg_table_name
    -- A broadcast's messages count once, as a broadcast, not once per recipient.
    when 'messages' then
      if (to_jsonb(new) ->> 'broadcast_id') is null then
        perform private.enforce_rate_limit('message', 2000, interval '1 hour');
      end if;
    when 'crm_broadcasts' then perform private.enforce_rate_limit('broadcast', 20, interval '1 hour');
    when 'follows' then perform private.enforce_rate_limit('follow', 200, interval '1 hour');
    when 'event_registrations' then perform private.enforce_rate_limit('event_signup', 60, interval '1 hour');
    when 'facilities' then perform private.enforce_rate_limit('open_business', 5, interval '1 day');
    when 'facility_imported_members' then perform private.enforce_rate_limit('contact_row', 5000, interval '1 hour');
    when 'sodia_posts' then perform private.enforce_rate_limit('post', 60, interval '1 hour');
    when 'sodia_post_comments' then perform private.enforce_rate_limit('comment', 300, interval '1 hour');
    when 'sodia_post_likes' then perform private.enforce_rate_limit('like', 1000, interval '1 hour');
    when 'sodia_stories' then perform private.enforce_rate_limit('story', 30, interval '1 day');
  end case;
  return new;
end;
$$;

create trigger crm_broadcasts_limit before insert on public.crm_broadcasts
  for each row execute function private.limit_per_account();

-- ---------------------------------------------------------------- 11 & 12. notifications
create or replace function private.message_push_payload(p_message_id uuid)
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
    join public.profiles rp on rp.id = r.user_id and rp.soft_deleted_at is null
    join public.push_tokens t on t.user_id = r.user_id;
$$;

create or replace function private.send_message_push()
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
  -- Every message this statement saved (a broadcast saves one per recipient).
  select coalesce(jsonb_agg(e.value), '[]'::jsonb) into v_payload
    from new_messages n
    cross join lateral jsonb_array_elements(private.message_push_payload(n.id)) e;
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
  raise warning 'Push notifications not sent: %', sqlerrm;
  return null;
end;
$$;

drop trigger if exists messages_send_push on public.messages;
create trigger messages_send_push
  after insert on public.messages
  referencing new table as new_messages
  for each statement execute function private.send_message_push();

-- A deleted account keeps no phones.
create function private.forget_deleted_account_phones()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.push_tokens where user_id = new.id;
  return null;
end;
$$;

create trigger profiles_forget_phones_on_delete
  after update of soft_deleted_at on public.profiles
  for each row when (new.soft_deleted_at is not null and old.soft_deleted_at is null)
  execute function private.forget_deleted_account_phones();

delete from public.push_tokens t
 using public.profiles p
 where p.id = t.user_id and p.soft_deleted_at is not null;

-- ---------------------------------------------------------------- 13. signed-out phones
-- Only the phone itself knows its token, so knowing it is enough to remove it.
create function public.forget_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens where token = p_token;
$$;

revoke all on function public.forget_push_token(text) from public;
grant execute on function public.forget_push_token(text) to anon, authenticated;
