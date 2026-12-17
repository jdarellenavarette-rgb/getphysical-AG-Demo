import { useEffect } from "react";
import { useBusinessFeedStore } from "../store/businessFeedStore";

/** Loads the posts of followed businesses for a signed-in member whenever the feed is shown. */
export function useBusinessFeed(signedIn: boolean) {
  const posts = useBusinessFeedStore((state) => state.posts);
  const sync = useBusinessFeedStore((state) => state.sync);
  const refresh = useBusinessFeedStore((state) => state.refresh);
  useEffect(() => {
    if (signedIn) void refresh();
  }, [signedIn, refresh]);
  return { posts: signedIn ? posts : [], failed: signedIn && sync === "error", refresh };
}
