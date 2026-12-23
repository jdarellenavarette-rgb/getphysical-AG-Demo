import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import type { Friend } from "sodia-core";
import { loadFriends } from "../services/profileService";

/** Your friends, for the stories row; reloads when the app comes back to the screen. */
export function useMyFriends(userId: string | null | undefined): Friend[] {
  const [friends, setFriends] = useState<Friend[]>([]);
  const reload = useCallback(async () => {
    if (!userId || userId === "guest") return;
    const result = await loadFriends(userId);
    if (result.ok) setFriends(result.data);
  }, [userId]);
  useEffect(() => {
    void reload();
    const foreground = AppState.addEventListener("change", (next) => {
      if (next === "active") void reload();
    });
    return () => foreground.remove();
  }, [reload]);
  return friends;
}
