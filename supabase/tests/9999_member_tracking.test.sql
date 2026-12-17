\set ON_ERROR_STOP on
begin;

select tests.create_user('8a000000-0000-0000-0000-0000000000a1', 'Runner Rae');
select tests.create_user('8a000000-0000-0000-0000-0000000000a2', 'Nosy Ned');

select tests.act_as('8a000000-0000-0000-0000-0000000000a1');
insert into public.workouts_move (id, type, sport, title, duration_seconds, calories, details, route_geojson)
values ('8a000000-0000-0000-0000-00000000b001', 'RUN', 'run', 'Morning run', 1800, 320, '{"avgSpeedKmH": 10}',
        '{"type":"LineString","coordinates":[[121.05,14.55],[121.06,14.55]]}');
select tests.ok(
  (select distance_km between 1.0 and 1.2 and sport = 'run' and calories = 320
     from public.workouts_move where id = '8a000000-0000-0000-0000-00000000b001'),
  'a run is saved with its details, and the distance is worked out from the route');

insert into public.food_logs (name, calories, protein, carbs, fat, items, notes)
values ('Lunch', 650, 40, 70, 20, '[{"name":"Rice","cal":200}]', 'Rough estimate');
insert into public.training_programs (title, days) values ('Push Pull Legs', '[{"dayName":"Push"}]');
insert into public.hydration_logs (liters, logged_date) values (0.5, '2026-12-17');
select tests.ok(
  (select count(*) = 1 from public.food_logs) and (select count(*) = 1 from public.training_programs)
  and (select count(*) = 1 from public.hydration_logs),
  'meals with their items, programs and water are saved to the account');

select tests.act_as('8a000000-0000-0000-0000-0000000000a2');
select tests.ok(
  (select count(*) from public.workouts_move) + (select count(*) from public.food_logs)
  + (select count(*) from public.training_programs) + (select count(*) from public.hydration_logs) = 0,
  'nobody else sees them');
select tests.throws(
  $$insert into public.training_programs (user_id, title) values ('8a000000-0000-0000-0000-0000000000a1', 'Planted')$$,
  'row-level security', 'nobody saves into someone else''s account');

rollback;
