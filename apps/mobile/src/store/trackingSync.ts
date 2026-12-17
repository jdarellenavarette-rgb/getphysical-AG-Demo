import { create } from "zustand";
import type { ServiceResult } from "../services/serviceResult";

/**
 * Saves that have not reached the account yet. Each save shows at once and is
 * written in the background; one that fails for want of a connection waits
 * here, the screen says it is not saved yet, and it is sent again on Retry, with
 * the next save, or when the app comes back to the foreground. A guest's saves wait
 * too, and reach the account once they sign in.
 */
interface PendingSave {
  /** What it saves, for tests and debugging. */
  key: string;
  run: () => Promise<ServiceResult<null>>;
}

interface TrackingSyncState {
  pending: PendingSave[];
  retrying: boolean;
  /** Why the last attempt failed, for the "not saved yet" note. */
  lastMessage: string | null;
  persist: (key: string, run: () => Promise<ServiceResult<null>>) => void;
  retry: () => Promise<void>;
  clear: () => void;
}

export const useTrackingSync = create<TrackingSyncState>((set, get) => {
  const attempt = async (save: PendingSave): Promise<boolean> => {
    let result: ServiceResult<null>;
    try {
      result = await save.run();
    } catch {
      result = { ok: false, reason: "error", message: "This couldn't be saved. Check what you entered." };
      // A save that fails its own checks will never pass: drop it rather than retry forever.
      set({ lastMessage: result.message });
      return true;
    }
    if (result.ok) return true;
    set({ lastMessage: result.message });
    // Refused outright: sending it again would only fail again.
    return result.reason === "forbidden";
  };

  return {
    pending: [],
    retrying: false,
    lastMessage: null,

    persist: (key, run) => {
      set((state) => ({ pending: [...state.pending, { key, run }] }));
      void get().retry();
    },

    // One at a time and in order, so a meal is saved before it is deleted.
    retry: async () => {
      if (get().retrying) return;
      set({ retrying: true });
      let head = get().pending[0];
      while (head) {
        if (!(await attempt(head))) break;
        const sent = head;
        set((state) => ({ pending: state.pending.filter((p) => p !== sent) }));
        head = get().pending[0];
      }
      set((state) => ({ retrying: false, lastMessage: state.pending.length > 0 ? state.lastMessage : null }));
    },

    clear: () => set({ pending: [], lastMessage: null }),
  };
});
