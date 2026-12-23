import { create } from "zustand";

/** The Saved screen, and a post opened from its link (/p/<id>), shown over the app. */
export const usePostScreens = create<{
  savedOpen: boolean;
  linkPostId: string | null;
  openSaved: () => void;
  openPost: (postId: string) => void;
  close: () => void;
}>((set) => ({
  savedOpen: false,
  linkPostId: null,
  openSaved: () => set({ savedOpen: true }),
  openPost: (postId) => set({ linkPostId: postId }),
  close: () => set({ savedOpen: false, linkPostId: null }),
}));
