\set ON_ERROR_STOP on
begin;

select tests.create_user('95000000-0000-0000-0000-0000000000a1', 'Ana Sender');
select tests.create_user('95000000-0000-0000-0000-0000000000a2', 'Ben Reader');
select tests.create_user('95000000-0000-0000-0000-0000000000a3', 'Gym Owner Gia');

-- ------------------------------------------------------------ registering
select tests.act_as('95000000-0000-0000-0000-0000000000a2');
select public.register_push_token('ExponentPushToken[ben-phone]', 'ios');
select public.register_push_token('ExponentPushToken[ben-phone]', 'ios');
select tests.ok((select count(*) = 1 from public.push_tokens), 'registering the same phone twice keeps one entry');
select tests.throws(
  $$select public.register_push_token('not-a-token', 'ios')$$,
  'push_tokens_token_check', 'only push-service tokens are accepted');
select tests.throws(
  $$insert into public.push_tokens (token, user_id, platform)
    values ('ExponentPushToken[forged]', '95000000-0000-0000-0000-0000000000a1', 'ios')$$,
  'permission denied', 'nobody writes the token table directly');
select tests.reset_actor();

select tests.act_as('95000000-0000-0000-0000-0000000000a1');
select public.register_push_token('ExponentPushToken[ana-phone]', 'android');
select tests.ok(
  (select array_agg(token) = array['ExponentPushToken[ana-phone]'] from public.push_tokens),
  'people see only their own registered phones');

-- ------------------------------------------------------------ direct message
select public.open_direct_conversation('95000000-0000-0000-0000-0000000000a2') as conv \gset
insert into public.messages (conversation_id, body) values (:'conv', 'See you at the 6 AM run?')
returning id as msg \gset
select tests.reset_actor();

select tests.ok(
  (select private.message_push_payload(:'msg') = jsonb_build_array(jsonb_build_object(
     'to', 'ExponentPushToken[ben-phone]', 'title', 'Ana Sender', 'body', 'See you at the 6 AM run?',
     'sound', 'default', 'data', jsonb_build_object('type', 'message', 'conversationId', :'conv'::uuid)))),
  'a direct message notifies the other person''s phone, never the sender''s');

-- A phone that signs in to another account stops notifying the first one.
select tests.act_as('95000000-0000-0000-0000-0000000000a1');
select public.register_push_token('ExponentPushToken[ben-phone]', 'ios');
select tests.reset_actor();
select tests.ok(
  (select jsonb_array_length(private.message_push_payload(:'msg')) = 0),
  'a phone now signed in to the sender''s account is not notified of the sender''s own message');

select tests.act_as('95000000-0000-0000-0000-0000000000a1');
select public.unregister_push_token('ExponentPushToken[ben-phone]');
select public.unregister_push_token('ExponentPushToken[ana-phone]');
select tests.reset_actor();
select tests.ok((select count(*) = 0 from public.push_tokens), 'signing out removes the phone');

-- ------------------------------------------------------------ business message
insert into public.facilities (id, owner_id, name, registry_type)
values ('fac_push', '95000000-0000-0000-0000-0000000000a3', 'Push Gym', 'COMMERCIAL');
insert into public.facility_memberships (facility_id, user_id, source)
values ('fac_push', '95000000-0000-0000-0000-0000000000a2', 'PURCHASE');
select tests.act_as('95000000-0000-0000-0000-0000000000a2');
select public.register_push_token('ExponentPushToken[ben-phone]', 'ios');
select tests.reset_actor();

select tests.act_as('95000000-0000-0000-0000-0000000000a3');
select public.ensure_facility_conversation('fac_push', '95000000-0000-0000-0000-0000000000a2') as fconv \gset
insert into public.messages (conversation_id, sender_kind, body)
values (:'fconv', 'FACILITY', repeat('Your pass ends soon. ', 10))
returning id as fmsg \gset
select tests.reset_actor();

select tests.ok(
  (select p->0->>'to' = 'ExponentPushToken[ben-phone]' and p->0->>'title' = 'Push Gym'
          and char_length(p->0->>'body') = 140
     from private.message_push_payload(:'fmsg') p),
  'a business''s message is titled with the business''s name and shortened to 140 characters');

select tests.ok(
  not has_function_privilege('authenticated', 'private.message_push_payload(uuid)', 'execute'),
  'the app cannot read other people''s push tokens through the payload function');

rollback;
