-- =============================================================================
-- GetPhysical — consent before joining a team, and limits on reaching people
--
-- Anyone can open a business. Until now its owner could then put any account on
-- the team, or on the member list, without that person agreeing, and use that
-- to message the whole user base, learn whether an email address has an
-- account, or read a coach's client list. This closes those paths:
--
--   • Teammates and coaches are invited and join only when they accept. An
--     invitation answers the same way whether or not the address has an account.
--   • Members are still added at the desk by username (the member is standing
--     there), but only through one checked, rate-limited function.
--   • A business's record of a person is joined to their account automatically
--     only when the person came to the business themselves.
--   • A coach's clients are shown to a business only when they are tied to it.
--   • Limits on messages, follows, event sign-ups and opening businesses.
--   • Private profiles keep their location and follower lists to themselves.
--   • Desk payments and messages cannot be changed once written.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Teammates join by accepting an invitation
-- -----------------------------------------------------------------------------
-- Nobody writes team rows directly any more; the functions below and the owner's
-- own row (written when a business is opened) are the only ways in.
revoke insert on public.facility_staff from authenticated;

alter table public.facility_staff_invites
  alter column email drop not null,
  add column invited_user uuid references public.profiles (id) on delete cascade,
  add constraint facility_staff_invites_who check (email is not null or invited_user is not null);

create unique index facility_staff_invites_one_pending_user
  on public.facility_staff_invites (facility_id, invited_user)
  where invited_user is not null and accepted_at is null and cancelled_at is null;

-- Invite by email. The answer is the same whether or not the address has an account,
-- so the invitation cannot be used to find out who uses GetPhysical.
create or replace function public.invite_facility_staff(p_facility_id text, p_email text, p_role public.facility_role)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_user uuid;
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

  if v_user is not null and exists (select 1 from public.facility_staff
                                     where facility_id = p_facility_id and user_id = v_user and role = 'OWNER') then
    raise exception 'OWNER_ROLE_FIXED' using errcode = '22023';
  end if;
  -- Someone already on the team only has their role changed.
  if v_user is not null and exists (select 1 from public.facility_staff
                                     where facility_id = p_facility_id and user_id = v_user) then
    update public.facility_staff set role = p_role
     where facility_id = p_facility_id and user_id = v_user and role <> 'OWNER';
    return jsonb_build_object('status', 'INVITED', 'email', v_email, 'role', p_role);
  end if;

  insert into public.facility_staff_invites (facility_id, email, invited_user, role, invited_by)
  values (p_facility_id, v_email::extensions.citext, v_user, p_role, auth.uid())
  on conflict (facility_id, email) where accepted_at is null and cancelled_at is null
  do update set role = excluded.role, invited_by = excluded.invited_by, created_at = now(),
                invited_user = excluded.invited_user;
  return jsonb_build_object('status', 'INVITED', 'email', v_email, 'role', p_role);
end;
$$;

-- Invite by username. The person sees the invitation in the Business Suite and accepts it there.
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

  if exists (select 1 from public.facility_staff where facility_id = p_facility_id and user_id = v_user) then
    update public.facility_staff set role = p_role where facility_id = p_facility_id and user_id = v_user;
    return jsonb_build_object('status', 'UPDATED', 'user_id', v_user, 'name', v_name, 'role', p_role);
  end if;

  insert into public.facility_staff_invites (facility_id, invited_user, role, invited_by)
  values (p_facility_id, v_user, p_role, auth.uid())
  on conflict (facility_id, invited_user)
    where invited_user is not null and accepted_at is null and cancelled_at is null
  do update set role = excluded.role, invited_by = excluded.invited_by, created_at = now();
  return jsonb_build_object('status', 'INVITED', 'user_id', v_user, 'name', v_name, 'role', p_role);
end;
$$;

-- Invitations waiting for the signed-in person: made to their account or to their confirmed email.
create function public.my_staff_invitations()
returns table (invite_id uuid, facility_id text, facility_name text, business_kind public.business_kind,
               role public.facility_role, invited_by_name text, invited_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, f.id, f.name, f.business_kind, i.role,
         coalesce(nullif(p.name, ''), '@' || p.username::text, 'Someone'), i.created_at
    from public.facility_staff_invites i
    join public.facilities f on f.id = i.facility_id and f.closed_at is null
    left join public.profiles p on p.id = i.invited_by
   where i.accepted_at is null and i.cancelled_at is null
     and (i.invited_user = auth.uid()
          or i.email = (select lower(u.email)::extensions.citext from auth.users u
                         where u.id = auth.uid() and u.email_confirmed_at is not null))
     and not exists (select 1 from public.facility_staff s where s.facility_id = f.id and s.user_id = auth.uid())
   order by i.created_at desc;
$$;

-- The invited person accepts (joins the team with the invited role) or declines.
create function public.respond_staff_invite(p_invite_id uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.facility_staff_invites%rowtype;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  select * into v_invite from public.facility_staff_invites i
   where i.id = p_invite_id and i.accepted_at is null and i.cancelled_at is null
     and exists (select 1 from public.my_staff_invitations() m where m.invite_id = i.id)
   for update;
  if not found then
    raise exception 'INVITE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_accept then
    perform private.grant_staff_seat(v_invite.facility_id, v_uid, v_invite.role);
    update public.facility_staff_invites set accepted_at = now(), accepted_by = v_uid where id = p_invite_id;
    return 'ACCEPTED';
  end if;
  update public.facility_staff_invites set cancelled_at = now() where id = p_invite_id;
  return 'DECLINED';
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Members are added at the desk through one checked function
-- -----------------------------------------------------------------------------
-- Members joining a community club themselves still insert their own row (memberships_self_join_community).
drop policy memberships_staff_add on public.facility_memberships;

-- Staff add someone who gave their username at the desk. Returns ADDED, REACTIVATED or ALREADY.
create function public.add_member_by_username(p_facility_id text, p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_name text;
  v_status public.membership_status;
begin
  if not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  perform private.enforce_rate_limit('add_member', 120, interval '1 hour');
  select p.id, coalesce(nullif(p.name, ''), '@' || p.username::text) into v_user, v_name
    from public.profiles p
   where p.username = btrim(coalesce(p_username, ''), ' @')::extensions.citext
     and p.soft_deleted_at is null;
  if v_user is null then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;

  select status into v_status from public.facility_memberships
   where facility_id = p_facility_id and user_id = v_user;
  if v_status = 'ACTIVE' then
    return jsonb_build_object('result', 'ALREADY', 'user_id', v_user, 'name', v_name);
  elsif v_status is not null then
    update public.facility_memberships set status = 'ACTIVE'
     where facility_id = p_facility_id and user_id = v_user;
    return jsonb_build_object('result', 'REACTIVATED', 'user_id', v_user, 'name', v_name);
  end if;
  insert into public.facility_memberships (facility_id, user_id, status, source)
  values (p_facility_id, v_user, 'ACTIVE', 'STAFF_ADDED');
  return jsonb_build_object('result', 'ADDED', 'user_id', v_user, 'name', v_name);
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Records join an account only when the person came to the business themselves
-- -----------------------------------------------------------------------------
create or replace function public.link_contact_on_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A membership the business created says nothing about who owns an email address.
  if new.source in ('JOIN', 'PURCHASE') then
    perform private.link_contact_for_user(new.facility_id, new.user_id);
  end if;
  return new;
end;
$$;

create or replace function public.link_contact_on_create()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if new.email is null or new.user_id is not null then
    return new;
  end if;
  select u.id into v_user
    from auth.users u
   where lower(u.email) = lower(new.email) and u.email_confirmed_at is not null
     and (
       exists (select 1 from public.facility_memberships m
                where m.facility_id = new.facility_id and m.user_id = u.id and m.source in ('JOIN', 'PURCHASE'))
       or exists (select 1 from public.event_registrations r
                    join public.events e on e.id = r.event_id
                   where e.facility_id = new.facility_id and r.user_id = u.id)
     )
     and not exists (select 1 from public.facility_imported_members c
                      where c.facility_id = new.facility_id and c.user_id = u.id)
   limit 1;
  if v_user is not null then
    new.user_id := v_user;
    new.linked_at := now();
  end if;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. A coach's clients, as a business sees them: only those tied to the business
-- -----------------------------------------------------------------------------
-- Whether a coach's client has a link of their own to this business.
create function private.client_tied_to(p_facility_id text, p_client uuid, p_link_facility text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_link_facility = p_facility_id
      or exists (select 1 from public.facility_memberships m
                  where m.facility_id = p_facility_id and m.user_id = p_client and m.status <> 'CANCELLED')
      or exists (select 1 from public.event_registrations r join public.events e on e.id = r.event_id
                  where e.facility_id = p_facility_id and r.user_id = p_client)
      or exists (select 1 from public.class_bookings b where b.facility_id = p_facility_id and b.user_id = p_client)
      or exists (select 1 from public.space_bookings b where b.facility_id = p_facility_id and b.user_id = p_client);
$$;

create or replace function public.business_coach_roster(p_facility_id text)
returns table (
  coach_id uuid,
  coach_name text,
  client_id uuid,
  name text,
  username text,
  status public.membership_status,
  awaiting text,
  since timestamptz,
  is_mine boolean,
  last_workout_at timestamptz,
  workouts_7d integer,
  workouts_28d integer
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
  select cc.coach_id,
         coalesce(nullif(cp.name, ''), '@' || cp.username::text, 'Coach'),
         cc.client_id,
         coalesce(nullif(p.name, ''), '@' || p.username::text, 'Member'),
         p.username::text,
         cc.status,
         case when cc.status <> 'PENDING' then null
              when cc.invited_by = cc.coach_id then 'CLIENT' else 'COACH' end,
         cc.created_at,
         cc.coach_id = auth.uid(),
         case when mine.ok then w.last_at end,
         case when mine.ok then coalesce(w.n7, 0)::integer end,
         case when mine.ok then coalesce(w.n28, 0)::integer end
    from public.coach_clients cc
    join public.facility_staff s on s.facility_id = p_facility_id and s.user_id = cc.coach_id
    join public.profiles cp on cp.id = cc.coach_id
    join public.profiles p on p.id = cc.client_id
    cross join lateral (select cc.coach_id = auth.uid() and cc.status = 'ACTIVE' as ok) mine
    left join lateral (
      select max(l.created_at) as last_at,
             count(*) filter (where l.created_at >= now() - interval '7 days') as n7,
             count(*) filter (where l.created_at >= now() - interval '28 days') as n28
        from (
          select wl.created_at from public.workouts_lift wl where wl.user_id = cc.client_id and mine.ok
          union all
          select wm.created_at from public.workouts_move wm where wm.user_id = cc.client_id and mine.ok
        ) l
    ) w on true
   where cc.status <> 'CANCELLED'
     -- The coach sees all of their own clients; the rest of the team only those tied to this business.
     and (cc.coach_id = auth.uid() or private.client_tied_to(p_facility_id, cc.client_id, cc.facility_id))
   order by (cc.coach_id = auth.uid()) desc, (cc.status = 'PENDING') desc, w.last_at asc nulls first, cc.created_at;
end;
$$;

create or replace function private.has_tie(p_facility_id text, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.facility_memberships m
                  where m.facility_id = p_facility_id and m.user_id = p_user_id and m.status = 'ACTIVE')
      or exists (select 1 from public.event_registrations r
                   join public.events e on e.id = r.event_id
                  where e.facility_id = p_facility_id and r.user_id = p_user_id and r.status = 'REGISTERED')
      or exists (select 1 from public.class_bookings b
                  where b.facility_id = p_facility_id and b.user_id = p_user_id and b.status <> 'CANCELLED')
      or exists (select 1 from public.space_bookings b
                  where b.facility_id = p_facility_id and b.user_id = p_user_id and b.status = 'CONFIRMED')
      or exists (select 1 from public.coach_clients cc
                  where cc.client_id = p_user_id and cc.status = 'ACTIVE' and cc.facility_id = p_facility_id);
$$;

-- -----------------------------------------------------------------------------
-- 5. Limits per account
-- -----------------------------------------------------------------------------
create function private.limit_per_account()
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
    when 'messages' then perform private.enforce_rate_limit('message', 2000, interval '1 hour');
    when 'follows' then perform private.enforce_rate_limit('follow', 200, interval '1 hour');
    when 'event_registrations' then perform private.enforce_rate_limit('event_signup', 60, interval '1 hour');
    when 'facilities' then perform private.enforce_rate_limit('open_business', 5, interval '1 day');
    when 'facility_imported_members' then perform private.enforce_rate_limit('contact_row', 5000, interval '1 hour');
  end case;
  return new;
end;
$$;

create trigger messages_limit before insert on public.messages
  for each row execute function private.limit_per_account();
create trigger follows_limit before insert on public.follows
  for each row execute function private.limit_per_account();
create trigger event_registrations_limit before insert on public.event_registrations
  for each row execute function private.limit_per_account();
create trigger facilities_limit before insert on public.facilities
  for each row execute function private.limit_per_account();
create trigger facility_imported_members_limit before insert on public.facility_imported_members
  for each row execute function private.limit_per_account();

-- A business id that looks like a sample workspace's is reserved for the suite's own sample.
create function private.guard_reserved_facility_id()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id like 'demo\_%' and current_user = 'authenticated' then
    raise exception 'RESERVED_BUSINESS_ID' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger facilities_reserved_id before insert on public.facilities
  for each row execute function private.guard_reserved_facility_id();

-- -----------------------------------------------------------------------------
-- 6. Privacy of profiles and follows
-- -----------------------------------------------------------------------------
-- Location is the person's own (get_my_profile returns it to them).
revoke select (home_location) on public.profiles from authenticated;

drop policy follows_read on public.follows;
create policy follows_read on public.follows
  for select to authenticated
  using (
    follower_id = auth.uid() or followee_id = auth.uid()
    or (status = 'ACCEPTED' and public.can_view_user_content(followee_id) and public.can_view_user_content(follower_id))
  );

-- -----------------------------------------------------------------------------
-- 7. Desk payments and messages stay as written
-- -----------------------------------------------------------------------------
create function private.forbid_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'RECORD_IS_APPEND_ONLY' using errcode = 'P0001';
end;
$$;

create trigger desk_payments_append_only before update or delete on public.desk_payments
  for each row execute function private.forbid_change();
create trigger messages_append_only before update or delete on public.messages
  for each row execute function private.forbid_change();

-- -----------------------------------------------------------------------------
-- 8. An event belongs to a business only if its team put it there
-- -----------------------------------------------------------------------------
drop policy events_insert on public.events;
create policy events_insert on public.events
  for insert to authenticated
  with check (
    organizer_id = auth.uid()
    and (
      (facility_id is not null and public.is_facility_staff(facility_id))
      or (facility_id is null
          and exists (select 1 from public.profiles p where p.id = auth.uid() and 'organizer' = any (coalesce(p.roles, '{}'))))
    )
  );
drop policy events_update on public.events;
create policy events_update on public.events
  for update to authenticated
  using (public.can_manage_event(id))
  with check (public.can_manage_event(id) and (facility_id is null or public.is_facility_staff(facility_id)));

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
revoke execute on function
  public.my_staff_invitations(), public.respond_staff_invite(uuid, boolean),
  public.add_member_by_username(text, text), private.client_tied_to(text, uuid, text),
  private.limit_per_account(), private.guard_reserved_facility_id(), private.forbid_change()
  from public, anon, authenticated;
grant execute on function
  public.my_staff_invitations(), public.respond_staff_invite(uuid, boolean), public.add_member_by_username(text, text)
  to authenticated;
