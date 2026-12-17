import { useEffect } from "react";
import { useFeedStore } from "../store/feedStore";

/** Loads members' posts, likes and follows for a signed-in member whenever the feed is shown. */
export function usePeopleFeed(signedIn: boolean) {
  const posts = useFeedStore((state) => state.posts);
  const sync = useFeedStore((state) => state.sync);
  const refresh = useFeedStore((state) => state.refresh);
  useEffect(() => {
    if (signedIn) void refresh();
  }, [signedIn, refresh]);
  return {
    posts: signedIn ? posts : [],
    loading: signedIn && sync === "loading",
    failed: signedIn && sync === "error",
    refresh,
  };
}
