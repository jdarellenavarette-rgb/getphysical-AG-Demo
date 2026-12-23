import { create } from "zustand";
import type { ActivityRow } from "sodia-core";
import * as activity from "../services/activityService";
import { friendAction } from "../services/profileService";

interface ActivityState {
  items: readonly ActivityRow[];
  sync: "idle" | "loading" | "live" | "error";
  error: string | null;
  /** Entries not yet seen, for the dot on the bell. */
  unread: number;
  refresh: () => Promise<void>;
  /** The list was opened: everything in it is now seen. */
  markSeen: () => void;
  answerRequest: (row: ActivityRow, accept: boolean) => Promise<string | null>;
  reset: () => void;
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  items: [],
  sync: "idle",
  error: null,
  unread: 0,

  refresh: async () => {
    set((state) => ({ sync: state.sync === "live" ? "live" : "loading" }));
    const result = await activity.loadActivity();
    if (!result.ok) {
      set({ sync: result.reason === "signed_out" ? "idle" : "error", error: result.message });
      return;
    }
    set({
      items: result.data,
      sync: "live",
      error: null,
      unread: result.data.filter((row) => row.read_at === null).length,
    });
  },

  markSeen: () => {
    if (get().unread === 0) return;
    set({ unread: 0 });
    void activity.markActivityRead();
  },

  answerRequest: async (row, accept) => {
    const friend = row.kind === "FRIEND_REQUEST";
    const result = friend
      ? await friendAction(row.actor_id, accept ? "confirm" : "delete")
      : await activity.answerFollowRequest(row.actor_id, accept);
    if (!result.ok) return result.message;
    set((state) => ({
      items: accept
        ? state.items.map((item) =>
            item.id === row.id ? { ...item, kind: friend ? "FRIEND_REQUEST" : "FOLLOW", request_open: false } : item,
          )
        : state.items.filter((item) => item.id !== row.id),
    }));
    return null;
  },

  reset: () => set({ items: [], sync: "idle", error: null, unread: 0 }),
}));
