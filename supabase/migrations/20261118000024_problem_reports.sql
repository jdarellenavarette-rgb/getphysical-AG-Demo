-- =============================================================================
-- GetPhysical — "Report a problem"
--
-- Members (in the app) and business teams (in the Business Suite) can send the
-- GetPhysical team a problem, an idea or a question. Reports are read by the
-- platform's own admins on a page in the Business Suite, and nobody else.
--
-- Who is a platform admin is kept in a private table, set from the Supabase SQL
-- editor (docs/PROBLEM_REPORTS.md):
--   insert into private.platform_admins (user_id)
--   select id from public.profiles where username = 'your_username';
-- =============================================================================

create table private.platform_admins (
  user_id  uuid primary key references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table private.platform_admins enable row level security;
revoke all on private.platform_admins from public, anon, authenticated;

-- Whether the signed-in person is on the GetPhysical team.
create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.platform_admins where user_id = auth.uid());
$$;

create type public.problem_report_status as enum ('NEW', 'SEEN', 'RESOLVED');

create table public.problem_reports (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  reporter_id uuid references public.profiles (id) on delete set null,
  source      text not null check (source in ('APP', 'SUITE')),
  -- The business the report is about, or sent from (the Business Suite), if any.
  facility_id text references public.facilities (id) on delete set null,
  topic       text not null check (topic in ('BUG', 'PAYMENT', 'ACCOUNT', 'BUSINESS', 'IDEA', 'OTHER')),
  message     text not null check (char_length(btrim(message)) between 5 and 2000),
  -- Whether the team may reply to the reporter's email address.
  may_contact boolean not null default true,
  -- Where it was sent from: platform, app version, page. Small and flat by design.
  context     jsonb not null default '{}'::jsonb
              check (jsonb_typeof(context) = 'object' and pg_column_size(context) <= 1024),
  status      public.problem_report_status not null default 'NEW',
  handled_at  timestamptz,
  handled_by  uuid references public.profiles (id) on delete set null
);

create index problem_reports_newest on public.problem_reports (created_at desc);

alter table public.problem_reports enable row level security;
revoke all on public.problem_reports from public, anon, authenticated;
-- Reports are written and read only through the functions below.

-- Sends a report. Ten an hour per account, so the inbox cannot be flooded.
create function public.submit_problem_report(
  p_source text,
  p_topic text,
  p_message text,
  p_facility_id text default null,
  p_may_contact boolean default true,
  p_context jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_context jsonb := '{}'::jsonb;
  v_key text;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_facility_id is not null and not exists (select 1 from public.facilities where id = p_facility_id) then
    raise exception 'INVALID_BUSINESS' using errcode = '22023';
  end if;
  -- From the Business Suite, a report is sent on behalf of a business the person works at.
  if p_source = 'SUITE' and (p_facility_id is null or not public.is_facility_staff(p_facility_id)) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  -- Only short text values under known keys are kept, so nothing else rides along.
  if jsonb_typeof(coalesce(p_context, '{}'::jsonb)) = 'object' then
    foreach v_key in array array['platform', 'app_version', 'page'] loop
      if jsonb_typeof(p_context -> v_key) = 'string' then
        v_context := v_context || jsonb_build_object(v_key, left(p_context ->> v_key, 80));
      end if;
    end loop;
  end if;

  perform private.enforce_rate_limit('problem_report', 10, interval '1 hour');
  insert into public.problem_reports (reporter_id, source, facility_id, topic, message, may_contact, context)
  values (v_uid, p_source, p_facility_id, p_topic, btrim(p_message), coalesce(p_may_contact, true), v_context)
  returning id into v_id;
  return v_id;
end;
$$;

-- The GetPhysical team's inbox, newest first, with who sent each report and how to reach them.
create function public.problem_report_inbox(
  p_status public.problem_report_status default null,
  p_before bigint default null,
  p_limit integer default 50
)
returns table (
  id bigint,
  created_at timestamptz,
  source text,
  topic text,
  message text,
  status public.problem_report_status,
  context jsonb,
  facility_id text,
  facility_name text,
  reporter_name text,
  reporter_username text,
  reporter_email text,
  handled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select r.id, r.created_at, r.source, r.topic, r.message, r.status, r.context, r.facility_id, f.name,
         coalesce(nullif(p.name, ''), '@' || p.username::text, 'Deleted account'), p.username::text,
         -- The address is shown only when the reporter said a reply is welcome.
         case when r.may_contact then u.email::text end,
         r.handled_at
    from public.problem_reports r
    left join public.profiles p on p.id = r.reporter_id
    left join auth.users u on u.id = r.reporter_id
    left join public.facilities f on f.id = r.facility_id
   where (p_status is null or r.status = p_status)
     and (p_before is null or r.id < p_before)
   order by r.id desc
   limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

-- Marks a report as seen or resolved, or back to new.
create function public.set_problem_report_status(p_id bigint, p_status public.problem_report_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  update public.problem_reports
     set status = p_status,
         handled_at = case when p_status = 'NEW' then null else now() end,
         handled_by = case when p_status = 'NEW' then null else auth.uid() end
   where id = p_id;
  if not found then
    raise exception 'REPORT_NOT_FOUND' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function
  public.is_platform_admin(),
  public.submit_problem_report(text, text, text, text, boolean, jsonb),
  public.problem_report_inbox(public.problem_report_status, bigint, integer),
  public.set_problem_report_status(bigint, public.problem_report_status)
  from public, anon, authenticated;
grant execute on function
  public.is_platform_admin(),
  public.submit_problem_report(text, text, text, text, boolean, jsonb),
  public.problem_report_inbox(public.problem_report_status, bigint, integer),
  public.set_problem_report_status(bigint, public.problem_report_status)
  to authenticated;
