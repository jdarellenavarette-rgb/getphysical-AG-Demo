-- =============================================================================
-- GetPhysical — smaller fixes at the desk and on court prices
--
-- 1. A reversal made after its till shift was closed went into that closed
--    shift, so the money handed back never showed in any open drawer. It now
--    goes into the open shift of whoever reverses it (the closed shift's
--    figures, taken when it closed, stay as they were).
-- 2. Tapping "record" twice recorded a payment twice. The same payment for the
--    same thing, by the same person, within two minutes is refused.
-- 3. A court booking was priced by its start hour only, so 4–6 PM with peak
--    from 5 PM was all off-peak. It is now priced minute by minute.
-- =============================================================================

create or replace function public.attach_payment_to_shift()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reverses is not null then
    -- A reversal undoes the entry in the shift that took it, while that shift is still open.
    select d.shift_id into new.shift_id
      from public.desk_payments d
      join public.desk_shifts s on s.id = d.shift_id and s.closed_at is null
     where d.id = new.reverses;
    if new.shift_id is not null then
      return new;
    end if;
  end if;
  select s.id into new.shift_id
    from public.desk_shifts s
   where s.facility_id = new.facility_id and s.opened_by = auth.uid() and s.closed_at is null;
  return new;
end;
$$;

create function private.refuse_duplicate_desk_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reverses is null and exists (
    select 1 from public.desk_payments d
     where d.facility_id = new.facility_id
       and d.kind = new.kind
       and d.ref_id is not distinct from new.ref_id
       and d.user_id is not distinct from new.user_id
       and d.amount_php = new.amount_php
       and d.method = new.method
       and d.taken_by is not distinct from new.taken_by
       and d.reverses is null
       and d.created_at > now() - interval '2 minutes'
       and not exists (select 1 from public.desk_payments r where r.reverses = d.id)
  ) then
    raise exception 'DUPLICATE_PAYMENT' using errcode = 'P0001',
      hint = 'The same payment was recorded a moment ago.';
  end if;
  return new;
end;
$$;

create trigger desk_payments_refuse_duplicate
  before insert on public.desk_payments
  for each row execute function private.refuse_duplicate_desk_payment();

create or replace function public.price_space_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rate numeric;
  v_peak numeric;
  v_from smallint;
  v_to smallint;
  v_minutes integer := round(extract(epoch from (new.ends_at - new.starts_at)) / 60);
  v_peak_minutes integer := 0;
begin
  select s.rate_php, s.peak_rate_php, f.peak_start_hour, f.peak_end_hour
    into v_rate, v_peak, v_from, v_to
    from public.facility_spaces s
    join public.facilities f on f.id = s.facility_id
   where s.id = new.space_id;
  if v_rate is null then
    new.price_php := null;
    return new;
  end if;
  -- Each minute in the peak hours (Philippine time) at the peak rate, the rest at the normal rate.
  if v_peak is not null and v_from is not null and v_to is not null and v_minutes > 0 then
    select count(*) into v_peak_minutes
      from generate_series(new.starts_at, new.ends_at - interval '1 minute', interval '1 minute') t
     where extract(hour from t at time zone 'Asia/Manila') >= v_from
       and extract(hour from t at time zone 'Asia/Manila') < v_to;
  end if;
  new.price_php := round(
    (coalesce(v_peak, v_rate) * v_peak_minutes + v_rate * (v_minutes - v_peak_minutes)) / 60, 2);
  return new;
end;
$$;
