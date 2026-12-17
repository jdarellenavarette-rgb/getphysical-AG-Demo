\set ON_ERROR_STOP on
begin;

select tests.create_user('5d000000-0000-0000-0000-0000000000a1', 'Member Mira');
select tests.create_user('5d000000-0000-0000-0000-0000000000a2', 'Member Nico');
select tests.create_user('5d000000-0000-0000-0000-0000000000a3', 'Owner Oren');

-- ------------------------------------------------- accepting
select tests.act_as_anon();
select tests.throws($$select public.accept_legal_documents('v1')$$, '%', 'accepting needs an account');

select tests.act_as('5d000000-0000-0000-0000-0000000000a1');
select tests.ok((select count(*) = 0 from public.my_legal_acceptances()), 'a new account has accepted nothing');
select public.accept_legal_documents('v1');
select tests.ok(
  (select array_agg(document || '@' || version order by document) = array['privacy@v1', 'terms@v1']
     from public.my_legal_acceptances()),
  'accepting records both the terms and the privacy notice at that version');
select public.accept_legal_documents('v1');
select tests.ok((select count(*) = 2 from public.legal_acceptances), 'accepting the same version again adds nothing');

select public.accept_legal_documents('v2');
select tests.ok(
  (select bool_and(version = 'v2') from public.my_legal_acceptances()),
  'a newer acceptance is the one that counts');
select tests.ok((select count(*) = 4 from public.legal_acceptances), 'the earlier acceptance stays on record');

-- ------------------------------------------------- the record is protected
select tests.throws($$insert into public.legal_acceptances (user_id, document, version, source)
                      values (auth.uid(), 'terms', 'v9', 'APP')$$,
  '%permission denied%', 'nobody writes the record directly');
select tests.throws($$delete from public.legal_acceptances$$, '%permission denied%', 'nobody deletes from the record');
select tests.reset_actor();
select tests.throws($$update public.legal_acceptances set version = 'v0'$$,
  '%LEGAL_RECORD_IS_APPEND_ONLY%', 'not even the database owner can rewrite an acceptance');

select tests.act_as('5d000000-0000-0000-0000-0000000000a2');
select tests.ok((select count(*) = 0 from public.legal_acceptances), 'a person sees only their own record');

-- ------------------------------------------------- business terms
select tests.act_as('5d000000-0000-0000-0000-0000000000a3');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng, terms_version)
values ('fac_terms', auth.uid(), 'Terms Gym', 'COMMERCIAL', 'Gym', 'GYM', 14.55, 121.02, 'v2');
select tests.ok(
  (select document = 'business-terms' and version = 'v2' and source = 'SUITE' and facility_id = 'fac_terms'
     from public.legal_acceptances),
  'opening a business records the owner''s acceptance of the Business Terms');

rollback;
