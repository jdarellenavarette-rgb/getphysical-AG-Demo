-- =============================================================================
-- GetPhysical — members' posts, likes, comments and follows reach the account
--
-- The feed kept posts, likes, comments and follows on the phone only. The
-- tables existed; this adds what the app needs to use them safely:
--   * post-media: a storage bucket for post photos. Anyone may view a photo
--     (it is shown in the feed); each person uploads and deletes only in a
--     folder named after their own account: photos, and videos up to 50 MB.
--   * A post's or story's photo must be one of the author's own uploads, and its venue
--     tag and stamp are small objects, so a post cannot carry outside links.
--   * Limits per account, like messages and follows already have.
-- =============================================================================

do $$
begin
  -- Storage exists on the hosted project; the local test database has none.
  if to_regclass('storage.buckets') is null then
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('post-media', 'post-media', true, 52428800,
          array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime'])
  on conflict (id) do update
    set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  execute $p$
    create policy post_media_upload_own on storage.objects
      for insert to authenticated
      with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text)
  $p$;
  execute $p$
    create policy post_media_delete_own on storage.objects
      for delete to authenticated
      using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text)
  $p$;
end;
$$;

-- A post's photo or video is the author's own upload; tags are small objects.
create function private.guard_post_content()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.media_url is not null
     and position('/storage/v1/object/public/post-media/' || new.user_id::text || '/' in new.media_url) = 0 then
    raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023',
      hint = 'Upload the photo with the app first.';
  end if;
  if new.stamp ? 'videoUrl'
     and position('/storage/v1/object/public/post-media/' || new.user_id::text || '/' in new.stamp ->> 'videoUrl') = 0 then
    raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023',
      hint = 'Upload the video with the app first.';
  end if;
  if (new.facility_tag is not null and (jsonb_typeof(new.facility_tag) <> 'object' or pg_column_size(new.facility_tag) > 1024))
     or (new.stamp is not null and (jsonb_typeof(new.stamp) <> 'object' or pg_column_size(new.stamp) > 2048)) then
    raise exception 'TAG_TOO_LARGE' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger sodia_posts_guard_content
  before insert or update of media_url, facility_tag, stamp on public.sodia_posts
  for each row execute function private.guard_post_content();

-- A story's photo, likewise.
create function private.guard_story_media()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if position('/storage/v1/object/public/post-media/' || new.user_id::text || '/' in new.media_url) = 0 then
    raise exception 'MEDIA_NOT_ALLOWED' using errcode = '22023',
      hint = 'Upload the photo with the app first.';
  end if;
  return new;
end;
$$;

create trigger sodia_stories_guard_media
  before insert on public.sodia_stories
  for each row execute function private.guard_story_media();

-- The same limits for posts, comments, likes and stories as for messages.
create or replace function private.limit_per_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Sample workspaces are created in one go by the suite itself. (Read through jsonb: not every table has an id.)
  if tg_table_name = 'facilities' and (to_jsonb(new) ->> 'id') like 'demo\_%' then
    return new;
  end if;
  case tg_table_name
    when 'messages' then perform private.enforce_rate_limit('message', 2000, interval '1 hour');
    when 'follows' then perform private.enforce_rate_limit('follow', 200, interval '1 hour');
    when 'event_registrations' then perform private.enforce_rate_limit('event_signup', 60, interval '1 hour');
    when 'facilities' then perform private.enforce_rate_limit('open_business', 5, interval '1 day');
    when 'facility_imported_members' then perform private.enforce_rate_limit('contact_row', 5000, interval '1 hour');
    when 'sodia_posts' then perform private.enforce_rate_limit('post', 60, interval '1 hour');
    when 'sodia_post_comments' then perform private.enforce_rate_limit('comment', 300, interval '1 hour');
    when 'sodia_post_likes' then perform private.enforce_rate_limit('like', 1000, interval '1 hour');
    when 'sodia_stories' then perform private.enforce_rate_limit('story', 30, interval '1 day');
  end case;
  return new;
end;
$$;

create trigger sodia_posts_limit before insert on public.sodia_posts
  for each row execute function private.limit_per_account();
create trigger sodia_post_comments_limit before insert on public.sodia_post_comments
  for each row execute function private.limit_per_account();
create trigger sodia_post_likes_limit before insert on public.sodia_post_likes
  for each row execute function private.limit_per_account();
create trigger sodia_stories_limit before insert on public.sodia_stories
  for each row execute function private.limit_per_account();
