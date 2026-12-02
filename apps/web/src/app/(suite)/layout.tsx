import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { WORKSPACES } from "sodia-core";
import { FacilitySwitcher } from "../../components/shell/FacilitySwitcher";
import { SuiteShell } from "../../components/shell/SuiteShell";
import { ThemeToggle } from "../../components/shell/ThemeToggle";
import { Badge } from "../../components/ui/badge";
import { iconButtonClasses } from "../../components/ui/button";
import { requireSuiteSession } from "../../lib/active-facility";
import { suiteNavFor } from "../../lib/nav";
import { signOut } from "../actions/auth";

export const dynamic = "force-dynamic";

const ROLE_LABELS = { OWNER: "Owner", ADMIN: "Admin", STAFF: "Staff", COACH: "Coach" } as const;

function initials(name: string): string {
  const words = name.split(/[\s@._-]+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Signed-in shell: which facility you are acting for, who you are, and the sections available. */
export default async function SuiteLayout({ children }: { children: ReactNode }) {
  const session = await requireSuiteSession();
  const facility = session.active;
  const workspace = WORKSPACES[facility.kind];
  const isDemo = facility.id.startsWith("demo_");

  return (
    <SuiteShell
      items={suiteNavFor(facility.role, facility.kind)}
      business={
        <>
          <div className="min-w-0 max-w-[min(100%,20rem)]">
            {session.facilities.length > 1 ? (
              <FacilitySwitcher
                activeId={facility.id}
                facilities={session.facilities.map((f) => ({ id: f.id, name: f.name }))}
              />
            ) : (
              <p className="truncate px-2 text-[0.9375rem] font-semibold">{facility.name}</p>
            )}
          </div>
          <div className="hidden shrink-0 items-center gap-1.5 md:flex">
            <Badge>{workspace.product}</Badge>
            <Badge>{facility.plan === "PRO" ? "Pro plan" : "Free plan"}</Badge>
            {isDemo && <Badge tone="warning">Demo with sample data</Badge>}
          </div>
        </>
      }
      account={
        <>
          <ThemeToggle />
          <div className="hidden items-center gap-2.5 border-l border-border pl-3 sm:flex">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background"
            >
              {initials(session.displayName)}
            </span>
            <div className="hidden max-w-40 text-[0.8125rem] leading-tight lg:block">
              <p className="truncate font-semibold">{session.displayName}</p>
              <p className="text-muted-foreground">{ROLE_LABELS[facility.role]}</p>
            </div>
          </div>
          <form action={signOut} className="flex">
            <button type="submit" title="Sign out" className={iconButtonClasses}>
              <LogOut size={18} aria-hidden />
              <span className="sr-only">Sign out</span>
            </button>
          </form>
        </>
      }
      navFooter={
        <div className="text-[0.8125rem] leading-snug">
          <p className="truncate font-semibold">{facility.name}</p>
          <p className="truncate text-muted-foreground">
            {workspace.product} · {workspace.category} · {facility.plan === "PRO" ? "Pro" : "Free"} plan
            {isDemo && " · Demo"}
          </p>
          <p className="mt-1 truncate text-muted-foreground sm:hidden">
            {session.displayName} · {ROLE_LABELS[facility.role]}
          </p>
        </div>
      }
    >
      {children}
    </SuiteShell>
  );
}
