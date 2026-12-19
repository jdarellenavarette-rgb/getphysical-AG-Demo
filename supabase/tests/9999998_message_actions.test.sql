\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000b1', 'Ana Sender');
select tests.create_user('99000000-0000-0000-0000-0000000000b2', 'Ben Friend');
select tests.create_user('99000000-0000-0000-0000-0000000000b3', 'Outsider Oz');
select tests.create_user('99000000-0000-0000-0000-0000000000b4', 'Gym Owner Gus');
insert into public.facilities (id, owner_id, name, registry_type)
values ('fac_act', '99000000-0000-0000-0000-0000000000b4', 'Act Gym', 'COMMERCIAL');
insert into public.facility_memberships (facility_id, user_id, source)
values ('fac_act', '99000000-0000-0000-0000-0000000000b1', 'PURCHASE');

select tests.act_as('99000000-0000-0000-0000-0000000000b1');
select public.open_direct_conversation('99000000-0000-0000-0000-0000000000b2') as conv \gset
insert into public.messages (conversation_id, body) values (:'conv', 'see you at 6') returning id as text_msg \gset
insert into public.messages (conversation_id, body, attachment_kind, attachment_path, attachment_name)
values (:'conv', 'look', 'PHOTO', :'conv' || '/99000000-0000-0000-0000-0000000000b1/p.jpg', 'p.jpg')
returning id as photo_msg \gset

-- Edit
select public.edit_message(:'text_msg', 'see you at 7');
select tests.ok((select body = 'see you at 7' and edited_at is not null from public.messages where id = :'text_msg'),
  'the sender can edit a message, and it shows as edited');
select tests.ok(public.edit_message(:'photo_msg', '') is not null, 'a caption can be taken off a photo');
select tests.throws(format($$select public.edit_message(%L, '  ')$$, :'text_msg'), 'INVALID_BODY',
  'a text message cannot be edited to nothing');
select tests.throws(format($$update public.messages set body = 'sneaky' where id = %L$$, :'text_msg'), 'permission denied',
  'nobody can change a message directly');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000b2');
select tests.throws(format($$select public.edit_message(%L, 'hacked')$$, :'text_msg'), 'FORBIDDEN',
  'nobody can edit someone else''s message');
select tests.throws(format($$select public.unsend_message(%L)$$, :'text_msg'), 'FORBIDDEN',
  'nor unsend it');

-- React
select public.react_to_message(:'text_msg', '🔥');
select public.react_to_message(:'text_msg', '❤️');
select tests.ok((select count(*) = 1 and min(emoji) = '❤️' from public.message_reactions where message_id = :'text_msg'),
  'one reaction per person, which they can change');
select tests.throws(format($$select public.react_to_message(%L, '🍕')$$, :'text_msg'), 'INVALID_REACTION',
  'only the offered emoji');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000b1');
select tests.ok((select count(*) = 1 from public.message_reactions where message_id = :'text_msg'),
  'both people see reactions');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000b3');
select tests.ok((select count(*) = 0 from public.message_reactions where message_id = :'text_msg'),
  'someone outside the chat does not');
select tests.throws(format($$select public.react_to_message(%L, '👍')$$, :'text_msg'), 'NOT_FOUND',
  'and cannot react');
select tests.throws(format($$select public.delete_message_for_me(%L)$$, :'text_msg'), 'NOT_FOUND',
  'or hide it');
select tests.reset_actor();

-- Edit window
alter table public.messages disable trigger messages_append_only;
update public.messages set created_at = now() - interval '49 hours' where id = :'text_msg';
alter table public.messages enable trigger messages_append_only;
select tests.act_as('99000000-0000-0000-0000-0000000000b1');
select tests.throws(format($$select public.edit_message(%L, 'late')$$, :'text_msg'), 'EDIT_WINDOW_OVER',
  'messages can be edited for 48 hours');

-- Unsend
select public.unsend_message(:'photo_msg');
select tests.ok(
  (select body = '' and attachment_path is null and attachment_name is null and unsent_at is not null
     from public.messages where id = :'photo_msg'),
  'unsending wipes the text and attachment for everyone');
select tests.ok(
  (select array_agg(path) = array[:'conv' || '/99000000-0000-0000-0000-0000000000b1/p.jpg'] from public.my_message_files_to_remove()),
  'and the sender''s app is told to delete the file');
select tests.throws(format($$select public.edit_message(%L, 'back')$$, :'photo_msg'), 'ALREADY_UNSENT',
  'an unsent message cannot be edited');
select public.unsend_message(:'text_msg');
select tests.reset_actor();
select tests.ok((select count(*) = 0 from public.message_reactions where message_id = :'text_msg' and emoji is not null),
  'unsending takes its reactions away');
select tests.act_as('99000000-0000-0000-0000-0000000000b2');
select tests.ok((select count(*) = 2 from public.messages where conversation_id = :'conv' and unsent_at is not null),
  'the other person sees that the messages were unsent');
select tests.throws(format($$select public.react_to_message(%L, '👍')$$, :'text_msg'), 'ALREADY_UNSENT',
  'and cannot react to them');

-- Delete for me
insert into public.messages (conversation_id, body) values (:'conv', 'embarrassing') returning id as mine_msg \gset
select public.delete_message_for_me(:'mine_msg');
select tests.ok((select count(*) = 0 from public.messages where id = :'mine_msg'), 'deleting for me hides it from me');
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000b1');
select tests.ok((select count(*) = 1 from public.messages where id = :'mine_msg'), 'and keeps it for the other person');
select tests.ok((select count(*) = 0 from public.message_hidden), 'nobody sees what others have hidden');
select tests.reset_actor();

select tests.throws(format($$delete from public.messages where id = %L$$, :'mine_msg'), 'RECORD_IS_APPEND_ONLY',
  'messages still cannot be deleted outright');
select tests.throws(format($$update public.messages set body = 'x' where id = %L$$, :'mine_msg'), 'RECORD_IS_APPEND_ONLY',
  'or changed outside these actions');

-- Business chats keep their records.
select tests.act_as('99000000-0000-0000-0000-0000000000b4');
select public.ensure_facility_conversation('fac_act', '99000000-0000-0000-0000-0000000000b1') as fconv \gset
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000b1');
insert into public.messages (conversation_id, body) values (:'fconv', 'hi gym') returning id as fmsg \gset
select tests.throws(format($$select public.unsend_message(%L)$$, :'fmsg'), 'NOT_AVAILABLE',
  'messages to a business cannot be unsent');
select tests.throws(format($$select public.edit_message(%L, 'hello gym')$$, :'fmsg'), 'NOT_AVAILABLE',
  'or edited');
select tests.throws(format($$select public.react_to_message(%L, '👍')$$, :'fmsg'), 'NOT_AVAILABLE',
  'or reacted to');
select public.delete_message_for_me(:'fmsg');
select tests.ok((select count(*) = 0 from public.messages where id = :'fmsg'), 'but can be deleted for yourself');
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000b4');
select tests.ok((select count(*) = 1 from public.messages where id = :'fmsg'), 'and the business still has it');
select tests.reset_actor();
rollback;
