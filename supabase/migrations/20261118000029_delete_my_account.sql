-- =============================================================================
-- GetPhysical — a member can delete their own account
--
-- App stores require it, and nothing offered it. Deleting closes the account
-- for good: sign-in stops everywhere, the email and phone are freed to sign up
-- again, and the person's name, photo, training, meals, posts, stories and
-- follows are removed. What a business must keep stays, without the person's
-- details: payments and check-ins (append-only), messages already sent to
-- others (shown as "Deleted account"), and the business's own member history.
--
-- Someone who owns a business hands it over first (Settings → transfer
-- ownership in the Business Suite); otherwise the business would be left
-- without an owner.
-- =============================================================================

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  perform private.enforce_rate_limit('delete_account', 5, interval '1 hour');

  if exists (
    select 1 from public.facilities f
     where f.owner_id = v_uid and f.id not like 'demo\_%'
  ) then
    raise exception 'OWNS_BUSINESS' using errcode = 'P0001',
      hint = 'Transfer your business to someone else first.';
  end if;

  -- Teams, coaching and follows.
  delete from public.facility_staff where user_id = v_uid;
  delete from public.facility_staff_invites where invited_user = v_uid;
  update public.coach_clients set status = 'CANCELLED'
   where (coach_id = v_uid or client_id = v_uid) and status <> 'CANCELLED';
  update public.facility_memberships set status = 'CANCELLED'
   where user_id = v_uid and status <> 'CANCELLED';
  delete from public.follows where follower_id = v_uid or followee_id = v_uid;
  delete from public.business_follows where user_id = v_uid;

  -- What the person posted and tracked.
  delete from public.sodia_post_likes where user_id = v_uid;
  delete from public.sodia_post_comments where user_id = v_uid;
  delete from public.sodia_posts where user_id = v_uid;
  delete from public.sodia_stories where user_id = v_uid;
  delete from public.workouts_lift where user_id = v_uid;
  delete from public.workouts_move where user_id = v_uid;
  delete from public.food_logs where user_id = v_uid;
  delete from public.hydration_logs where user_id = v_uid;
  delete from public.training_programs where user_id = v_uid;

  -- The profile stays as an empty, hidden row so payments and messages keep their reference.
  update public.profiles
     set soft_deleted_at = now(),
         name = 'Deleted account',
         username = null,
         first_name = null,
         last_name = null,
         avatar = null,
         avatar_url = null,
         cover_url = null,
         bio = null,
         home_location = null,
         metrics = null,
         weights = null,
         is_private = true
   where id = v_uid;

  -- Sign-in: closed everywhere, and the email and phone freed.
  update auth.users
     set email = v_uid::text || '@deleted.invalid',
         phone = null,
         raw_user_meta_data = '{}'::jsonb,
         banned_until = 'infinity'
   where id = v_uid;
  delete from auth.identities where user_id = v_uid;
  delete from auth.sessions where user_id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
