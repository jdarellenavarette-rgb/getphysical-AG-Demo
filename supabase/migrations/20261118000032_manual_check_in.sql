-- =============================================================================
-- GetPhysical — check a member in by hand
--
-- A member whose phone is dead or offline could not get in: check-in needed
-- the code on their phone. Now the desk can check them in by name, as long as
-- they hold a valid pass here. The entry is recorded like a scan (append-only),
-- marked MANUAL, with who let them in, so the owner can see how often it is
-- used.
-- =============================================================================

create function public.manual_check_in(p_facility_id text, p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_pass public.passes;
  v_name text;
  v_avatar text;
  v_scan_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  perform private.enforce_rate_limit('manual_check_in', 600, interval '1 hour');

  select * into v_pass
    from public.passes
   where owner_id = p_user_id and facility_id = p_facility_id
     and status = 'ACTIVE' and valid_until > now()
   order by valid_until desc
   limit 1;
  if not found then
    raise exception 'NO_VALID_PASS' using errcode = 'P0001',
      hint = 'Sell or grant a pass first.';
  end if;

  select coalesce(nullif(p.name, ''), p.username::text, 'Member'), coalesce(p.avatar_url, p.avatar)
    into v_name, v_avatar
    from public.profiles p
   where p.id = p_user_id and p.soft_deleted_at is null;
  if not found then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- Pressed twice: the first check-in stands.
  select id into v_scan_id
    from public.access_scans
   where pass_id = v_pass.id and status = 'GRANTED' and created_at > now() - interval '2 minutes'
   order by created_at desc
   limit 1;
  if found then
    return jsonb_build_object('scan_id', v_scan_id, 'member_name', v_name, 'already', true,
                              'valid_until', v_pass.valid_until);
  end if;

  insert into public.access_scans (facility_id, user_id, pass_id, scanned_by, member_name, avatar, status, reason)
  values (p_facility_id, p_user_id, v_pass.id, v_uid, v_name, v_avatar, 'GRANTED', 'MANUAL')
  returning id into v_scan_id;

  return jsonb_build_object('scan_id', v_scan_id, 'member_name', v_name, 'already', false,
                            'valid_until', v_pass.valid_until);
end;
$$;

revoke all on function public.manual_check_in(text, uuid) from public, anon;
grant execute on function public.manual_check_in(text, uuid) to authenticated;
