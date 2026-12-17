-- What the member app needs to close three loops the Business Suite already
-- opens: signing up for an event without scanning a code, answering a coach's
-- invitation, and knowing whether a venue can take a payment in the app before
-- offering a checkout that cannot finish.

-- -----------------------------------------------------------------------------
-- 1. Events a person can sign up for
-- -----------------------------------------------------------------------------
-- Published events that have not ended, soonest first, with the places left and
-- the caller's own sign-up. Sample workspaces and closed businesses are left out.
create function public.upcoming_events(p_facility_id text default null)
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
           else greatest(e.capacity - (select count(*) from public.event_registrations r
                                        where r.event_id = e.id and r.status = 'REGISTERED')::integer, 0)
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

-- Signs the caller up, or changes their category. The existing triggers decide
-- whether the event is open, has room, and offers the category.
create function public.register_for_event(p_event_id uuid, p_category text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_categories text[];
  v_category text := nullif(btrim(coalesce(p_category, '')), '');
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  select e.categories into v_categories from public.events e where e.id = p_event_id;
  if not found then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if cardinality(v_categories) > 0 and v_category is null then
    raise exception 'CATEGORY_REQUIRED' using errcode = '22023';
  end if;

  insert into public.event_registrations as r (event_id, user_id, category)
  values (p_event_id, v_uid, v_category)
  on conflict (event_id, user_id) do update
    set status = 'REGISTERED',
        category = excluded.category,
        registered_at = case when r.status = 'CANCELLED' then now() else r.registered_at end;
  return 'REGISTERED';
end;
$$;

-- Gives the place back. Not after the person has been marked as arrived.
create function public.cancel_event_registration(p_event_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  update public.event_registrations
     set status = 'CANCELLED'
   where event_id = p_event_id and user_id = v_uid and status = 'REGISTERED' and checked_in_at is null;
  if not found then
    raise exception 'NOT_REGISTERED' using errcode = 'P0002';
  end if;
  return 'CANCELLED';
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. The coaches a person works with, and invitations waiting for an answer
-- -----------------------------------------------------------------------------
-- Answering uses the existing respond_coach_invite(). Ending the link is the
-- client's own update of the row to CANCELLED, which row-level security allows.
create function public.my_coaches()
returns table (
  coach_id uuid,
  name text,
  username text,
  avatar_url text,
  status public.membership_status,
  since timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.coach_id, coalesce(nullif(p.name, ''), '@' || p.username::text, 'Coach'), p.username::text,
         p.avatar_url, c.status, coalesce(c.updated_at, c.created_at)
    from public.coach_clients c
    join public.profiles p on p.id = c.coach_id
   where c.client_id = auth.uid()
     and p.soft_deleted_at is null
     and (c.status = 'ACTIVE' or (c.status = 'PENDING' and c.invited_by = c.coach_id))
   order by (c.status = 'PENDING') desc, coalesce(c.updated_at, c.created_at) desc;
$$;

-- -----------------------------------------------------------------------------
-- 3. Can this venue take a payment in the app right now?
-- -----------------------------------------------------------------------------
-- The same conditions create_payment_order() applies to the venue's payout
-- account, as a yes or no, so the app can say "pay at the front desk" instead of
-- opening a checkout that will be refused.
create function public.facility_takes_app_payments(p_facility_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.facility_payout_accounts a
      join public.facilities f on f.id = a.facility_id
     where a.facility_id = p_facility_id
       and f.closed_at is null
       and a.charges_enabled
       and (not a.is_sandbox or public.payments_mode() = 'sandbox')
       and case coalesce(a.preferred_provider,
                         case f.registry_type
                           when 'COMMERCIAL' then 'XENDIT'::public.payment_provider
                           else 'STRIPE'::public.payment_provider
                         end)
             when 'XENDIT' then a.xendit_sub_account_id is not null
             when 'STRIPE' then a.stripe_account_id is not null
             else true
           end
  );
$$;

revoke execute on function
  public.upcoming_events(text), public.register_for_event(uuid, text),
  public.cancel_event_registration(uuid), public.my_coaches(),
  public.facility_takes_app_payments(text)
  from public, anon, authenticated;
grant execute on function public.upcoming_events(text), public.facility_takes_app_payments(text)
  to anon, authenticated;
grant execute on function
  public.register_for_event(uuid, text), public.cancel_event_registration(uuid), public.my_coaches()
  to authenticated;
