-- =============================================================================
-- GetPhysical — event entrants without the app
--
-- An event's sign-up list only held people with a GetPhysical account, so an
-- organizer taking entries by phone, chat or at the door could not list them.
-- The business can now add an entrant by name (optionally one of its contact
-- records). They count toward the event's capacity everywhere (app sign-ups,
-- places left in the app, the Business Suite's figures), can be checked in on
-- the day and can pay at the desk (desk kind EVENT, pointing at the entry).
-- Entries are written only through the functions below.
-- =============================================================================

create table public.event_walk_ins (
  id            uuid primary key default extensions.gen_random_uuid(),
  event_id      uuid not null references public.events (id) on delete cascade,
  contact_id    uuid references public.facility_imported_members (id) on delete set null,
  name          text not null check (char_length(btrim(name)) between 1 and 120),
  category      text check (category is null or char_length(category) <= 60),
  status        text not null default 'REGISTERED' check (status in ('REGISTERED', 'CANCELLED')),
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles (id) on delete set null,
  added_by      uuid default auth.uid() references public.profiles (id) on delete set null,
  registered_at timestamptz not null default now()
);

create index event_walk_ins_event_idx on public.event_walk_ins (event_id, registered_at);

alter table public.event_walk_ins enable row level security;
revoke all on public.event_walk_ins from public, anon, authenticated;
grant select on public.event_walk_ins to authenticated;
create policy event_walk_ins_read on public.event_walk_ins
  for select to authenticated using (public.can_manage_event(event_id));

-- Everyone going: app sign-ups and walk-in entrants.
create function private.event_places_taken(p_event_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (select count(*) from public.event_registrations r where r.event_id = p_event_id and r.status = 'REGISTERED')::integer
       + (select count(*) from public.event_walk_ins w where w.event_id = p_event_id and w.status = 'REGISTERED')::integer;
$$;

-- App sign-ups count the walk-ins too.
create or replace function public.enforce_event_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_taken integer;
begin
  if new.status <> 'REGISTERED' or (tg_op = 'UPDATE' and old.status = 'REGISTERED') then
    return new;
  end if;
  select * into v_event from public.events where id = new.event_id for update;
  if v_event.status <> 'PUBLISHED' or coalesce(v_event.ends_at, v_event.starts_at) < now() then
    raise exception 'EVENT_CLOSED' using errcode = 'P0001';
  end if;
  if v_event.capacity is not null then
    select count(*) into v_taken from public.event_registrations
     where event_id = new.event_id and status = 'REGISTERED' and user_id <> new.user_id;
    v_taken := v_taken + (select count(*) from public.event_walk_ins
                           where event_id = new.event_id and status = 'REGISTERED');
    if v_taken >= v_event.capacity then
      raise exception 'EVENT_FULL' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

-- The business adds an entrant by name. Returns the entry's id.
create function public.add_event_walk_in(
  p_event_id uuid,
  p_name text,
  p_contact_id uuid default null,
  p_category text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events%rowtype;
  v_id uuid;
begin
  if not public.can_manage_event(p_event_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  perform private.enforce_rate_limit('event_walk_in', 600, interval '1 hour');
  select * into v_event from public.events where id = p_event_id for update;
  if v_event.status <> 'PUBLISHED' or coalesce(v_event.ends_at, v_event.starts_at) < now() then
    raise exception 'EVENT_CLOSED' using errcode = 'P0001';
  end if;
  if p_contact_id is not null and not exists (
    select 1 from public.facility_imported_members c where c.id = p_contact_id and c.facility_id = v_event.facility_id
  ) then
    raise exception 'CONTACT_NOT_FOUND' using errcode = 'P0002';
  end if;
  -- Like an app sign-up: an event with categories needs one.
  if p_category is null and coalesce(array_length(v_event.categories, 1), 0) > 0 then
    raise exception 'CATEGORY_REQUIRED' using errcode = '22023';
  end if;
  if p_category is not null and not (p_category = any (coalesce(v_event.categories, array[]::text[]))) then
    raise exception 'CATEGORY_NOT_FOUND' using errcode = '22023';
  end if;
  if v_event.capacity is not null and private.event_places_taken(p_event_id) >= v_event.capacity then
    raise exception 'EVENT_FULL' using errcode = 'P0001';
  end if;
  insert into public.event_walk_ins (event_id, contact_id, name, category)
  values (p_event_id, p_contact_id, btrim(p_name), p_category)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.set_walk_in_attendance(p_entry_id uuid, p_present boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event uuid;
begin
  select event_id into v_event from public.event_walk_ins where id = p_entry_id and status = 'REGISTERED';
  if v_event is null or not public.can_manage_event(v_event) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.event_walk_ins
     set checked_in_at = case when p_present then coalesce(checked_in_at, now()) end,
         checked_in_by = case when p_present then coalesce(checked_in_by, auth.uid()) end
   where id = p_entry_id;
end;
$$;

create function public.cancel_event_walk_in(p_entry_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event uuid;
begin
  select event_id into v_event from public.event_walk_ins where id = p_entry_id;
  if v_event is null or not public.can_manage_event(v_event) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.event_walk_ins set status = 'CANCELLED', checked_in_at = null where id = p_entry_id;
end;
$$;

-- The Business Suite's event list counts walk-ins as going.
drop function public.facility_events(text);
create function public.facility_events(p_facility_id text)
returns table (
  id uuid,
  title text,
  description text,
  sport text,
  starts_at timestamptz,
  ends_at timestamptz,
  capacity integer,
  status public.event_status,
  entry_fee_php numeric,
  categories text[],
  registered integer,
  checked_in integer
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
  select e.id, e.title, e.description, e.sport, e.starts_at, e.ends_at, e.capacity, e.status,
         e.entry_fee_php, e.categories,
         ((select count(*) from public.event_registrations r where r.event_id = e.id and r.status = 'REGISTERED')
          + (select count(*) from public.event_walk_ins w where w.event_id = e.id and w.status = 'REGISTERED'))::integer,
         ((select count(*) from public.event_registrations r
            where r.event_id = e.id and r.status = 'REGISTERED' and r.checked_in_at is not null)
          + (select count(*) from public.event_walk_ins w
              where w.event_id = e.id and w.status = 'REGISTERED' and w.checked_in_at is not null))::integer
    from public.events e
   where e.facility_id = p_facility_id
   order by e.starts_at desc;
end;
$$;

-- Places left in the app count walk-ins too.
create or replace function public.upcoming_events(p_facility_id text default null)
returns table (
  id uuid,
  title text,
  description text,
  sport text,
  starts_at timestamptz,
  ends_at timestamptz,
  facility_id text,
  host_name text,
  entry_fee_php numeric,
  categories text[],
  places_left integer,
  my_status text,
  my_category text
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.title, e.description, e.sport, e.starts_at, e.ends_at, e.facility_id,
         coalesce(f.name, nullif(p.name, ''), 'Organizer'),
         e.entry_fee_php, e.categories,
         case
           when e.capacity is null then null
           else greatest(e.capacity - private.event_places_taken(e.id), 0)
         end,
         mine.status, mine.category
    from public.events e
    left join public.facilities f on f.id = e.facility_id
    left join public.profiles p on p.id = e.organizer_id
    left join public.event_registrations mine on mine.event_id = e.id and mine.user_id = auth.uid()
   where e.status = 'PUBLISHED'
     and coalesce(e.ends_at, e.starts_at) >= now()
     and (p_facility_id is null or e.facility_id = p_facility_id)
     and (e.facility_id is null or (e.facility_id not like 'demo\_%' and f.closed_at is null))
   order by e.starts_at, e.id
   limit 200;
$$;

revoke all on function private.event_places_taken(uuid) from public;
revoke all on function public.add_event_walk_in(uuid, text, uuid, text) from public, anon;
revoke all on function public.set_walk_in_attendance(uuid, boolean) from public, anon;
revoke all on function public.cancel_event_walk_in(uuid) from public, anon;
revoke all on function public.facility_events(text) from public, anon;
grant execute on function public.add_event_walk_in(uuid, text, uuid, text) to authenticated;
grant execute on function public.set_walk_in_attendance(uuid, boolean) to authenticated;
grant execute on function public.cancel_event_walk_in(uuid) to authenticated;
grant execute on function public.facility_events(text) to authenticated;
