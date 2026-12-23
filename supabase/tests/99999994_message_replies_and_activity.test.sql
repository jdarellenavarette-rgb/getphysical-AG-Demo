\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000e1', 'Ana Active');
select tests.create_user('99000000-0000-0000-0000-0000000000e2', 'Ben Buddy');
select tests.create_user('99000000-0000-0000-0000-0000000000e3', 'Cas Stranger');

-- Ana and Ben chat; Ben replies to Ana's message.
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select public.open_direct_conversation('99000000-0000-0000-0000-0000000000e2') as conv \gset
insert into public.messages (conversation_id, sender_kind, body) values (:'conv', 'USER', 'Run at 6?')
returning id as first \gset
select tests.act_as('99000000-0000-0000-0000-0000000000e2');
insert into public.messages (conversation_id, sender_kind, body, reply_to_id) values (:'conv', 'USER', 'Yes!', :'first');
select tests.ok((select count(*) = 1 from public.messages where reply_to_id = :'first'), 'a message can reply to another');

-- A reply must quote a message from the same chat.
select tests.act_as('99000000-0000-0000-0000-0000000000e3');
select public.open_direct_conversation('99000000-0000-0000-0000-0000000000e2') as other \gset
select tests.throws(
  format($$insert into public.messages (conversation_id, sender_kind, body, reply_to_id) values (%L, 'USER', 'hi', %L)$$,
         :'other', :'first'),
  'BAD_REPLY', 'a reply cannot quote a message from another chat');

-- Activity: Ana is in the app. Ben (who chats with her) sees it; Cas (who doesn't) does not.
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select public.touch_activity();
select tests.act_as('99000000-0000-0000-0000-0000000000e2');
select tests.ok((select count(*) = 1 from public.activity_of(array['99000000-0000-0000-0000-0000000000e1'::uuid])),
  'someone you chat with shows when they were last active');
select tests.throws($$select * from public.member_activity$$, 'permission denied', 'the activity table itself is closed');
select tests.act_as('99000000-0000-0000-0000-0000000000e3');
select tests.ok((select count(*) = 0 from public.activity_of(array['99000000-0000-0000-0000-0000000000e1'::uuid])),
  'a stranger does not see it');

-- Ana turns her status off: Ben no longer sees it.
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select public.set_activity_status(false);
select tests.ok(not public.my_activity_status(), 'the setting is saved');
select tests.act_as('99000000-0000-0000-0000-0000000000e2');
select tests.ok((select count(*) = 0 from public.activity_of(array['99000000-0000-0000-0000-0000000000e1'::uuid])),
  'turning it off hides your status');

-- And with hers off, Ana sees nobody's (Ben is active and shows his).
select public.touch_activity();
select tests.act_as('99000000-0000-0000-0000-0000000000e1');
select tests.ok((select count(*) = 0 from public.activity_of(array['99000000-0000-0000-0000-0000000000e2'::uuid])),
  'with yours off you see no one else''s');
select public.set_activity_status(true);
select tests.ok((select count(*) = 1 from public.activity_of(array['99000000-0000-0000-0000-0000000000e2'::uuid])),
  'turned back on, you see it again');

-- A block hides it either way.
select public.block_user('99000000-0000-0000-0000-0000000000e2');
select tests.ok((select count(*) = 0 from public.activity_of(array['99000000-0000-0000-0000-0000000000e2'::uuid])),
  'a block hides activity status');

-- Typing topics name a chat; anything else names none.
select tests.ok(public.typing_conversation('typing:' || :'conv') = :'conv'::uuid, 'a typing topic names its chat');
select tests.ok(public.typing_conversation('typing:nope') is null and public.typing_conversation('inbox:x') is null,
  'other topics name no chat');

-- A deleted account leaves no activity behind.
select tests.reset_actor();
update public.profiles set soft_deleted_at = now() where id = '99000000-0000-0000-0000-0000000000e1';
select tests.ok((select count(*) = 0 from public.member_activity where user_id = '99000000-0000-0000-0000-0000000000e1'),
  'a deleted account''s activity is removed');

rollback;
