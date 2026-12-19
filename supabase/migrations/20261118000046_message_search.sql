-- =============================================================================
-- GetPhysical — find someone to message
--
-- Business Suite inbox: "New message" searches the people the business may
-- message (anyone with a tie to it, as in migration 14: members, event
-- sign-ups, class and court bookings, coach clients), plus anyone who has
-- written to it. With nothing typed it suggests the most recent ones.
--
-- App inbox: "New message" suggests people the member follows or who follow
-- them, and the businesses they belong to; typing searches people as before
-- (search_people). People with a block either way are left out.
-- =============================================================================

-- The people a business may message, best matches (or most recent) first.
create function public.business_contact_search(p_facility_id text, p_query text default null)
returns table (
  id uuid,
  name text,
  username text,
  avatar_url text,
  tie text,
  last_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_q text := lower(btrim(regexp_replace(coalesce(p_query, ''), '^@', '')));
  v_like text;
begin
  if auth.uid() is null or not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  perform private.enforce_rate_limit('business_contact_search', 600, interval '1 hour');
  v_q := left(v_q, 50);
  v_like := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');

  return query
  with ties as (
    select m.user_id as uid, 'MEMBER'::text as tie, 1 as rank, coalesce(m.updated_at, m.joined_at) as at
      from public.facility_memberships m
     where m.facility_id = p_facility_id and m.status = 'ACTIVE'
    union all
    select cc.client_id, 'CLIENT', 2, cc.updated_at
      from public.coach_clients cc
     where cc.facility_id = p_facility_id and cc.status = 'ACTIVE'
    union all
    select b.user_id, 'BOOKING', 3, b.created_at
      from public.class_bookings b
     where b.facility_id = p_facility_id and b.user_id is not null and b.status <> 'CANCELLED'
    union all
    select b.user_id, 'BOOKING', 3, b.created_at
      from public.space_bookings b
     where b.facility_id = p_facility_id and b.user_id is not null and b.status = 'CONFIRMED'
    union all
    select r.user_id, 'EVENT', 4, r.registered_at
      from public.event_registrations r
      join public.events e on e.id = r.event_id
     where e.facility_id = p_facility_id and r.status = 'REGISTERED'
    union all
    select c.athlete_id, 'CONVERSATION', 5, c.last_message_at
      from public.conversations c
     where c.kind = 'FACILITY' and c.facility_id = p_facility_id and c.athlete_id is not null
  ),
  people as (
    select t.uid,
           (array_agg(t.tie order by t.rank))[1] as tie,
           max(t.at) as last_at
      from ties t
     group by t.uid
  )
  select p.id, p.name, p.username::text, p.avatar_url, people.tie, people.last_at
    from people
    join public.profiles p on p.id = people.uid
   where p.soft_deleted_at is null
     and (v_q = '' or lower(p.username::text) like v_like || '%' or lower(p.name) like '%' || v_like || '%')
   order by
     case when v_q = '' then 0
          when lower(p.username::text) = v_q then 0
          when lower(p.username::text) like v_like || '%' then 1
          when lower(p.name) like v_like || '%' then 2
          else 3 end,
     people.last_at desc nulls last,
     p.name
   limit case when v_q = '' then 12 else 20 end;
end;
$$;

-- Opens (or finds) the business's thread with someone it may message, without sending anything yet.
create function public.open_business_conversation(p_facility_id text, p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_conversation uuid;
begin
  if v_uid is null or not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select id into v_conversation
    from public.conversations
   where kind = 'FACILITY' and facility_id = p_facility_id and athlete_id = p_user_id;
  if v_conversation is not null then
    return v_conversation;
  end if;
  if not private.has_tie(p_facility_id, p_user_id) then
    raise exception 'NO_TIE' using errcode = 'P0001',
      hint = 'A business can message its members, clients, and people who booked or signed up with it.';
  end if;
  perform private.enforce_rate_limit('open_business_conversation', 200, interval '1 hour');
  insert into public.conversations (kind, facility_id, athlete_id, created_by)
  values ('FACILITY', p_facility_id, p_user_id, v_uid)
  returning id into v_conversation;
  insert into public.conversation_participants (conversation_id, user_id)
  values (v_conversation, p_user_id);
  return v_conversation;
end;
$$;

-- Who a member might want to message: people they follow or who follow them, and their businesses.
create function public.chat_suggestions()
returns table (
  kind text,
  id text,
  name text,
  username text,
  avatar_url text
)
language sql
stable
security definer
set search_path = ''
as $$
  (
    select 'PERSON'::text, p.id::text, p.name, p.username::text, p.avatar_url
      from (
        select f.followee_id as uid, f.created_at
          from public.follows f
         where f.follower_id = auth.uid() and f.status = 'ACCEPTED'
        union all
        select f.follower_id, f.created_at
          from public.follows f
         where f.followee_id = auth.uid() and f.status = 'ACCEPTED'
      ) x
      join public.profiles p on p.id = x.uid
     where p.soft_deleted_at is null
       and not private.blocked_between(auth.uid(), p.id)
     group by p.id, p.name, p.username, p.avatar_url
     order by max(x.created_at) desc
     limit 12
  )
  union all
  (
    select 'BUSINESS'::text, f.id, f.name, null::text, f.logo_url
      from public.facility_memberships m
      join public.facilities f on f.id = m.facility_id
     where m.user_id = auth.uid() and m.status = 'ACTIVE'
     order by f.name
     limit 20
  );
$$;

revoke all on function
  public.business_contact_search(text, text),
  public.open_business_conversation(text, uuid),
  public.chat_suggestions()
  from public, anon;
grant execute on function
  public.business_contact_search(text, text),
  public.open_business_conversation(text, uuid),
  public.chat_suggestions()
  to authenticated;
