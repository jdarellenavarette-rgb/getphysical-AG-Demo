-- =============================================================================
-- GetPhysical — finding people
--
-- There was no way to find someone except by coming across their post. Signed-
-- in members can now search people by name or username, from the search in
-- the app's top bar and from Discover. A result shows only what anyone may
-- see of a profile: name, username, photo, whether it is private, and whether
-- the searcher already follows them or has asked to. Deleted accounts are never
-- found. Searches count toward a limit, so the list can't be scraped.
-- =============================================================================

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_trgm') then
    create extension if not exists pg_trgm with schema extensions;
  end if;
exception when others then
  raise notice 'pg_trgm not enabled (%): searching still works, only slower on large tables', sqlerrm;
end;
$$;

do $$
begin
  if to_regtype('extensions.gin_trgm_ops') is not null or exists (select 1 from pg_opclass where opcname = 'gin_trgm_ops') then
    execute 'create index if not exists profiles_name_trgm on public.profiles using gin (lower(name) extensions.gin_trgm_ops)';
    execute 'create index if not exists profiles_username_trgm on public.profiles using gin (lower(username::text) extensions.gin_trgm_ops)';
  end if;
exception when others then
  raise notice 'search indexes not created (%)', sqlerrm;
end;
$$;

/** Up to 20 people whose name or username matches, best matches first. */
create function public.search_people(p_query text)
returns table (
  id uuid,
  name text,
  username text,
  avatar_url text,
  is_private boolean,
  follow_status text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_q text := lower(btrim(regexp_replace(coalesce(p_query, ''), '^@', '')));
  v_like text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if char_length(v_q) < 2 then
    return;
  end if;
  v_q := left(v_q, 50);
  perform private.enforce_rate_limit('people_search', 300, interval '1 hour');
  -- Typed % and _ are searched for as themselves.
  v_like := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');

  return query
  select p.id, p.name, p.username::text, p.avatar_url, coalesce(p.is_private, false),
         coalesce(f.status, 'NONE')
    from public.profiles p
    left join public.follows f on f.follower_id = v_uid and f.followee_id = p.id
   where p.id <> v_uid
     and p.soft_deleted_at is null
     and (lower(p.username::text) like v_like || '%' or lower(p.name) like '%' || v_like || '%')
   order by
     case when lower(p.username::text) = v_q then 0
          when lower(p.username::text) like v_like || '%' then 1
          when lower(p.name) like v_like || '%' then 2
          else 3 end,
     (f.status is not null) desc,
     p.name
   limit 20;
end;
$$;

revoke all on function public.search_people(text) from public, anon;
grant execute on function public.search_people(text) to authenticated;
