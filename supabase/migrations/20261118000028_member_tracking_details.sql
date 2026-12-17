-- =============================================================================
-- GetPhysical — the member app saves training and meals to the account
--
-- The app kept lifts, runs, meals, water and programs only in memory, so they
-- were gone when it closed, and coaches never saw a client's training. The
-- tables existed; this adds the few fields the app shows, and a table for the
-- programs a member builds. Everything here is the member's own: each table is
-- readable and writable only by its owner (coaches read lifts and runs of their
-- active clients, as before).
-- =============================================================================

alter table public.workouts_move
  add column sport text check (sport is null or char_length(sport) <= 30),
  add column title text check (title is null or char_length(title) <= 120),
  add column calories numeric check (calories is null or (calories >= 0 and calories <= 20000)),
  -- Sensor readings the app had (average speed, heart rate, elevation), when it had them.
  add column details jsonb check (details is null or (jsonb_typeof(details) = 'object' and pg_column_size(details) <= 2048));

alter table public.food_logs
  -- What was in the meal, as the app showed it.
  add column items jsonb check (items is null or (jsonb_typeof(items) = 'array' and pg_column_size(items) <= 16384)),
  add column notes text check (notes is null or char_length(notes) <= 500);

create table public.training_programs (
  id          uuid primary key default extensions.gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (description is null or char_length(description) <= 1000),
  days        jsonb not null default '[]'::jsonb
              check (jsonb_typeof(days) = 'array' and pg_column_size(days) <= 65536),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index training_programs_user_idx on public.training_programs (user_id, updated_at desc);

create trigger training_programs_set_updated_at
  before update on public.training_programs
  for each row execute function public.set_updated_at();

alter table public.training_programs enable row level security;
revoke all on public.training_programs from public, anon, authenticated;
grant select, insert, update, delete on public.training_programs to authenticated;
create policy training_programs_owner_all on public.training_programs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
