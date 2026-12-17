import { create } from "zustand";
import type { ContactSuggestionRow, MyCoachRow, MyMembershipRow } from "sodia-core";
import { endCoaching, loadMyCoaches, respondToCoachInvite } from "../services/coachService";
import {
  answerContactSuggestion,
  leaveVenue,
  loadContactSuggestions,
  loadMyMemberships,
  loadWallet,
  setVenueBroadcastsMuted,
} from "../services/memberService";
import { loadVenues } from "../services/venueService";
import { useEcosystemStore } from "./ecosystemStore";
import { getSessionUserId } from "../lib/supabase";
import { readWalletCache, saveWalletCache } from "../lib/walletCache";

/** idle: not asked yet · signed_out: needs an account · ready: loaded (the list may be empty). */
export type SyncState = "idle" | "loading" | "ready" | "error" | "signed_out";

export interface MemberState {
  /** Venue list shown in Discover (the venues themselves live in the ecosystem store). */
  venuesSync: SyncState;
  venuesError: string | null;
  refreshVenues: () => Promise<void>;

  /** The member's passes (the passes themselves live in the ecosystem store). */
  walletSync: SyncState;
  walletError: string | null;
  /** True between starting a payment and its pass arriving. */
  awaitingPass: boolean;
  setAwaitingPass: (awaiting: boolean) => void;
  /**
   * Reloads the wallet. Resolves true when a pass arrived that was not there before.
   * `quiet` skips the loading state, for checks made in the background.
   */
  refreshWallet: (options?: { quiet?: boolean }) => Promise<boolean>;

  /** The member's venues and standing at each. */
  memberships: readonly MyMembershipRow[];
  membershipsSync: SyncState;
  membershipsError: string | null;
  refreshMemberships: () => Promise<void>;
  /** Both resolve to null on success, or a message to show next to the venue. */
  setMuted: (facilityId: string, muted: boolean) => Promise<string | null>;
  leave: (facilityId: string) => Promise<string | null>;

  /** The member's coaches, with invitations waiting for an answer first. */
  coaches: readonly MyCoachRow[];
  coachesSync: SyncState;
  coachesError: string | null;
  refreshCoaches: () => Promise<void>;
  /** Both resolve to null on success, or a message to show next to the coach. */
  answerCoachInvite: (coachId: string, accept: boolean) => Promise<string | null>;
  endCoaching: (coachId: string) => Promise<string | null>;

  /** Records businesses hold that may be the member ("Is this you?"). */
  suggestions: readonly ContactSuggestionRow[];
  refreshSuggestions: () => Promise<void>;
  /** Resolves to what happened, or a message to show on the card. */
  answerSuggestion: (
    contactId: string,
    isMe: boolean,
  ) => Promise<{ ok: true; outcome: "LINKED" | "PENDING" | "DISMISSED" } | { ok: false; message: string }>;

  /** Forget everything that belonged to the previous account. */
  resetMember: () => void;
}

// Bumped on sign-out so a reply that was already in flight can't repopulate the next session.
let session = 0;

export const useMemberStore = create<MemberState>((set, get) => ({
  venuesSync: "idle",
  venuesError: null,
  refreshVenues: async () => {
    if (get().venuesSync === "loading") return;
    set({ venuesSync: "loading", venuesError: null });
    const result = await loadVenues();
    if (!result.ok) return set({ venuesSync: "error", venuesError: result.message });
    useEcosystemStore.getState().setLiveFacilities(result.data);
    set({ venuesSync: "ready" });
  },

  walletSync: "idle",
  walletError: null,
  awaitingPass: false,
  setAwaitingPass: (awaitingPass) => set({ awaitingPass }),
  refreshWallet: async (options) => {
    const startedIn = session;
    // Only a pass that turns up after the first load counts as new.
    const hadLoaded = get().walletSync === "ready" || get().walletSync === "error";
    if (!options?.quiet) set({ walletSync: "loading", walletError: null });
    const result = await loadWallet();
    if (startedIn !== session) return false;
    const userId = await getSessionUserId();
    if (!result.ok) {
      // A background check that fails leaves what is on screen alone.
      if (options?.quiet && hadLoaded) return false;
      // Offline with nothing on screen: the passes saved on this phone.
      if (result.reason === "offline" && userId && useEcosystemStore.getState().passes.length === 0) {
        const cached = await readWalletCache(userId);
        if (cached && startedIn === session) useEcosystemStore.getState().setWallet({ ...cached, purchases: {} });
      }
      set(
        result.reason === "signed_out"
          ? { walletSync: "signed_out" }
          : { walletSync: "error", walletError: result.message },
      );
      return false;
    }
    const known = new Set(useEcosystemStore.getState().passes.map((p) => p.id));
    useEcosystemStore.getState().setWallet(result.data);
    if (userId) void saveWalletCache(userId, result.data);
    set({ walletSync: "ready" });
    return hadLoaded && result.data.passes.some((p) => !known.has(p.id));
  },

  memberships: [],
  membershipsSync: "idle",
  membershipsError: null,
  refreshMemberships: async () => {
    const startedIn = session;
    set({ membershipsSync: "loading", membershipsError: null });
    const result = await loadMyMemberships();
    if (startedIn !== session) return;
    if (result.ok) return set({ memberships: result.data, membershipsSync: "ready" });
    set(
      result.reason === "signed_out"
        ? { memberships: [], membershipsSync: "signed_out" }
        : { membershipsSync: "error", membershipsError: result.message },
    );
  },

  setMuted: async (facilityId, muted) => {
    const apply = (value: boolean) =>
      set((state) => ({
        memberships: state.memberships.map((m) =>
          m.facility_id === facilityId ? { ...m, broadcasts_muted: value } : m,
        ),
      }));
    // The switch moves at once and moves back if the venue's setting couldn't be saved.
    apply(muted);
    const result = await setVenueBroadcastsMuted(facilityId, muted);
    if (result.ok) return null;
    apply(!muted);
    return result.message;
  },

  leave: async (facilityId) => {
    const result = await leaveVenue(facilityId);
    if (!result.ok) return result.message;
    set((state) => ({ memberships: state.memberships.filter((m) => m.facility_id !== facilityId) }));
    void get().refreshMemberships();
    return null;
  },

  coaches: [],
  coachesSync: "idle",
  coachesError: null,
  refreshCoaches: async () => {
    const startedIn = session;
    set({ coachesSync: "loading", coachesError: null });
    const result = await loadMyCoaches();
    if (startedIn !== session) return;
    if (result.ok) return set({ coaches: result.data, coachesSync: "ready" });
    set(
      result.reason === "signed_out"
        ? { coaches: [], coachesSync: "signed_out" }
        : { coachesSync: "error", coachesError: result.message },
    );
  },

  answerCoachInvite: async (coachId, accept) => {
    const result = await respondToCoachInvite(coachId, accept);
    if (!result.ok) return result.message;
    set((state) => ({
      coaches: accept
        ? state.coaches.map((c) => (c.coach_id === coachId ? { ...c, status: "ACTIVE" as const } : c))
        : state.coaches.filter((c) => c.coach_id !== coachId),
    }));
    return null;
  },

  endCoaching: async (coachId) => {
    const result = await endCoaching(coachId);
    if (!result.ok) return result.message;
    set((state) => ({ coaches: state.coaches.filter((c) => c.coach_id !== coachId) }));
    return null;
  },

  suggestions: [],
  refreshSuggestions: async () => {
    const startedIn = session;
    const result = await loadContactSuggestions();
    // A suggestion is a nicety: when it can't be read, nothing is shown rather than an error.
    if (startedIn === session && result.ok) set({ suggestions: result.data });
  },
  answerSuggestion: async (contactId, isMe) => {
    const result = await answerContactSuggestion(contactId, isMe);
    if (!result.ok) return { ok: false, message: result.message };
    set((state) => ({ suggestions: state.suggestions.filter((s) => s.contact_id !== contactId) }));
    return { ok: true, outcome: result.data };
  },

  resetMember: () => {
    session += 1;
    set({
      suggestions: [],
      coaches: [],
      coachesSync: "idle",
      coachesError: null,
      walletSync: "idle",
      walletError: null,
      awaitingPass: false,
      memberships: [],
      membershipsSync: "idle",
      membershipsError: null,
    });
  },
}));
