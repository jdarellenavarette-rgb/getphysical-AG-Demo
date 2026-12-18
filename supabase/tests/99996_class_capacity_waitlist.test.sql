\set ON_ERROR_STOP on
begin;

select tests.create_user('90000000-0000-0000-0000-0000000000a1', 'Studio Sol');

select tests.act_as('90000000-0000-0000-0000-0000000000a1');
insert into public.facilities (id, owner_id, name, registry_type, category, business_kind, lat, lng)
values ('fac_studio', auth.uid(), 'Sol Studio', 'COMMERCIAL', 'Yoga', 'STUDIO', 14.55, 121.02);
insert into public.class_sessions (facility_id, title, starts_at, ends_at, capacity)
values ('fac_studio', 'Flow', now() + interval '1 day',
        now() + interval '1 day 1 hour', 1);
select public.staff_book_class((select id from public.class_sessions where facility_id = 'fac_studio'), 'First Fe');
select public.staff_book_class((select id from public.class_sessions where facility_id = 'fac_studio'), 'Second Sam');
select public.staff_book_class((select id from public.class_sessions where facility_id = 'fac_studio'), 'Third Tia');
select tests.ok(
  (select count(*) filter (where status = 'WAITLIST') = 2 from public.class_bookings),
  'a full class puts the next people on the waitlist');

-- Who was waiting, in the order they joined (ties in time are broken by id, as the trigger does).
create temp table waiting on commit drop as
  select id, row_number() over (order by created_at, id) as place
    from public.class_bookings where status = 'WAITLIST';

update public.class_sessions set capacity = 2 where id = (select id from public.class_sessions where facility_id = 'fac_studio');
select tests.ok(
  (select count(*) filter (where status = 'BOOKED') = 2 and count(*) filter (where status = 'WAITLIST') = 1
     from public.class_bookings),
  'one more place lets the first person waiting in');
select tests.ok(
  (select b.status = 'BOOKED' from public.class_bookings b join waiting w on w.id = b.id where w.place = 1)
  and (select b.status = 'WAITLIST' from public.class_bookings b join waiting w on w.id = b.id where w.place = 2),
  'in the order they joined the waitlist');

update public.class_sessions set capacity = 10 where id = (select id from public.class_sessions where facility_id = 'fac_studio');
select tests.ok((select bool_and(status = 'BOOKED') from public.class_bookings),
  'a bigger class lets everyone waiting in');

rollback;
