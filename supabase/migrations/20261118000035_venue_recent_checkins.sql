-- =============================================================================
-- GetPhysical — how busy a venue is, for the app
--
-- Discover showed "how busy" from a column nothing ever updated, so every
-- venue read 0. The Business Suite already estimates who is inside from
-- check-ins in the last two hours (exits are not recorded); this gives the app
-- the same estimate. Only a count per venue, never who: readable signed out,
-- like the venue list.
-- =============================================================================

create function public.venue_recent_checkins(p_facility_ids text[])
returns table (facility_id text, recent integer)
language sql
stable
security definer
set search_path = ''
as $$
  select s.facility_id, count(distinct s.user_id)::integer
    from public.access_scans s
   where s.facility_id = any (p_facility_ids[1:300])
     and s.facility_id not like 'demo\_%'
     and s.status = 'GRANTED'
     and s.created_at > now() - interval '2 hours'
   group by s.facility_id;
$$;

revoke all on function public.venue_recent_checkins(text[]) from public;
grant execute on function public.venue_recent_checkins(text[]) to anon, authenticated;
