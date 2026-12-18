-- =============================================================================
-- GetPhysical — session packs for coaching clients without the app
--
-- A session pack could only be sold to someone with a GetPhysical account on
-- the coach's client list. A coach can now also sell one to a contact record of
-- their coaching business (someone they added by name, phone or email). Those
-- clients count toward the free plan's limit of 3 active clients, like app
-- clients, so the limit can't be got around this way. A contact with packs
-- can't be deleted while the packs exist (the sessions and payments would be
-- left without a name).
-- =============================================================================

alter table public.coach_packs
  alter column client_id drop not null,
  add column contact_id uuid references public.facility_imported_members (id) on delete restrict,
  add constraint coach_packs_has_client check (num_nonnulls(client_id, contact_id) = 1);

create index coach_packs_contact_idx on public.coach_packs (contact_id) where contact_id is not null;

grant insert (contact_id) on public.coach_packs to authenticated;

-- A pack is sold to someone on the coach's list, or to a contact of the coaching business the
-- coach works in; within the free plan's limit either way.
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
    if not exists (
      select 1 from public.coach_clients cc
       where cc.coach_id = new.coach_id and cc.client_id = new.client_id and cc.status <> 'CANCELLED'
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

  -- A new contact client counts toward the free plan's 3 active clients.
  select coach_plan into v_plan from public.profiles where id = new.coach_id for update;
  if v_plan = 'FREE' and not exists (
    select 1 from public.coach_packs p where p.coach_id = new.coach_id and p.contact_id = new.contact_id
  ) then
    select (select count(*) from public.coach_clients cc where cc.coach_id = new.coach_id and cc.status = 'ACTIVE')
         + (select count(distinct p.contact_id) from public.coach_packs p
             where p.coach_id = new.coach_id and p.contact_id is not null)
      into v_active;
    if v_active >= 3 then
      raise exception 'COACH_FREE_CLIENT_CAP_REACHED' using errcode = 'P0001',
        hint = 'Free coach profiles are limited to 3 clients.';
    end if;
  end if;
  return new;
end;
$$;

-- And the other way round: a new app client counts the clients without the app too.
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

  select coach_plan into v_plan
    from public.profiles
   where id = new.coach_id
   for update;

  if v_plan = 'FREE' then
    select (select count(*) from public.coach_clients
             where coach_id = new.coach_id and status = 'ACTIVE' and client_id <> new.client_id)
         + (select count(distinct p.contact_id) from public.coach_packs p
             where p.coach_id = new.coach_id and p.contact_id is not null)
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
