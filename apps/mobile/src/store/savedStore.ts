import { create } from "zustand";
import * as saved from "../services/savedService";
import { showAlert } from "../lib/alerts";

interface SavedState {
  /** Saved post ids, newest first. */
  ids: readonly string[];
  load: () => Promise<void>;
  toggle: (postId: string) => void;
  reset: () => void;
}

/** Posts the member saved, as Meta's Save does: kept in the account, shown at once, undone if it fails. */
export const useSavedStore = create<SavedState>((set, get) => ({
  ids: [],
  load: async () => {
    const result = await saved.loadSavedIds();
    if (result.ok) set({ ids: result.data });
  },
  toggle: (postId) => {
    const before = get().ids;
    const on = !before.includes(postId);
    set({ ids: on ? [postId, ...before] : before.filter((id) => id !== postId) });
    void saved.setSaved(postId, on).then((result) => {
      if (!result.ok) {
        set({ ids: before });
        showAlert(on ? "Not saved" : "Not removed", result.message);
      }
    });
  },
  reset: () => set({ ids: [] }),
}));
