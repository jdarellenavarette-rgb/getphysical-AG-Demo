import { create } from "zustand";
import type { BusinessFeedRow } from "sodia-core";
import { loadBusinessFeed } from "../services/businessService";
import type { SyncState } from "./memberStore";

interface BusinessFeedState {
  posts: readonly BusinessFeedRow[];
  sync: SyncState;
  error: string | null;
  /** Reloads the posts of followed businesses. A failed reload keeps the posts already shown. */
  refresh: () => Promise<void>;
  reset: () => void;
}

// Bumped on reset so a reply already in flight can't fill the next account's feed.
let session = 0;

/** Posts from the businesses the member follows or belongs to, shown in the feed. */
export const useBusinessFeedStore = create<BusinessFeedState>((set) => ({
  posts: [],
  sync: "idle",
  error: null,
  refresh: async () => {
    const startedIn = session;
    set((state) => ({ sync: state.posts.length ? state.sync : "loading", error: null }));
    const result = await loadBusinessFeed();
    if (startedIn !== session) return;
    if (result.ok) return set({ posts: result.data, sync: "ready" });
    set(result.reason === "signed_out" ? { posts: [], sync: "signed_out" } : { sync: "error", error: result.message });
  },
  reset: () => {
    session += 1;
    set({ posts: [], sync: "idle", error: null });
  },
}));
