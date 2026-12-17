-- =============================================================================
-- Invite someone to the team by email.
--
-- Until now a teammate had to create an account first and tell the owner their
-- username. An owner or admin can now enter an email address:
--   * if a confirmed account already uses that address, the person is added at once;
--   * otherwise the invitation waits, and the person joins the team automatically
--     the moment they create an account with that address and confirm it.
-- Only confirmed addresses count, so nobody can claim an invitation by typing
-- someone else's email at sign-up.
-- =============================================================================

create table public.facility_staff_invites (
  id uuid primary key default extensions.gen_random_uuid(),
  facility_id text not null references public.facilities (id) on delete cascade,
  email extensions.citext not null,
  role public.facility_role not null check (role <> 'OWNER'),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz
);

-- One waiting invitation per address per business.
create unique index facility_staff_invites_one_pending
  on public.facility_staff_invites (facility_id, email)
  where accepted_at is null and cancelled_at is null;
create index facility_staff_invites_email_idx
  on public.facility_staff_invites (email)
  where accepted_at is null and cancelled_at is null;

alter table public.facility_staff_invites enable row level security;
revoke all on public.facility_staff_invites from anon, authenticated;
grant select on public.facility_staff_invites to authenticated;

-- Owners and admins see their business's invitations. All changes go through the functions below.
create policy facility_staff_invites_read on public.facility_staff_invites
  for select to authenticated
  using (public.is_facility_admin(facility_id));

-- Put a person on a team with a role, never touching an owner's row.
create function private.grant_staff_seat(p_facility_id text, p_user uuid, p_role public.facility_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.facility_staff (facility_id, user_id, role)
  values (p_facility_id, p_user, p_role)
  on conflict on constraint facility_staff_pkey do update set role = excluded.role
    where public.facility_staff.role <> 'OWNER';
  -- The app shows its staff tools from the account role.
  perform public.admin_grant_role(p_user::text, case when p_role = 'COACH' then 'coach' else 'staff' end);
end;
$$;

-- Invite by email. Returns { status: 'ADDED', name } when the account already exists,
-- or { status: 'INVITED', email } when the invitation is waiting for them to sign up.
create function public.invite_facility_staff(p_facility_id text, p_email text, p_role public.facility_role)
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

-- Withdraw an invitation that has not been taken up.
create function public.cancel_staff_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_facility text;
begin
  select facility_id into v_facility from public.facility_staff_invites
   where id = p_invite_id and accepted_at is null and cancelled_at is null;
  if v_facility is null then
    raise exception 'INVITE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if not public.is_facility_admin(v_facility) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.facility_staff_invites set cancelled_at = now() where id = p_invite_id;
end;
$$;

-- When an account's email becomes confirmed, take up every invitation waiting for it.
-- A problem here must never stop someone signing up, so it is caught and logged.
create function private.claim_staff_invites()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  if new.email is null or new.email_confirmed_at is null then
    return new;
  end if;
  begin
    for r in
      select i.id, i.facility_id, i.role
        from public.facility_staff_invites i
        join public.facilities f on f.id = i.facility_id
       where i.email = lower(new.email)::extensions.citext
         and i.accepted_at is null and i.cancelled_at is null
    loop
      if exists (select 1 from public.profiles p where p.id = new.id) then
        perform private.grant_staff_seat(r.facility_id, new.id, r.role);
        update public.facility_staff_invites
           set accepted_at = now(), accepted_by = new.id
         where id = r.id;
      end if;
    end loop;
  exception when others then
    raise warning 'claim_staff_invites failed for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

-- Named to sort after on_auth_user_created, which creates the profile this needs.
create trigger on_auth_user_staff_invites_insert
  after insert on auth.users
  for each row execute function private.claim_staff_invites();
create trigger on_auth_user_staff_invites_confirm
  after update of email_confirmed_at, email on auth.users
  for each row
  when (new.email_confirmed_at is not null
        and (old.email_confirmed_at is null or old.email is distinct from new.email))
  execute function private.claim_staff_invites();

revoke execute on function
  private.grant_staff_seat(text, uuid, public.facility_role), private.claim_staff_invites(),
  public.invite_facility_staff(text, text, public.facility_role), public.cancel_staff_invite(uuid)
  from public, anon, authenticated;
grant execute on function
  public.invite_facility_staff(text, text, public.facility_role), public.cancel_staff_invite(uuid)
  to authenticated;
