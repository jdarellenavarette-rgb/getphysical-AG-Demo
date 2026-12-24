import { useEffect, useRef, useState } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { FlashListRef } from "@shopify/flash-list";
import { FEED_LIMIT, loadFeed } from "../services/feedService";
import { useFeedStore } from "../store/feedStore";
import { useTabReselect } from "../store/tabReselectStore";

/** How close to the bottom, in points, before older posts load. */
const NEAR_END = 900;

/**
 * Feed scrolling as in Meta's apps: older posts load as you near the end, and tapping the Feed tab
 * while on it jumps back to the top and refreshes.
 */
export function useFeedScroll<T>(signedIn: boolean, refresh: () => Promise<unknown>) {
  const ref = useRef<FlashListRef<T>>(null);
  const [hasMore, setHasMore] = useState(true);
  const loading = useRef(false);
  const reselected = useTabReselect((state) => state.counts.sodia ?? 0);

  useEffect(() => {
    if (reselected === 0) return;
    ref.current?.scrollToOffset({ offset: 0, animated: true });
    void refresh();
    setHasMore(true);
    // Only when the tab is tapped again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reselected]);

  const loadOlder = async () => {
    const oldest = useFeedStore
      .getState()
      .posts.filter((p) => !p.id.startsWith("local_"))
      .at(-1)?.created_at;
    if (!signedIn || !hasMore || loading.current || !oldest) return;
    loading.current = true;
    const result = await loadFeed(oldest);
    loading.current = false;
    if (!result.ok) return;
    setHasMore(result.data.posts.length === FEED_LIMIT);
    useFeedStore.setState((state) => ({
      posts: [...state.posts, ...result.data.posts.filter((p) => !state.posts.some((q) => q.id === p.id))],
      likedPostIds: { ...state.likedPostIds, ...result.data.likedPostIds },
    }));
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    if (contentOffset.y + layoutMeasurement.height > contentSize.height - NEAR_END) void loadOlder();
  };

  return { ref, onScroll };
}
