import { create } from "zustand";

/** Counts taps on a tab that is already open, so its screen can jump to the top and refresh. */
export const useTabReselect = create<{ counts: Partial<Record<string, number>>; reselect: (tab: string) => void }>(
  (set) => ({
    counts: {},
    reselect: (tab) => set((state) => ({ counts: { ...state.counts, [tab]: (state.counts[tab] ?? 0) + 1 } })),
  }),
);
