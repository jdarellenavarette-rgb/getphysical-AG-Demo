-- =============================================================================
-- GetPhysical — lift the free-plan limits for a business or coach
--
-- Free community clubs stop at 19 active players and free coaches at 3 active
-- clients; the PRO plan has no limit. Nothing could switch a plan, so a club
-- that grew past 19 was stuck. During the beta (no paid plans yet) the
-- GetPhysical team switches plans by hand, from the admin area. Only platform
-- admins can list businesses or change a plan.
-- =============================================================================

create function public.admin_list_businesses(p_query text default null)
returns table (
  facility_id text,
  name text,
  business_kind text,
  registry_type public.registry_type,
  plan public.subscription_plan,
  owner_name text,
  active_members bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select f.id, f.name, f.business_kind::text, f.registry_type, f.plan,
         coalesce(nullif(p.name, ''), p.username::text, 'Owner'),
         (select count(*) from public.facility_memberships m where m.facility_id = f.id and m.status = 'ACTIVE')
    from public.facilities f
    left join public.profiles p on p.id = f.owner_id
   where f.id not like 'demo\_%'
     and (coalesce(btrim(p_query), '') = '' or f.name ilike '%' || btrim(p_query) || '%' or f.id = btrim(p_query))
   order by f.created_at desc
   limit 100;
end;
$$;

create function public.admin_set_business_plan(p_facility_id text, p_plan public.subscription_plan)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.facilities set plan = p_plan where id = p_facility_id and id not like 'demo\_%';
  if not found then
    raise exception 'BUSINESS_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

-- A coach's own plan, found by username. Returns the coach's name.
create function public.admin_set_coach_plan(p_username text, p_plan public.subscription_plan)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.profiles
     set coach_plan = p_plan
   where username = btrim(ltrim(p_username, '@')) and soft_deleted_at is null
  returning coalesce(nullif(name, ''), username::text) into v_name;
  if v_name is null then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;
  return v_name;
end;
$$;

revoke all on function public.admin_list_businesses(text) from public, anon;
revoke all on function public.admin_set_business_plan(text, public.subscription_plan) from public, anon;
revoke all on function public.admin_set_coach_plan(text, public.subscription_plan) from public, anon;
grant execute on function public.admin_list_businesses(text) to authenticated;
grant execute on function public.admin_set_business_plan(text, public.subscription_plan) to authenticated;
grant execute on function public.admin_set_coach_plan(text, public.subscription_plan) to authenticated;
