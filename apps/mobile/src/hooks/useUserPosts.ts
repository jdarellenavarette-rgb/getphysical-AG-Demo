import { useCallback, useEffect, useRef, useState } from "react";
import type { SodiaPostRow } from "sodia-core";
import { PROFILE_PAGE, loadUserPosts } from "../services/profilePostsService";

/** A profile's posts, newest first, a page at a time. `userId` null loads nothing. */
export function useUserPosts(userId: string | null | undefined) {
  const [posts, setPosts] = useState<SodiaPostRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);
  const busy = useRef(false);

  const load = useCallback(
    async (more: boolean) => {
      if (!userId || userId === "guest" || busy.current || (more && done.current)) return;
      busy.current = true;
      setLoading(true);
      const before = more ? posts[posts.length - 1]?.created_at : undefined;
      const result = await loadUserPosts(userId, before ?? undefined);
      busy.current = false;
      setLoading(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError(null);
      done.current = result.data.length < PROFILE_PAGE;
      setPosts((current) => (more ? [...current, ...result.data] : result.data));
    },
    [userId, posts],
  );

  useEffect(() => {
    setPosts([]);
    done.current = false;
    void load(false);
    // Only when the person changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return {
    posts,
    loading,
    error,
    refresh: () => {
      done.current = false;
      return load(false);
    },
    loadMore: () => load(true),
  };
}
