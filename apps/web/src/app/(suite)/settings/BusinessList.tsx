"use client";

import { ArrowLeftRight } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { selectFacility } from "../../actions/facility";

export interface BusinessRow {
  id: string;
  name: string;
  /** "GymDash · Gym" */
  workspace: string;
  role: string;
}

/**
 * Every business this account can act for, with a way to switch to another. Lives in Settings
 * rather than the top bar: switching is occasional, and the bar should say where you are, not
 * invite a change of business on every screen.
 */
export function BusinessList({ businesses, activeId }: { businesses: BusinessRow[]; activeId: string }) {
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<string | null>(null);
  return (
    <ul className="grid grid-cols-1 gap-2">
      {businesses.map((business) => {
        const active = business.id === activeId;
        return (
          <li
            key={business.id}
            className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
          >
            <span className="min-w-0">
              <span className="block truncate font-semibold">{business.name}</span>
              <span className="block overflow-hidden text-[0.8125rem] text-ellipsis whitespace-nowrap text-muted-foreground">
                {business.workspace} · {business.role}
              </span>
            </span>
            {active ? (
              <Badge tone="success">You are here</Badge>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                disabled={pending}
                className="shrink-0"
                aria-label={`Switch to ${business.name}`}
                onClick={() => {
                  setTarget(business.id);
                  startTransition(async () => {
                    await selectFacility(business.id);
                    // Each business has its own workspace, so load that workspace's home afresh.
                    window.location.assign("/");
                  });
                }}
              >
                <ArrowLeftRight size={16} aria-hidden />
                {pending && target === business.id ? "Switching…" : "Switch"}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
