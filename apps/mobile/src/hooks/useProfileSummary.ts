import { useCallback, useEffect, useState } from "react";
import type { ProfileSummary } from "sodia-core";
import { loadProfileSummary } from "../services/profileService";

/** A profile's header data from the account; reloads when the person changes. */
export function useProfileSummary(userId: string | null | undefined) {
  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId || userId === "guest") return;
    const result = await loadProfileSummary(userId);
    if (result.ok) {
      setSummary(result.data);
      setError(null);
    } else setError(result.message);
  }, [userId]);

  useEffect(() => {
    setSummary(null);
    void reload();
  }, [reload]);

  return { summary, setSummary, error, reload };
}
