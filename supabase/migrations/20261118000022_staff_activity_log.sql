-- =============================================================================
-- GetPhysical — a record of what the team changed
--
-- When several people run a business, the owner needs to see who changed a
-- price, gave away a pass, reversed a payment or removed a teammate. This log is
-- written by the database itself, on every change a team member makes to the
-- business's records, whichever screen or app the change came from.
--
-- It is append-only: there is no way to edit or delete an entry. Owners and
-- admins can read their own business's entries.
--
-- What is recorded: who, when, which kind of record, and what happened. For an
-- edit, the names of the fields that changed, with before and after values for
-- a fixed list of plain fields (names, prices, dates, statuses). Free text,
-- payout account details and anything not on that list are named but not copied.
-- A member acting for themselves (joining, booking, buying) is not a team action
-- and is not logged; neither is anything the system does on its own.
-- =============================================================================

create table public.facility_audit_log (
  id          bigint generated always as identity primary key,
  facility_id text        not null,
  actor_id    uuid        not null,
  subject     text        not null,
  action      text        not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  label       text,
  details     jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index facility_audit_log_recent on public.facility_audit_log (facility_id, id desc);

alter table public.facility_audit_log enable row level security;
revoke all on public.facility_audit_log from public, anon, authenticated;
grant select on public.facility_audit_log to authenticated;
create policy facility_audit_log_read on public.facility_audit_log
  for select to authenticated
  using (public.is_facility_admin(facility_id));

create function private.block_audit_log_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'AUDIT_LOG_IS_APPEND_ONLY' using errcode = '42501';
end;
$$;

create trigger facility_audit_log_append_only
  before update or delete on public.facility_audit_log
  for each row execute function private.block_audit_log_change();
create trigger facility_audit_log_no_truncate
  before truncate on public.facility_audit_log
  for each statement execute function private.block_audit_log_change();

-- Writes one entry for a change made by a team member. The trigger argument is
-- the column that holds the business id ('facility_id', or 'id' on facilities).
create function private.log_staff_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_new jsonb;
  v_old jsonb;
  v_row jsonb;
  v_facility text;
  v_label text;
  v_person uuid;
  v_details jsonb := '{}'::jsonb;
  v_key text;
  -- Fields whose values are safe and useful to show in the log.
  c_shown constant text[] := array[
    'name', 'title', 'full_name', 'label', 'role', 'status', 'email', 'kind', 'method', 'pass_type',
    'price_php', 'rate_php', 'peak_rate_php', 'amount_php', 'entry_fee_php', 'day_pass_price_php',
    'monthly_sub_price_php', 'court_hourly_price_php', 'duration_days', 'sessions_total', 'capacity',
    'max_capacity', 'starts_at', 'ends_at', 'valid_until', 'publish_at', 'expires_on', 'is_active',
    'enabled', 'is_open', 'sells_passes', 'sells_memberships', 'app_booking', 'membership_grace_days',
    'peak_start_hour', 'peak_end_hour', 'booked_for', 'booked_name', 'payer_name', 'audience',
    'recipient_count', 'hours', 'address', 'category', 'sport', 'instructor', 'closed_at', 'reverses'
  ];
  -- Fields the system keeps up to date by itself; a change to these alone is not an action.
  c_ignored constant text[] := array[
    'updated_at', 'created_at', 'inside_now_count', 'live_capacity', 'free_member_count', 'rating',
    'review_count', 'location', 'coords', 'has_active_challenge', 'attended_at', 'linked_at'
  ];
begin
  if v_uid is null then
    return null;
  end if;
  if tg_op <> 'DELETE' then
    v_new := to_jsonb(new);
  end if;
  if tg_op <> 'INSERT' then
    v_old := to_jsonb(old);
  end if;
  v_row := coalesce(v_new, v_old);
  v_facility := v_row ->> tg_argv[0];
  if v_facility is null or not public.is_facility_staff(v_facility) then
    return null;
  end if;
  -- Rows swept away because the whole business was deleted are not individual actions.
  if not exists (select 1 from public.facilities f where f.id = v_facility) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    for v_key in
      select n.key from jsonb_each(v_new) n
       where n.value is distinct from v_old -> n.key and not n.key = any (c_ignored)
       order by n.key
    loop
      v_details := v_details || jsonb_build_object(
        v_key,
        case when v_key = any (c_shown) then jsonb_build_array(v_old -> v_key, v_new -> v_key) else 'null'::jsonb end
      );
    end loop;
    if v_details = '{}'::jsonb then
      return null;
    end if;
  else
    select coalesce(jsonb_object_agg(f.key, f.value), '{}'::jsonb) into v_details
      from jsonb_each(v_row) f
     where f.key = any (c_shown) and f.value <> 'null'::jsonb;
  end if;

  -- A short name for the record: its own name, or the person it is about.
  v_label := coalesce(
    nullif(v_row ->> 'name', ''), nullif(v_row ->> 'title', ''), nullif(v_row ->> 'full_name', ''),
    nullif(v_row ->> 'label', ''), nullif(v_row ->> 'booked_for', ''), nullif(v_row ->> 'booked_name', ''),
    nullif(v_row ->> 'payer_name', ''), nullif(v_row ->> 'email', '')
  );
  if v_label is null then
    v_person := coalesce(
      nullif(v_row ->> 'user_id', ''), nullif(v_row ->> 'owner_id', ''), nullif(v_row ->> 'client_id', '')
    )::uuid;
    if v_person is not null then
      select coalesce(nullif(p.name, ''), '@' || p.username::text) into v_label
        from public.profiles p where p.id = v_person;
    end if;
  end if;

  insert into public.facility_audit_log (facility_id, actor_id, subject, action, label, details)
  values (v_facility, v_uid, tg_table_name, tg_op, left(v_label, 120), v_details);
  return null;
exception when others then
  -- The log must never be the reason a real change fails.
  raise warning 'staff activity log skipped for %: %', tg_table_name, sqlerrm;
  return null;
end;
$$;

revoke execute on function private.log_staff_change(), private.block_audit_log_change()
  from public, anon, authenticated;

create trigger facilities_audit after update on public.facilities
  for each row execute function private.log_staff_change('id');

do $$
declare
  t text;
begin
  foreach t in array array[
    'facility_staff', 'facility_staff_invites', 'facility_memberships', 'facility_imported_members',
    'facility_products', 'facility_spaces', 'facility_automations', 'facility_payout_accounts',
    'class_sessions', 'class_bookings', 'space_bookings', 'events', 'passes', 'desk_payments',
    'coach_packs', 'crm_broadcasts', 'business_posts'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.log_staff_change(''facility_id'')',
      t || '_audit', t
    );
  end loop;
end;
$$;

-- The newest entries for a business, with the name of whoever made each change.
-- Pass the last id seen as p_before to read further back.
create function public.facility_activity(p_facility_id text, p_before bigint default null, p_limit integer default 50)
returns table (
  id bigint,
  created_at timestamptz,
  actor_name text,
  subject text,
  action text,
  label text,
  details jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_facility_admin(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
    select l.id, l.created_at,
           coalesce(nullif(p.name, ''), '@' || p.username::text, 'A former team member'),
           l.subject, l.action, l.label, l.details
      from public.facility_audit_log l
      left join public.profiles p on p.id = l.actor_id and p.soft_deleted_at is null
     where l.facility_id = p_facility_id and (p_before is null or l.id < p_before)
     order by l.id desc
     limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

revoke execute on function public.facility_activity(text, bigint, integer) from public, anon;
grant execute on function public.facility_activity(text, bigint, integer) to authenticated;
