import { useEffect } from "react";
import { AppState } from "react-native";
import { useActivityStore } from "../store/activityStore";

/**
 * Keeps the Activity list fresh for a signed-in member: on sign-in, each time the app comes back to
 * the screen, and every two minutes while it is open. Returns whether there is something unseen.
 */
export function useActivityFeed(signedIn: boolean): boolean {
  const refresh = useActivityStore((state) => state.refresh);
  const unread = useActivityStore((state) => state.unread);
  useEffect(() => {
    if (!signedIn) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 120_000);
    const foreground = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh();
    });
    return () => {
      clearInterval(timer);
      foreground.remove();
    };
  }, [signedIn, refresh]);
  return signedIn && unread > 0;
}
