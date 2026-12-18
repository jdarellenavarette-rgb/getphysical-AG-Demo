import { create } from "zustand";
import * as stories from "../services/storyService";
import { useEcosystemStore } from "./ecosystemStore";

export type Story = stories.Story;

interface StoriesState {
  /** Stories still up, oldest first. */
  stories: readonly Story[];
  sync: "idle" | "loading" | "live" | "error";
  lastError: string | null;
  refresh: () => Promise<void>;
  /** Shares a story: shown at once, saved to the account, and taken back if that fails. */
  addStory: (mediaUri: string, caption: string) => Promise<boolean>;
  deleteStory: (storyId: string) => Promise<void>;
  reset: () => void;
}

export const useStoriesStore = create<StoriesState>((set, get) => ({
  stories: [],
  sync: "idle",
  lastError: null,

  refresh: async () => {
    set((state) => ({ sync: state.sync === "live" ? "live" : "loading" }));
    const result = await stories.loadStories();
    if (!result.ok) {
      set({ sync: result.reason === "signed_out" ? "idle" : "error" });
      return;
    }
    const sending = get().stories.filter((story) => story.id.startsWith("local_"));
    set({ stories: [...result.data, ...sending], sync: "live" });
  },

  addStory: async (mediaUri, caption) => {
    const { profile } = useEcosystemStore.getState();
    const local: Story = {
      id: `local_${Date.now()}`,
      userId: profile.id,
      name: `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || profile.username || "You",
      avatar: profile.avatar_url ?? "",
      mediaUrl: mediaUri,
      caption,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ stories: [...state.stories, local], lastError: null }));
    const result = await stories.createStory(mediaUri, caption);
    set((state) => ({
      stories: result.ok
        ? state.stories.map((story) => (story.id === local.id ? result.data : story))
        : state.stories.filter((story) => story.id !== local.id),
      lastError: result.ok ? null : `Your story wasn't shared. ${result.message}`,
    }));
    return result.ok;
  },

  deleteStory: async (storyId) => {
    const before = get().stories;
    set({ stories: before.filter((story) => story.id !== storyId) });
    const result = await stories.deleteStory(storyId);
    if (!result.ok) set({ stories: before, lastError: `The story wasn't deleted. ${result.message}` });
  },

  reset: () => set({ stories: [], sync: "idle", lastError: null }),
}));
