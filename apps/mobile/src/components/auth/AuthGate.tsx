import React, { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, AppState, View } from "react-native";
import { useAuthGate } from "../../hooks/useAuthGate";
import { getSessionUserId, getSupabase } from "../../lib/supabase";
import { takeSignOutRequested } from "../../lib/signOutIntent";
import { clearWalletCache } from "../../lib/walletCache";
import { loadTrackingHistory } from "../../services/trackingHistory";
import { registerForPush, unregisterPush } from "../../services/pushService";
import { cleanUpExpiredStories } from "../../services/storyService";
import { cleanUpExpiredMessageFiles } from "../../services/chatAttachmentService";
import { useTrackingSync } from "../../store/trackingSync";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useFeedStore } from "../../store/feedStore";
import { useTrackingStore } from "../../store/trackingStore";
import { useLiftSessionStore } from "../../store/liftSessionStore";
import { useBusinessFeedStore } from "../../store/businessFeedStore";
import { useMemberStore } from "../../store/memberStore";
import { useStoriesStore } from "../../store/storiesStore";
import { useActivityStore } from "../../store/activityStore";
import { OpeningLoadingScreen } from "../common/OpeningLoadingScreen";
import { AUTH_ACCENT } from "./auth.styles";
import { TermsUpdateScreen } from "./TermsUpdateScreen";
import { ProfileSetupScreen } from "./ProfileSetupScreen";
import { SignInScreen } from "./SignInScreen";
import { useBlockStore } from "../../store/blockStore";
import { NarrowColumn } from "../common/NarrowColumn";
import { useCommentsStore } from "../../store/commentsStore";
import { useSavedStore } from "../../store/savedStore";
import { useRecentSearches } from "../../store/recentSearchStore";
import { useStorySocial } from "../../store/storySocialStore";

/** Who was signed in last, to tell a returning person from someone new. */
let lastUserId: string | null = null;

/**
 * Entry Gate:
 * 1. Shows Opening / Splash screen first on app launch.
 * 2. Shows sign-in (mobile number, Google) or guest mode when signed out.
 * 3. Guests see the same empty app as a new account, with no sample data.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const [splashFinished, setSplashFinished] = useState(false);
  const { state, refresh } = useAuthGate();
  const { isGuest, setIsGuest, setProfile, resetSession } = useEcosystemStore();
  const resetFeed = useFeedStore((state) => state.resetFeed);
  const resetTracking = useTrackingStore((state) => state.resetTracking);

  // Signed in: load the real profile and leave guest mode.
  useEffect(() => {
    const supabase = getSupabase();
    if (state !== "ready" || !supabase) return;
    setIsGuest(false);
    void supabase.rpc("get_my_profile").then(({ data }) => {
      if (data) setProfile(data);
    });
  }, [state, setProfile, setIsGuest]);

  // Signed in: the member's training history, then anything saved while offline.
  useEffect(() => {
    if (state !== "ready") return;
    let cancelled = false;
    void (async () => {
      const userId = await getSessionUserId();
      // Someone else signed in after a session ended by itself: drop what the last person left.
      if (lastUserId && userId !== lastUserId) {
        resetTracking();
        useLiftSessionStore.getState().end();
      }
      lastUserId = userId;
      void registerForPush();
      void cleanUpExpiredStories();
      void cleanUpExpiredMessageFiles();
      void useBlockStore.getState().load();
      void useSavedStore.getState().load();
      await useTrackingSync.getState().retry();
      const history = await loadTrackingHistory();
      if (!cancelled && history.ok) useTrackingStore.getState().loadHistory(history.data);
    })();
    const foreground = AppState.addEventListener("change", (next) => {
      if (next === "active") void useTrackingSync.getState().retry();
    });
    return () => {
      cancelled = true;
      foreground.remove();
    };
  }, [state, resetTracking]);

  // Signed out: nothing from the previous account may stay on screen. When the session ended
  // by itself, the workout in progress and unsaved entries wait for the same person to return.
  useEffect(() => {
    if (state !== "signed_out") return;
    resetSession();
    resetFeed();
    useCommentsStore.getState().reset();
    useSavedStore.getState().reset();
    useRecentSearches.getState().clear();
    useStorySocial.getState().reset();
    useMemberStore.getState().resetMember();
    useBusinessFeedStore.getState().reset();
    useStoriesStore.getState().reset();
    useActivityStore.getState().reset();
    useBlockStore.getState().reset();
    // Signed out, however it happened: this phone stops getting the last account's messages.
    void unregisterPush();
    if (takeSignOutRequested()) {
      void clearWalletCache();
      resetTracking();
      useLiftSessionStore.getState().end();
      lastUserId = null;
    }
  }, [state, resetSession, resetFeed, resetTracking]);

  // 1. Landing / Splash screen always runs first on app mount
  if (!splashFinished) {
    return <OpeningLoadingScreen onFinish={() => setSplashFinished(true)} />;
  }

  // 2. Loading existing session from SecureStore
  if (state === "loading" && !isGuest) {
    return (
      <View style={{ flex: 1, backgroundColor: "#09090B", alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={AUTH_ACCENT} />
      </View>
    );
  }

  // 3. Authenticated user needs profile setup (first-time OAuth / email sign-in)
  if (state === "needs_profile" && !isGuest) {
    return (
      <NarrowColumn>
        <ProfileSetupScreen onDone={() => void refresh()} />
      </NarrowColumn>
    );
  }

  // 3b. Signed in, but the current Terms of Service and Privacy Notice are not accepted yet
  if (state === "needs_terms" && !isGuest) {
    return (
      <NarrowColumn>
        <TermsUpdateScreen onDone={() => void refresh()} />
      </NarrowColumn>
    );
  }

  // 4. Signed out, or a build without a backend: sign in or continue as guest
  if ((state === "signed_out" || state === "unconfigured") && !isGuest) {
    const continueAsGuest = () => {
      // A guest never sees what the last signed-in person left on this phone.
      if (lastUserId) {
        void clearWalletCache();
        resetTracking();
        useLiftSessionStore.getState().end();
        lastUserId = null;
      }
      setIsGuest(true);
    };
    return (
      <NarrowColumn>
        <SignInScreen onContinueAsGuest={continueAsGuest} />
      </NarrowColumn>
    );
  }

  return <>{children}</>;
}
