-- =============================================================================
-- GetPhysical — a record of who accepted which version of the terms
--
-- Every time a person accepts the Terms of Service and the Privacy Notice (in
-- the app, at sign-up or when the documents change), or the Business Terms (in
-- the Business Suite, when they open a business), a row is added here with the
-- version and the server's time. Rows are never changed: a later acceptance is a
-- new row, so the history stays complete.
--
-- Which version is current is decided by the apps (LEGAL_VERSION in sodia-core),
-- the same constant that labels the published documents.
-- =============================================================================

create table public.legal_acceptances (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  document    text not null check (document in ('terms', 'privacy', 'business-terms')),
  version     text not null check (char_length(btrim(version)) between 1 and 40),
  source      text not null check (source in ('APP', 'SUITE')),
  -- The business, for the Business Terms.
  facility_id text references public.facilities (id) on delete set null,
  accepted_at timestamptz not null default now()
);

create index legal_acceptances_latest on public.legal_acceptances (user_id, document, accepted_at desc);

alter table public.legal_acceptances enable row level security;
revoke all on public.legal_acceptances from public, anon, authenticated;
-- People read their own record; rows are written only by the functions below.
grant select on public.legal_acceptances to authenticated;
create policy legal_acceptances_read_own on public.legal_acceptances
  for select to authenticated using (user_id = auth.uid());

create function private.block_legal_acceptance_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'LEGAL_RECORD_IS_APPEND_ONLY' using errcode = 'P0001';
end;
$$;

create trigger legal_acceptances_no_update
  before update on public.legal_acceptances
  for each row execute function private.block_legal_acceptance_change();
create trigger legal_acceptances_no_truncate
  before truncate on public.legal_acceptances
  for each statement execute function private.block_legal_acceptance_change();

-- The signed-in person accepts the Terms of Service and the Privacy Notice at this version.
-- Accepting a version already accepted adds nothing.
create function public.accept_legal_documents(p_version text, p_source text default 'APP')
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_document text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  foreach v_document in array array['terms', 'privacy'] loop
    if not exists (
      select 1 from public.legal_acceptances
       where user_id = v_uid and document = v_document and version = btrim(p_version)
    ) then
      insert into public.legal_acceptances (user_id, document, version, source)
      values (v_uid, v_document, btrim(p_version), p_source);
    end if;
  end loop;
  return now();
end;
$$;

-- The latest version of each document the signed-in person has accepted.
create function public.my_legal_acceptances()
returns table (document text, version text, accepted_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (a.document) a.document, a.version, a.accepted_at
    from public.legal_acceptances a
   where a.user_id = auth.uid()
   order by a.document, a.accepted_at desc, a.id desc;
$$;

-- When a business is opened with the Business Terms accepted, the owner's acceptance is recorded too.
create function private.record_business_terms()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.terms_version is not null and new.owner_id is not null then
    insert into public.legal_acceptances (user_id, document, version, source, facility_id)
    values (new.owner_id, 'business-terms', new.terms_version, 'SUITE', new.id);
  end if;
  return new;
end;
$$;

create trigger facilities_record_business_terms
  after insert on public.facilities
  for each row execute function private.record_business_terms();

revoke execute on function
  private.block_legal_acceptance_change(), private.record_business_terms(),
  public.accept_legal_documents(text, text), public.my_legal_acceptances()
  from public, anon, authenticated;
grant execute on function public.accept_legal_documents(text, text), public.my_legal_acceptances()
  to authenticated;
