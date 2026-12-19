import { create } from "zustand";
import type { AthleteProfileData } from "../components/profile/AthleteProfileModal";

/** Whose profile is open over the app. Any screen can open one: a post, a search result, Activity. */
export const usePersonSheet = create<{
  athlete: AthleteProfileData | null;
  show: (a: AthleteProfileData | null) => void;
}>((set) => ({ athlete: null, show: (athlete) => set({ athlete }) }));
