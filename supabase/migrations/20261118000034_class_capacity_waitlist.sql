-- =============================================================================
-- GetPhysical — raising a class's capacity lets people in from the waitlist
--
-- When a place was cancelled, the first person waiting took it; but when the
-- business raised a class's capacity, the people waiting stayed waiting next
-- to empty places. Now the new places go to the waitlist, first come first.
-- =============================================================================

create function private.fill_class_from_waitlist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_taken integer;
begin
  if new.capacity <= old.capacity then
    return new;
  end if;
  select count(*) into v_taken from public.class_bookings where session_id = new.id and status = 'BOOKED';
  if v_taken < new.capacity then
    update public.class_bookings
       set status = 'BOOKED'
     where id in (
       select id from public.class_bookings
        where session_id = new.id and status = 'WAITLIST'
        order by created_at, id
        limit new.capacity - v_taken
     );
  end if;
  return new;
end;
$$;

create trigger class_sessions_fill_waitlist
  after update of capacity on public.class_sessions
  for each row execute function private.fill_class_from_waitlist();
