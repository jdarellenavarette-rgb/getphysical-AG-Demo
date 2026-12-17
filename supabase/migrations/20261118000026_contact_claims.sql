-- =============================================================================
-- GetPhysical — "Is this you?"
--
-- A business keeps records of people it knows who may not have used the app
-- yet: walk-ins added at the desk, rows from a spreadsheet (contacts). Until
-- now a record joined up with a person's account only when its email was the
-- account's confirmed email. A record kept under a phone number, a different
-- address or a name alone never did, so the business saw the same person twice.
--
-- The app now suggests such records to the person, under strict rules:
--   • only at a business the person has already come to themselves (member,
--     event sign-up, class or court booking), so nobody learns which other
--     businesses hold their name;
--   • only records under the account's own email, or exactly the profile's name;
--   • only the business's name and the name on the record are shown, never the
--     plan, phone, notes or anything else the business wrote.
-- A record under the same email links at once. A record that matches by name
-- only waits for the business to confirm it: two people can share a name.
-- =============================================================================

create table public.contact_claims (
  id          uuid primary key default extensions.gen_random_uuid(),
  contact_id  uuid not null references public.facility_imported_members (id) on delete cascade,
  facility_id text not null references public.facilities (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'DECLINED', 'DISMISSED')),
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid references public.profiles (id) on delete set null,
  unique (contact_id, user_id)
);

create index contact_claims_facility_pending on public.contact_claims (facility_id) where status = 'PENDING';

alter table public.contact_claims enable row level security;
revoke all on public.contact_claims from public, anon, authenticated;
-- Read and written only through the functions below.

-- The record ids the signed-in person may see as "Is this you?", with how each matched.
create function private.contact_suggestions_for(p_user uuid)
returns table (contact_id uuid, facility_id text, match text)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select lower(nullif(btrim(p.name), '')) as name,
           (select lower(u.email) from auth.users u
             where u.id = p.id and u.email_confirmed_at is not null) as email
      from public.profiles p
     where p.id = p_user
  ),
  places as (
    select m.facility_id from public.facility_memberships m where m.user_id = p_user
    union
    select e.facility_id from public.event_registrations r
      join public.events e on e.id = r.event_id where r.user_id = p_user and e.facility_id is not null
    union
    select b.facility_id from public.class_bookings b where b.user_id = p_user
    union
    select b.facility_id from public.space_bookings b where b.user_id = p_user
  )
  select c.id, c.facility_id,
         case when me.email is not null and lower(c.email) = me.email then 'email' else 'name' end
    from public.facility_imported_members c
    join places on places.facility_id = c.facility_id
    cross join me
   where c.user_id is null
     and (
       (me.email is not null and lower(c.email) = me.email)
       or (me.name is not null and lower(btrim(c.full_name)) = me.name)
     )
     -- One record per account per business, and nothing the person already answered.
     and not exists (select 1 from public.facility_imported_members l
                      where l.facility_id = c.facility_id and l.user_id = p_user)
     and not exists (select 1 from public.contact_claims k
                      where k.contact_id = c.id and k.user_id = p_user)
     and exists (select 1 from public.facilities f where f.id = c.facility_id and f.closed_at is null);
$$;

-- "Is this you?" for the signed-in person: the business and the name on the record, nothing more.
create function public.my_contact_suggestions()
returns table (contact_id uuid, facility_id text, facility_name text, record_name text, links_at_once boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select s.contact_id, s.facility_id, f.name, c.full_name, s.match = 'email'
    from private.contact_suggestions_for(auth.uid()) s
    join public.facility_imported_members c on c.id = s.contact_id
    join public.facilities f on f.id = s.facility_id
   order by f.name, c.full_name;
$$;

-- Links a record to the account (the same rules as automatic matching, and one record per business).
create function private.link_contact(p_contact_id uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_facility text;
begin
  select facility_id into v_facility from public.facility_imported_members where id = p_contact_id for update;
  if exists (select 1 from public.facility_imported_members
              where facility_id = v_facility and user_id = p_user and id <> p_contact_id) then
    raise exception 'ALREADY_LINKED' using errcode = 'P0001';
  end if;
  update public.facility_imported_members
     set user_id = p_user, linked_at = now()
   where id = p_contact_id and user_id is null;
  if not found then
    raise exception 'ALREADY_LINKED' using errcode = 'P0001';
  end if;
end;
$$;

-- The person answers "Is this you?". Yes: linked at once when the email matches, otherwise sent to the
-- business to confirm. No: the suggestion is not shown again. Returns LINKED, PENDING or DISMISSED.
create function public.answer_contact_suggestion(p_contact_id uuid, p_is_me boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_suggestion record;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  select * into v_suggestion from private.contact_suggestions_for(v_uid) s where s.contact_id = p_contact_id;
  if not found then
    raise exception 'SUGGESTION_NOT_FOUND' using errcode = 'P0002';
  end if;
  perform private.enforce_rate_limit('contact_claim', 20, interval '1 hour');

  if not p_is_me then
    insert into public.contact_claims (contact_id, facility_id, user_id, status, decided_at, decided_by)
    values (p_contact_id, v_suggestion.facility_id, v_uid, 'DISMISSED', now(), v_uid);
    return 'DISMISSED';
  end if;
  if v_suggestion.match = 'email' then
    perform private.link_contact(p_contact_id, v_uid);
    insert into public.contact_claims (contact_id, facility_id, user_id, status, decided_at, decided_by)
    values (p_contact_id, v_suggestion.facility_id, v_uid, 'CONFIRMED', now(), v_uid);
    return 'LINKED';
  end if;
  insert into public.contact_claims (contact_id, facility_id, user_id)
  values (p_contact_id, v_suggestion.facility_id, v_uid);
  return 'PENDING';
end;
$$;

-- For the business: people who say a record is them, waiting for a yes or no.
create function public.facility_contact_claims(p_facility_id text)
returns table (
  claim_id uuid,
  created_at timestamptz,
  record_name text,
  record_email text,
  record_phone text,
  account_name text,
  account_username text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select k.id, k.created_at, c.full_name, c.email, c.phone,
         coalesce(nullif(p.name, ''), '@' || p.username::text, 'Member'), p.username::text
    from public.contact_claims k
    join public.facility_imported_members c on c.id = k.contact_id
    join public.profiles p on p.id = k.user_id
   where k.facility_id = p_facility_id and k.status = 'PENDING' and c.user_id is null
   order by k.created_at;
end;
$$;

-- The business confirms or turns down a claim. Confirming links the record to the account.
create function public.decide_contact_claim(p_claim_id uuid, p_confirm boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claim public.contact_claims%rowtype;
begin
  select * into v_claim from public.contact_claims where id = p_claim_id for update;
  if not found or not public.is_facility_staff(v_claim.facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if v_claim.status <> 'PENDING' then
    raise exception 'CLAIM_ALREADY_DECIDED' using errcode = 'P0001';
  end if;
  if p_confirm then
    perform private.link_contact(v_claim.contact_id, v_claim.user_id);
  end if;
  update public.contact_claims
     set status = case when p_confirm then 'CONFIRMED' else 'DECLINED' end,
         decided_at = now(), decided_by = auth.uid()
   where id = p_claim_id;
end;
$$;

revoke execute on function
  private.contact_suggestions_for(uuid), private.link_contact(uuid, uuid),
  public.my_contact_suggestions(), public.answer_contact_suggestion(uuid, boolean),
  public.facility_contact_claims(text), public.decide_contact_claim(uuid, boolean)
  from public, anon, authenticated;
grant execute on function
  public.my_contact_suggestions(), public.answer_contact_suggestion(uuid, boolean),
  public.facility_contact_claims(text), public.decide_contact_claim(uuid, boolean)
  to authenticated;
