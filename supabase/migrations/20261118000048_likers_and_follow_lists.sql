-- Lists people can open from a profile or a post, as in Meta's apps: who liked a post, someone's
-- followers, and the people they follow. Each returns only what the viewer may see: nothing across
-- a block, no deleted accounts, and a private person's lists only for their approved followers.

-- Who liked a post the viewer can see, newest like first.
create function public.post_likers(p_post uuid)
returns table (id uuid, name text, username text, avatar_url text, liked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url, l.created_at
    from public.sodia_post_likes l
    join public.sodia_posts s on s.id = l.post_id
    join public.profiles p on p.id = l.user_id
   where l.post_id = p_post
     and public.can_view_user_content(s.user_id)
     and not private.blocked_between(auth.uid(), s.user_id)
     and not private.blocked_between(auth.uid(), p.id)
     and p.soft_deleted_at is null
   order by l.created_at desc
   limit 500;
$$;

-- The people who follow p_user (accepted follows only).
create function public.followers_of(p_user uuid)
returns table (id uuid, name text, username text, avatar_url text, i_follow boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url,
         exists (select 1 from public.follows m
                  where m.follower_id = auth.uid() and m.followee_id = p.id and m.status = 'ACCEPTED')
    from public.follows f
    join public.profiles p on p.id = f.follower_id
   where f.followee_id = p_user and f.status = 'ACCEPTED'
     and p.soft_deleted_at is null
     and public.can_view_user_content(p_user)
     and not private.blocked_between(auth.uid(), p_user)
     and not private.blocked_between(auth.uid(), p.id)
   order by f.created_at desc
   limit 500;
$$;

-- The people p_user follows (accepted follows only).
create function public.following_of(p_user uuid)
returns table (id uuid, name text, username text, avatar_url text, i_follow boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.username::text, p.avatar_url,
         exists (select 1 from public.follows m
                  where m.follower_id = auth.uid() and m.followee_id = p.id and m.status = 'ACCEPTED')
    from public.follows f
    join public.profiles p on p.id = f.followee_id
   where f.follower_id = p_user and f.status = 'ACCEPTED'
     and p.soft_deleted_at is null
     and public.can_view_user_content(p_user)
     and not private.blocked_between(auth.uid(), p_user)
     and not private.blocked_between(auth.uid(), p.id)
   order by f.created_at desc
   limit 500;
$$;

revoke all on function public.post_likers(uuid) from public, anon;
revoke all on function public.followers_of(uuid) from public, anon;
revoke all on function public.following_of(uuid) from public, anon;
grant execute on function public.post_likers(uuid) to authenticated;
grant execute on function public.followers_of(uuid) to authenticated;
grant execute on function public.following_of(uuid) to authenticated;
