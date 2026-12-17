import { create } from "zustand";
import { type FacilityRow, type PassRow, type PRChallengeRow, type ProfileRow, type UserRole } from "sodia-core";
import type { PassPurchase } from "../lib/passDisplay";

export interface MobileEcosystemState {
  currentRole: UserRole;
  profile: ProfileRow;
  /** Replace the guest profile with the signed-in user's real profile. */
  setProfile: (profile: ProfileRow) => void;
  /** Clears everything belonging to the previous session (sign-out, or switching account). */
  resetSession: () => void;
  facilities: readonly FacilityRow[];
  /** True once `facilities` holds venues read from the backend. */
  venuesLive: boolean;
  setLiveFacilities: (facilities: readonly FacilityRow[]) => void;
  passes: readonly PassRow[];
  /** Purchase details per pass id, so receipts and statements show real amounts. */
  purchases: Readonly<Record<string, PassPurchase>>;
  /** Venue name per facility id for the signed-in member's passes. */
  venueNames: Readonly<Record<string, string>>;
  /** Replace the wallet with the member's passes as the backend holds them. */
  setWallet: (wallet: {
    passes: readonly PassRow[];
    purchases: Readonly<Record<string, PassPurchase>>;
    venueNames: Readonly<Record<string, string>>;
  }) => void;
  challenges: readonly PRChallengeRow[];
  userStory: { image: string; text?: string; createdAt: string } | null;
  isOffline: boolean;
  isGuest: boolean;
  setIsGuest: (isGuest: boolean) => void;
  activeWorkout: {
    title: string;
    durationSeconds: number;
    isActive: boolean;
    restTimerSeconds: number;
    isResting: boolean;
  };
  setRole: (role: UserRole) => void;
  toggleOffline: () => void;
  startRestTimer: (seconds?: number) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;
  addUserStory: (image: string, text?: string) => void;
  startWorkout: (title?: string) => void;
  finishWorkout: () => void;
  resetToEmpty: () => void;
}

/** Nobody is signed in: an empty profile with no roles beyond a regular member. */
export const GUEST_PROFILE: ProfileRow = {
  id: "guest",
  username: "guest",
  first_name: "Guest",
  last_name: "",
  avatar: null,
  avatar_url: null,
  cover_url: null,
  bio: null,
  dob: null,
  home_location: null,
  user_roles: ["individual"],
  is_private: false,
  streak_goal_per_week: null,
  default_launch_tab: "sodia",
  soft_deleted_at: null,
  created_at: null,
  updated_at: null,
  active_role: "individual",
  roles: ["individual"],
  phone_hash: null,
  streak_weeks: 0,
  streak_goal: null,
  streak_freeze_available: false,
  weights: null,
  metrics: null,
  name: "Guest",
  coach_plan: "FREE",
};

const IDLE_WORKOUT = { title: "", durationSeconds: 0, isActive: false, restTimerSeconds: 0, isResting: false };

export const useEcosystemStore = create<MobileEcosystemState>((set) => ({
  currentRole: "individual",
  profile: GUEST_PROFILE,
  setProfile: (profile) => set({ profile }),
  resetSession: () =>
    set({
      profile: GUEST_PROFILE,
      currentRole: "individual",
      passes: [],
      purchases: {},
      venueNames: {},
      challenges: [],
      userStory: null,
      activeWorkout: IDLE_WORKOUT,
    }),
  // Venues always come from the backend; the app starts with none.
  facilities: [],
  venuesLive: false,
  setLiveFacilities: (facilities) => set({ facilities, venuesLive: true }),
  passes: [],
  purchases: {},
  venueNames: {},
  setWallet: ({ passes, purchases, venueNames }) => set({ passes, purchases, venueNames }),
  challenges: [],
  userStory: null,
  isOffline: false,
  isGuest: false,
  setIsGuest: (isGuest) => set({ isGuest }),
  activeWorkout: {
    title: "",
    durationSeconds: 0,
    isActive: false,
    restTimerSeconds: 0,
    isResting: false,
  },

  setRole: (role) => set({ currentRole: role }),
  toggleOffline: () => set((state) => ({ isOffline: !state.isOffline })),

  startRestTimer: (seconds = 90) =>
    set((state) => ({
      activeWorkout: {
        ...state.activeWorkout,
        restTimerSeconds: seconds,
        isResting: true,
      },
    })),

  adjustRestTimer: (delta) =>
    set((state) => ({
      activeWorkout: {
        ...state.activeWorkout,
        restTimerSeconds: Math.max(0, state.activeWorkout.restTimerSeconds + delta),
      },
    })),

  stopRestTimer: () =>
    set((state) => ({
      activeWorkout: { ...state.activeWorkout, isResting: false },
    })),

  startWorkout: (title = "Full Body Push/Pull") =>
    set({
      activeWorkout: {
        title,
        durationSeconds: 1,
        isActive: true,
        restTimerSeconds: 0,
        isResting: false,
      },
    }),

  finishWorkout: () =>
    set({
      activeWorkout: {
        title: "",
        durationSeconds: 0,
        isActive: false,
        restTimerSeconds: 0,
        isResting: false,
      },
    }),

  addUserStory: (image, text) =>
    set({
      userStory: {
        image,
        text,
        createdAt: new Date().toISOString(),
      },
    }),

  resetToEmpty: () =>
    set({
      passes: [],
      purchases: {},
      venueNames: {},
      challenges: [],
      activeWorkout: {
        title: "",
        durationSeconds: 0,
        isActive: false,
        restTimerSeconds: 0,
        isResting: false,
      },
    }),
}));
