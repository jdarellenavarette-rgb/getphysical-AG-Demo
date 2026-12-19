\set ON_ERROR_STOP on
begin;

select tests.create_user('99000000-0000-0000-0000-0000000000a1', 'Ana Sender');
select tests.create_user('99000000-0000-0000-0000-0000000000a2', 'Ben Friend');
select tests.create_user('99000000-0000-0000-0000-0000000000a3', 'Outsider Oz');
select tests.create_user('99000000-0000-0000-0000-0000000000a4', 'Gym Owner Gus');
insert into public.facilities (id, owner_id, name, registry_type)
values ('fac_msg', '99000000-0000-0000-0000-0000000000a4', 'Msg Gym', 'COMMERCIAL');
insert into public.facility_memberships (facility_id, user_id, source)
values ('fac_msg', '99000000-0000-0000-0000-0000000000a1', 'PURCHASE');

select tests.act_as('99000000-0000-0000-0000-0000000000a1');
select public.open_direct_conversation('99000000-0000-0000-0000-0000000000a2') as conv \gset

insert into public.messages (conversation_id, body, attachment_kind, attachment_path, attachment_name, attachment_size, attachment_mime)
values (:'conv', '', 'PHOTO', :'conv' || '/99000000-0000-0000-0000-0000000000a1/beach.jpg', 'beach.jpg', 2048, 'image/jpeg')
returning id as photo_msg \gset
select tests.ok(true, 'a photo can be sent with no caption');
select tests.throws(
  format($$insert into public.messages (conversation_id, body, attachment_kind, attachment_path, attachment_name)
           values (%L, 'look', 'FILE', %L, 'x.pdf')$$, :'conv', :'conv' || '/99000000-0000-0000-0000-0000000000a2/x.pdf'),
  'ATTACHMENT_NOT_YOURS', 'nobody can send a file from someone else''s uploads');
select tests.throws(
  format($$insert into public.messages (conversation_id, body) values (%L, '   ')$$, :'conv'),
  'messages_body_check', 'a message needs text or an attachment');
select tests.ok(public.can_read_message_file(:'conv' || '/99000000-0000-0000-0000-0000000000a1/beach.jpg'),
  'the sender can open their file');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000a2');
select tests.ok(public.can_read_message_file(:'conv' || '/99000000-0000-0000-0000-0000000000a1/beach.jpg'),
  'the other person in the chat can open it');
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000a3');
select tests.ok(not public.can_read_message_file(:'conv' || '/99000000-0000-0000-0000-0000000000a1/beach.jpg'),
  'someone outside the chat cannot');
select tests.throws(format($$select public.set_disappearing_messages(%L, 86400)$$, :'conv'), 'FORBIDDEN',
  'nor change the chat''s timer');
select tests.reset_actor();

-- Disappearing messages
select tests.act_as('99000000-0000-0000-0000-0000000000a2');
select public.set_disappearing_messages(:'conv', 86400);
insert into public.messages (conversation_id, body) values (:'conv', 'gone tomorrow') returning id as temp_msg \gset
select tests.ok(
  (select expires_at between now() + interval '23 hours' and now() + interval '25 hours' from public.messages where id = :'temp_msg'),
  'with the timer on, a new message disappears after 24 hours');
select tests.ok((select count(*) = 1 from public.messages where conversation_id = :'conv' and body like 'Turned on disappearing%'),
  'both people see that disappearing messages were turned on');
select tests.throws(format($$select public.set_disappearing_messages(%L, 60)$$, :'conv'), 'INVALID_TIMER',
  'only 24 hours or 7 days');
select tests.reset_actor();

-- Time passes for an attachment message.
insert into public.messages (conversation_id, sender_id, body, attachment_kind, attachment_path, attachment_name)
values (:'conv', '99000000-0000-0000-0000-0000000000a2', '', 'VIDEO', :'conv' || '/99000000-0000-0000-0000-0000000000a2/clip.mp4', 'clip.mp4')
returning id as vid_msg \gset
alter table public.messages disable trigger messages_append_only;
update public.messages set expires_at = now() - interval '1 minute' where id = :'vid_msg';
alter table public.messages enable trigger messages_append_only;

select tests.act_as('99000000-0000-0000-0000-0000000000a1');
select tests.ok((select count(*) = 0 from public.messages where id = :'vid_msg'), 'an expired message is hidden at once');
select tests.reset_actor();
select tests.ok(private.purge_expired_messages() = 1, 'the clean-up removes expired messages');
select tests.throws(format($$delete from public.messages where id = %L$$, :'photo_msg'), 'RECORD_IS_APPEND_ONLY',
  'other messages still cannot be deleted');
select tests.act_as('99000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select array_agg(path) = array[:'conv' || '/99000000-0000-0000-0000-0000000000a2/clip.mp4'] from public.my_message_files_to_remove()),
  'the sender''s app is told which files to delete');
select tests.ok(public.forget_message_files(array[:'conv' || '/99000000-0000-0000-0000-0000000000a2/clip.mp4']) = 1,
  'and clears the list once they are gone');
select tests.reset_actor();

-- Business chats stay text only and keep their messages.
select tests.act_as('99000000-0000-0000-0000-0000000000a4');
select public.ensure_facility_conversation('fac_msg', '99000000-0000-0000-0000-0000000000a1') as fconv \gset
select tests.reset_actor();
select tests.act_as('99000000-0000-0000-0000-0000000000a1');
select tests.throws(
  format($$insert into public.messages (conversation_id, body, attachment_kind, attachment_path, attachment_name)
           values (%L, '', 'PHOTO', %L, 'p.jpg')$$, :'fconv', :'fconv' || '/99000000-0000-0000-0000-0000000000a1/p.jpg'),
  'ATTACHMENTS_NOT_ALLOWED', 'chats with a business are text only');
select tests.throws(format($$select public.set_disappearing_messages(%L, 86400)$$, :'fconv'), 'NOT_AVAILABLE',
  'and cannot disappear');
select tests.reset_actor();

select tests.act_as('99000000-0000-0000-0000-0000000000a2');
select public.register_push_token('ExponentPushToken[ben-phone]', 'ios');
select tests.reset_actor();
select tests.ok(
  (select p->0->>'body' = 'Sent a photo' from (select private.message_push_payload(:'photo_msg') p) x),
  'a photo with no caption is announced as "Sent a photo"');
rollback;
