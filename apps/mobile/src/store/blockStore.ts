import { create } from "zustand";
import { loadBlockedPeople, setBlocked, type BlockedPerson } from "../services/safetyService";
import { useFeedStore } from "./feedStore";
import { useStoriesStore } from "./storiesStore";

interface BlockState {
  blocked: readonly BlockedPerson[];
  loaded: boolean;
  load: () => Promise<string | null>;
  /** Blocks someone: their posts and stories leave the screen at once. Resolves to an error message, or null. */
  block: (person: BlockedPerson) => Promise<string | null>;
  unblock: (userId: string) => Promise<string | null>;
  reset: () => void;
}

/** The people I have blocked. The account enforces it everywhere; this keeps the screens in step. */
export const useBlockStore = create<BlockState>((set, get) => ({
  blocked: [],
  loaded: false,

  load: async () => {
    const result = await loadBlockedPeople();
    if (!result.ok) return result.message;
    set({ blocked: result.data, loaded: true });
    return null;
  },

  block: async (person) => {
    const before = get().blocked;
    if (before.some((p) => p.id === person.id)) return null;
    set({ blocked: [person, ...before] });
    const result = await setBlocked(person.id, true);
    if (!result.ok) {
      set({ blocked: before });
      return result.message;
    }
    useFeedStore.setState((state) => ({
      posts: state.posts.filter((post) => post.user_id !== person.id),
      followedUserIds: { ...state.followedUserIds, [person.id]: false },
    }));
    useStoriesStore.setState((state) => ({ stories: state.stories.filter((story) => story.userId !== person.id) }));
    return null;
  },

  unblock: async (userId) => {
    const before = get().blocked;
    set({ blocked: before.filter((p) => p.id !== userId) });
    const result = await setBlocked(userId, false);
    if (!result.ok) {
      set({ blocked: before });
      return result.message;
    }
    // Their posts and stories come back with the next refresh.
    void useFeedStore.getState().refresh();
    void useStoriesStore.getState().refresh();
    return null;
  },

  reset: () => set({ blocked: [], loaded: false }),
}));

export const isBlocked = (userId: string) => useBlockStore.getState().blocked.some((p) => p.id === userId);
