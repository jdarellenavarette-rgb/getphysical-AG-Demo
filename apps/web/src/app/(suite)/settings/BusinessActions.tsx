"use client";

import { useState, useTransition } from "react";
import { Button } from "../../../components/ui/button";
import type { ActionResult } from "../../../lib/form-state";

interface BusinessActionProps {
  action: () => Promise<ActionResult>;
  label: string;
  pendingLabel: string;
  /** Asked before anything happens. */
  question: string;
  yes: string;
  variant?: "secondary" | "ghost" | "danger";
}

/**
 * An action that changes which businesses you have (close, reopen, leave, remove the demo). When
 * it succeeds the suite is loaded afresh, because the business you were in may be gone.
 */
export function BusinessAction({
  action,
  label,
  pendingLabel,
  question,
  yes,
  variant = "secondary",
}: BusinessActionProps) {
  const [pending, startTransition] = useTransition();
  const [asking, setAsking] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const run = () =>
    startTransition(async () => {
      const outcome = await action();
      if (outcome.ok) window.location.assign("/");
      else {
        setAsking(false);
        setFailure(outcome.message);
      }
    });

  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1">
      {asking ? (
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-pretty">{question}</span>
          <Button size="sm" variant="danger" disabled={pending} onClick={run}>
            {pending ? pendingLabel : yes}
          </Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => setAsking(false)}>
            Keep as is
          </Button>
        </span>
      ) : (
        <Button size="sm" variant={variant} onClick={() => setAsking(true)}>
          {label}
        </Button>
      )}
      {failure && (
        <span role="alert" className="text-sm text-danger">
          {failure}
        </span>
      )}
    </span>
  );
}
