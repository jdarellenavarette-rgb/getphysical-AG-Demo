"use client";

import { useState, useTransition } from "react";
import { Button } from "../../../components/ui/button";
import type { ActionResult } from "../../../lib/form-state";
import { checkInByHand } from "../../actions/checkin";

/** For a member whose phone is dead: check them in by name. Recorded as a manual check-in. */
export function CheckInButton({ userId, memberName }: { userId: string; memberName: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        aria-label={`Check in ${memberName} by hand`}
        onClick={() => startTransition(async () => setResult(await checkInByHand(userId)))}
      >
        {pending ? "Checking in…" : "Check in"}
      </Button>
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`max-w-xs text-right text-sm ${result.ok ? "text-success" : "text-danger"}`}
        >
          {result.message}
        </p>
      )}
    </div>
  );
}
