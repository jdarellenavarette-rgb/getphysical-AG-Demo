-- =============================================================================
-- Edit and remove, for the records that could only be added.
--
-- An audit of the suite found records a business could create but not correct or
-- take away: a court, a plan, a contact's details, a session pack. Each can now be
-- edited, and removed when removing it loses no history. Where history exists the
-- record is kept and switched off instead, and the database says so.
-- =============================================================================

-- ----------------------------------------------------------------------------- courts
-- A court with no bookings ever made on it (or on its parts) can be deleted outright.
-- One that has been booked stays, switched off, so past bookings and what was paid
-- for them still add up.
create function public.delete_court(p_space_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_facility text;
begin
  select facility_id into v_facility from public.facility_spaces where id = p_space_id;
  if v_facility is null or not public.is_facility_admin(v_facility) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.space_bookings b
      join public.facility_spaces s on s.id = b.space_id
     where s.id = p_space_id or s.parent_id = p_space_id
  ) then
    raise exception 'COURT_HAS_BOOKINGS' using errcode = 'P0001',
      hint = 'Switch the court off instead; its past bookings are kept.';
  end if;
  delete from public.facility_spaces where id = p_space_id;
end;
$$;

-- ----------------------------------------------------------------------------- plans
-- A plan nobody has bought can be deleted. One that has been sold is referenced by
-- its orders (on delete restrict), so the delete is refused and it is switched off.
-- The standard plans (day pass, monthly) mirror into the venue's price columns that the
-- app reads, so those are only ever switched off.
grant delete on public.facility_products to authenticated;
create policy facility_products_admin_delete on public.facility_products
  for delete to authenticated using (public.is_facility_admin(facility_id) and legacy_sku is null);

-- ----------------------------------------------------------------------------- contacts
-- Fix a typo in a contact's name, phone or email without removing and re-adding them.
grant update (full_name, email, phone, notes) on public.facility_imported_members to authenticated;
create policy facility_imported_members_update on public.facility_imported_members
  for update to authenticated
  using (public.is_facility_staff(facility_id)) with check (public.is_facility_staff(facility_id));

-- ----------------------------------------------------------------------------- session packs
-- A coach corrects a pack's name, price or size, and deletes one made by mistake.
grant update (name, sessions_total, price_php) on public.coach_packs to authenticated;
grant delete on public.coach_packs to authenticated;
create policy coach_packs_update on public.coach_packs
  for update to authenticated using (coach_id = auth.uid()) with check (coach_id = auth.uid());
create policy coach_packs_delete on public.coach_packs
  for delete to authenticated using (coach_id = auth.uid());

create function public.guard_coach_pack_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used integer;
begin
  select count(*) into v_used from public.coach_sessions where pack_id = old.id;
  if tg_op = 'UPDATE' then
    if new.sessions_total < v_used then
      raise exception 'PACK_SMALLER_THAN_USED' using errcode = 'P0001';
    end if;
    return new;
  end if;
  -- Deleting would erase sessions held and orphan money recorded against the pack.
  if v_used > 0 or exists (
    select 1 from public.desk_payments p where p.kind = 'PACK' and p.ref_id = old.id
  ) then
    raise exception 'PACK_IN_USE' using errcode = 'P0001';
  end if;
  return old;
end;
$$;

create trigger coach_packs_guard_change
  before update of sessions_total or delete on public.coach_packs
  for each row execute function public.guard_coach_pack_change();

-- ----------------------------------------------------------------------------- classes
-- Capacity cannot drop below the people already booked.
create function public.guard_class_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.capacity < (select count(*) from public.class_bookings b
                      where b.session_id = new.id and b.status = 'BOOKED') then
    raise exception 'CLASS_CAPACITY_BELOW_BOOKED' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger class_sessions_guard_capacity
  before update of capacity on public.class_sessions
  for each row execute function public.guard_class_capacity();

revoke execute on function
  public.delete_court(uuid), public.guard_coach_pack_change(), public.guard_class_capacity()
  from public, anon;
grant execute on function public.delete_court(uuid) to authenticated;
