-- =============================================================================
-- GetPhysical — limits on inviting people
--
-- Inviting a teammate by email tells the inviter whether that address has an
-- account, and by what name. Adding a teammate or a client by username puts a
-- request in front of that person. Anyone can open a business, so without a cap
-- both could be run in bulk: one to match email addresses to people, the other
-- to pester them.
--
-- Each account may make 20 team invitations and 30 client invitations an hour.
-- A call that fails (no such username, say) is undone with everything it wrote,
-- so only invitations that go through are counted. Usernames are public handles,
-- so failed username guesses reveal nothing that the app does not already show.
--
-- Sign-in attempts are limited by Supabase Auth itself (docs/EMAIL_AND_AUTH_LIMITS.md).
-- =============================================================================

create table private.rate_limit_hits (
  user_id    uuid        not null,
  action     text        not null,
  created_at timestamptz not null default now()
);
alter table private.rate_limit_hits enable row level security;
revoke all on private.rate_limit_hits from public, anon, authenticated;
create index rate_limit_hits_lookup on private.rate_limit_hits (user_id, action, created_at);

-- Counts this call against the signed-in account, or stops it with RATE_LIMITED.
create function private.enforce_rate_limit(p_action text, p_max integer, p_window interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    return;
  end if;
  -- One at a time per account and action, so two calls at once cannot both slip under the cap.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || p_action, 0));
  delete from private.rate_limit_hits
   where user_id = v_uid and action = p_action and created_at < now() - p_window;
  select count(*) into v_count from private.rate_limit_hits where user_id = v_uid and action = p_action;
  if v_count >= p_max then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;
  insert into private.rate_limit_hits (user_id, action) values (v_uid, p_action);
end;
$$;

revoke all on function private.enforce_rate_limit(text, integer, interval) from public, anon, authenticated;

-- The three invitation functions, unchanged apart from the limit.
create or replace function public.invite_coach_client(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_client uuid;
  v_name text;
  v_status public.membership_status;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  perform private.enforce_rate_limit('coach_invite', 30, interval '1 hour');
  select p.id, coalesce(nullif(p.name, ''), '@' || p.username::text) into v_client, v_name
    from public.profiles p
   where p.username = btrim(coalesce(p_username, ''), ' @')::extensions.citext
     and p.soft_deleted_at is null;
  if v_client is null then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_client = v_uid then
    raise exception 'CANNOT_COACH_SELF' using errcode = '22023';
  end if;

  select status into v_status from public.coach_clients where coach_id = v_uid and client_id = v_client;
  if v_status is null then
    insert into public.coach_clients (coach_id, client_id, status) values (v_uid, v_client, 'PENDING');
    v_status := 'PENDING';
  elsif v_status = 'CANCELLED' then
    update public.coach_clients set status = 'PENDING' where coach_id = v_uid and client_id = v_client;
    v_status := 'PENDING';
  end if;
  return jsonb_build_object('client_id', v_client, 'name', v_name, 'status', v_status);
end;
$$;

create or replace function public.add_facility_staff(p_facility_id text, p_username text, p_role public.facility_role)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_name text;
begin
  if not public.is_facility_admin(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_role = 'OWNER' then
    raise exception 'INVALID_ROLE' using errcode = '22023';
  end if;
  perform private.enforce_rate_limit('team_invite', 20, interval '1 hour');
  select p.id, coalesce(nullif(p.name, ''), '@' || p.username::text) into v_user, v_name
    from public.profiles p
   where p.username = btrim(coalesce(p_username, ''), ' @')::extensions.citext
     and p.soft_deleted_at is null;
  if v_user is null then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.facility_staff
              where facility_id = p_facility_id and user_id = v_user and role = 'OWNER') then
    raise exception 'OWNER_ROLE_FIXED' using errcode = '22023';
  end if;

  insert into public.facility_staff (facility_id, user_id, role)
  values (p_facility_id, v_user, p_role)
  on conflict on constraint facility_staff_pkey do update set role = excluded.role;

  -- The app shows its staff tools from the account role.
  perform public.admin_grant_role(v_user::text, case when p_role = 'COACH' then 'coach' else 'staff' end);

  return jsonb_build_object('user_id', v_user, 'name', v_name, 'role', p_role);
end;
$$;

create or replace function public.invite_facility_staff(p_facility_id text, p_email text, p_role public.facility_role)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user uuid;
  v_name text;
begin
  if not public.is_facility_admin(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_role = 'OWNER' then
    raise exception 'INVALID_ROLE' using errcode = '22023';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    raise exception 'INVALID_EMAIL' using errcode = '22023';
  end if;

  perform private.enforce_rate_limit('team_invite', 20, interval '1 hour');
  select u.id into v_user
    from auth.users u
    join public.profiles p on p.id = u.id and p.soft_deleted_at is null
   where lower(u.email) = v_email and u.email_confirmed_at is not null
   order by u.created_at
   limit 1;

  if v_user is not null then
    if exists (select 1 from public.facility_staff
                where facility_id = p_facility_id and user_id = v_user and role = 'OWNER') then
      raise exception 'OWNER_ROLE_FIXED' using errcode = '22023';
    end if;
    perform private.grant_staff_seat(p_facility_id, v_user, p_role);
    update public.facility_staff_invites
       set accepted_at = now(), accepted_by = v_user
     where facility_id = p_facility_id and email = v_email::extensions.citext
       and accepted_at is null and cancelled_at is null;
    select coalesce(nullif(p.name, ''), '@' || p.username::text, v_email) into v_name
      from public.profiles p where p.id = v_user;
    return jsonb_build_object('status', 'ADDED', 'name', v_name, 'role', p_role);
  end if;

  insert into public.facility_staff_invites (facility_id, email, role, invited_by)
  values (p_facility_id, v_email::extensions.citext, p_role, auth.uid())
  on conflict (facility_id, email) where accepted_at is null and cancelled_at is null
  do update set role = excluded.role, invited_by = excluded.invited_by, created_at = now();
  return jsonb_build_object('status', 'INVITED', 'email', v_email, 'role', p_role);
end;
$$;
