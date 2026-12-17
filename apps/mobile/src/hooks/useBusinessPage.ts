import { useCallback, useEffect, useState } from "react";
import { loadBusinessPage, setFollowing, type BusinessPage } from "../services/businessService";
import { useBusinessFeedStore } from "../store/businessFeedStore";

export type BusinessPageState =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; page: BusinessPage };

/** A business's profile and latest posts, and following it. Following shows at once and is undone if refused. */
export function useBusinessPage(facilityId: string | null, enabled: boolean) {
  const [loaded, setLoaded] = useState<{ facilityId: string; state: BusinessPageState } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !facilityId) return;
    let cancelled = false;
    void loadBusinessPage(facilityId).then((result) => {
      if (cancelled) return;
      setLoaded({
        facilityId,
        state: result.ok ? { status: "ready", page: result.data } : { status: "error", message: result.message },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, facilityId, attempt]);

  const setFollow = useCallback((id: string, follow: boolean) => {
    setLoaded((prev) =>
      prev && prev.facilityId === id && prev.state.status === "ready"
        ? {
            facilityId: id,
            state: {
              status: "ready",
              page: {
                ...prev.state.page,
                profile: {
                  ...prev.state.page.profile,
                  is_following: follow,
                  followers: Math.max(prev.state.page.profile.followers + (follow ? 1 : -1), 0),
                },
              },
            },
          }
        : prev,
    );
  }, []);

  /** Resolves to null on success, or a message to show. */
  const toggleFollow = useCallback(
    async (follow: boolean): Promise<string | null> => {
      if (!facilityId) return null;
      setFollow(facilityId, follow);
      const result = await setFollowing(facilityId, follow);
      if (!result.ok) {
        setFollow(facilityId, !follow);
        return result.message;
      }
      // The feed gains or loses this business's posts.
      void useBusinessFeedStore.getState().refresh();
      return null;
    },
    [facilityId, setFollow],
  );

  const state: BusinessPageState = loaded && loaded.facilityId === facilityId ? loaded.state : { status: "loading" };
  return { state, retry: () => setAttempt((n) => n + 1), toggleFollow };
}
