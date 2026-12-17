-- =============================================================================
-- Overview totals counted in the database.
--
-- The gym Overview used to download every scan in the period and count them in
-- the web app. The API returns at most 1,000 rows per request, so a venue with
-- more scans than that saw totals that were too low. This function counts in
-- the database and returns one small summary, whatever the number of scans.
-- =============================================================================

-- Granted and denied scans for a venue, summarised for the Overview.
--
--   p_range_start     start of the period being viewed
--   p_previous_start  start of the equally long period before it
--   p_since           earliest instant the hourly breakdown should cover
--   p_today_start     start of today in the venue's time zone
--
-- Only the venue's team gets figures; anyone else gets null.
create function public.facility_scan_summary(
  p_facility_id text,
  p_range_start timestamptz,
  p_previous_start timestamptz,
  p_since timestamptz,
  p_today_start timestamptz
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with scans as (
    select s.created_at, s.status, s.user_id, (p.sku_id = 'COMP_PASS') is true as is_free
    from public.access_scans s
    left join public.passes p on p.id = s.pass_id
    where s.facility_id = p_facility_id
      and s.created_at >= least(p_previous_start, p_since)
  ),
  hourly as (
    select date_trunc('hour', created_at) as hour_start, count(*) as granted
    from scans
    where status = 'GRANTED' and created_at >= least(p_range_start, p_since)
    group by 1
  )
  select case when public.is_facility_staff(p_facility_id) then jsonb_build_object(
    'current', (select count(*) from scans where status = 'GRANTED' and created_at >= p_range_start),
    'previous', (select count(*) from scans
                 where status = 'GRANTED' and created_at >= p_previous_start and created_at < p_range_start),
    'denied', (select count(*) from scans where status = 'DENIED' and created_at >= p_range_start),
    'denied_today', (select count(*) from scans where status = 'DENIED' and created_at >= p_today_start),
    'inside', (select count(*) from scans
               where status = 'GRANTED' and created_at >= now() - interval '2 hours'),
    'free_entries', (select count(*) from scans
                     where status = 'GRANTED' and created_at >= p_range_start and is_free),
    'free_members', (select count(distinct user_id) from scans
                     where status = 'GRANTED' and created_at >= p_range_start and is_free),
    'hours', coalesce(
      (select jsonb_agg(jsonb_build_array(hour_start, granted) order by hour_start) from hourly),
      '[]'::jsonb)
  ) end;
$$;

revoke execute on function public.facility_scan_summary(text, timestamptz, timestamptz, timestamptz, timestamptz)
  from public, anon;
grant execute on function public.facility_scan_summary(text, timestamptz, timestamptz, timestamptz, timestamptz)
  to authenticated;
