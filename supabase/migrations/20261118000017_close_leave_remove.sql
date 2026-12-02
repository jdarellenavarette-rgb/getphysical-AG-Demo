-- =============================================================================
-- Closing a business, leaving one, and removing the demo workspaces.
--
-- The last gaps from the edit-and-remove audit: a business could be opened but
-- never closed, a team member could be removed but could not leave, and demo
-- workspaces could be opened but never taken away.
--
-- Nothing here deletes history. A closed business keeps every record; it stops
-- being found and stops selling, and its owner can reopen it.
-- =============================================================================

alter table public.facilities add column closed_at timestamptz;

-- ----------------------------------------------------------------------------- close and reopen
create function public.close_facility(p_facility_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.facility_staff s
     where s.facility_id = p_facility_id and s.user_id = auth.uid() and s.role = 'OWNER'
  ) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  -- Closed means not found and not selling. Records, members and history stay as they are.
  update public.facilities
     set closed_at = coalesce(closed_at, now()), sells_passes = false, sells_memberships = false, app_booking = false
   where id = p_facility_id;
  update public.facility_products set is_active = false where facility_id = p_facility_id and is_active;
end;
$$;

-- Reopening makes the business findable again. Selling stays off until the owner
-- switches plans back on, so nothing is sold by surprise.
create function public.reopen_facility(p_facility_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.facility_staff s
     where s.facility_id = p_facility_id and s.user_id = auth.uid() and s.role = 'OWNER'
  ) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.facilities set closed_at = null where id = p_facility_id;
end;
$$;

-- A closed venue is not offered to people looking for somewhere to train.
create or replace function public.facilities_nearby(
  p_lat double precision,
  p_lng double precision,
  p_radius_km double precision default 10,
  p_registry public.registry_type default null,
  p_limit integer default 50
)
returns table (
  id text, slug text, name text, registry_type public.registry_type, category text,
  lat double precision, lng double precision, logo_url text, is_open boolean,
  inside_now_count integer, max_capacity integer, rating numeric, distance_km double precision
)
language sql
stable
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  )
  select f.id, f.slug, f.name, f.registry_type, f.category, f.lat, f.lng, f.logo_url, f.is_open,
         f.inside_now_count, f.max_capacity, f.rating,
         round((extensions.st_distance(f.location, o.g) / 1000)::numeric, 2)::double precision
    from public.facilities f, origin o
   where f.location is not null
     and f.closed_at is null
     and f.business_kind in ('GYM', 'STUDIO', 'CLUB')
     and extensions.st_dwithin(f.location, o.g, least(greatest(p_radius_km, 0.1), 100) * 1000)
     and (p_registry is null or f.registry_type = p_registry)
   order by f.location operator(extensions.<->) o.g
   limit least(greatest(p_limit, 1), 200);
$$;

-- ----------------------------------------------------------------------------- leave
-- Someone on a team takes themselves off it. The owner cannot: a business always has
-- one, so they hand it over first.
create function public.leave_team(p_facility_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.facility_role;
begin
  select role into v_role from public.facility_staff
   where facility_id = p_facility_id and user_id = auth.uid();
  if v_role is null then
    raise exception 'STAFF_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_role = 'OWNER' then
    raise exception 'OWNER_CANNOT_LEAVE' using errcode = 'P0001',
      hint = 'Hand the business to someone else, or close it.';
  end if;
  delete from public.facility_staff where facility_id = p_facility_id and user_id = auth.uid();
end;
$$;

-- ----------------------------------------------------------------------------- demo workspaces
-- Take the demo workspaces off your account. They hold sample sales in the permanent
-- ledger, so they are closed and detached rather than deleted; opening the demo again
-- brings them back as they were.
create function public.remove_demo_workspaces()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  update public.facilities set closed_at = coalesce(closed_at, now())
   where owner_id = v_uid and id like 'demo\_%';
  get diagnostics v_count = row_count;
  delete from public.facility_staff s
   using public.facilities f
   where f.id = s.facility_id and f.owner_id = v_uid and f.id like 'demo\_%' and s.user_id = v_uid;
  return v_count;
end;
$$;

create or replace function public.create_demo_venue()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fid text := private.create_demo_venue_base();
begin
  perform private.seed_demo_extras(v_fid, auth.uid());
  perform private.create_demo_workspaces(auth.uid());
  perform private.seed_demo_contacts('demo_club_' || left(md5(auth.uid()::text), 14));
  perform private.seed_demo_posts(auth.uid());
  perform private.seed_demo_depth(auth.uid());
  -- Demo workspaces removed earlier come back: reopened, with their owner on the team again.
  update public.facilities set closed_at = null
   where owner_id = auth.uid() and id like 'demo\_%' and closed_at is not null;
  insert into public.facility_staff (facility_id, user_id, role)
  select f.id, auth.uid(), 'OWNER' from public.facilities f
   where f.owner_id = auth.uid() and f.id like 'demo\_%'
     and not exists (select 1 from public.facility_staff s where s.facility_id = f.id and s.user_id = auth.uid());
  return v_fid;
end;
$$;

revoke execute on function
  public.close_facility(text), public.reopen_facility(text), public.leave_team(text),
  public.remove_demo_workspaces()
  from public, anon;
grant execute on function
  public.close_facility(text), public.reopen_facility(text), public.leave_team(text),
  public.remove_demo_workspaces()
  to authenticated;
