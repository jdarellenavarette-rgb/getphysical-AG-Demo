import { create } from "zustand";
import * as social from "../services/storySocialService";
import { showAlert } from "../lib/alerts";

interface StorySocialState {
  /** Stories you have seen (their ring turns grey), liked, and people whose stories you muted. */
  viewed: Readonly<Record<string, true>>;
  liked: Readonly<Record<string, true>>;
  muted: Readonly<Record<string, true>>;
  commentCounts: Readonly<Record<string, number>>;
  load: (storyIds: readonly string[]) => Promise<void>;
  markViewed: (storyId: string) => void;
  toggleLike: (storyId: string) => void;
  setMuted: (userId: string, muted: boolean) => void;
  bumpComments: (storyId: string, by: number) => void;
  reset: () => void;
}

const asSet = (ids: readonly string[]) => Object.fromEntries(ids.map((id) => [id, true as const]));
const without = <T>(map: Readonly<Record<string, T>>, key: string) => {
  const next = { ...map };
  delete next[key];
  return next;
};

export const useStorySocial = create<StorySocialState>((set, get) => ({
  viewed: {},
  liked: {},
  muted: {},
  commentCounts: {},
  load: async (storyIds) => {
    const result = await social.loadMine(storyIds);
    if (!result.ok) return;
    set((state) => ({
      viewed: { ...state.viewed, ...asSet(result.data.viewed) },
      liked: asSet(result.data.liked),
      muted: asSet(result.data.muted),
      commentCounts: result.data.commentCounts,
    }));
  },
  markViewed: (storyId) => {
    if (get().viewed[storyId] || storyId.startsWith("local_")) return;
    set((state) => ({ viewed: { ...state.viewed, [storyId]: true } }));
    void social.recordView(storyId);
  },
  toggleLike: (storyId) => {
    const on = !get().liked[storyId];
    set((state) => ({ liked: on ? { ...state.liked, [storyId]: true } : without(state.liked, storyId) }));
    void social.setStoryLike(storyId, on).then((result) => {
      if (result.ok) return;
      set((state) => ({ liked: on ? without(state.liked, storyId) : { ...state.liked, [storyId]: true } }));
      showAlert("Not saved", result.message);
    });
  },
  setMuted: (userId, muted) => {
    set((state) => ({ muted: muted ? { ...state.muted, [userId]: true } : without(state.muted, userId) }));
    void social.setStoryMute(userId, muted).then((result) => {
      if (result.ok) return;
      set((state) => ({ muted: muted ? without(state.muted, userId) : { ...state.muted, [userId]: true } }));
      showAlert("Not saved", result.message);
    });
  },
  bumpComments: (storyId, by) =>
    set((state) => ({
      commentCounts: { ...state.commentCounts, [storyId]: Math.max(0, (state.commentCounts[storyId] ?? 0) + by) },
    })),
  reset: () => set({ viewed: {}, liked: {}, muted: {}, commentCounts: {} }),
}));
