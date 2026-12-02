import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftRight, LogOut } from "lucide-react";
import { WORKSPACES } from "sodia-core";
import { SuiteShell } from "../../components/shell/SuiteShell";
import { ThemeToggle } from "../../components/shell/ThemeToggle";
import { Badge } from "../../components/ui/badge";
import { iconButtonClasses } from "../../components/ui/button";
import { requireSuiteSession } from "../../lib/active-facility";
import { suiteNavFor } from "../../lib/nav";
import { cn } from "../../lib/utils";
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
          {/* The bar says where you are. Changing business is occasional, so it lives in Settings. */}
          <p className="min-w-0 truncate pl-1 text-[0.9375rem] font-semibold lg:pl-0">{facility.name}</p>
          {session.facilities.length > 1 && (
            <Link
              href="/settings#businesses"
              title="Switch business"
              className={cn(
                iconButtonClasses,
                "-ml-1.5 sm:ml-0 sm:h-8 sm:w-auto sm:gap-1.5 sm:border sm:border-border sm:px-2.5 sm:text-[0.8125rem] sm:font-semibold sm:pointer-coarse:h-10",
              )}
            >
              <ArrowLeftRight size={16} aria-hidden />
              <span className="sr-only sm:not-sr-only">Switch business</span>
            </Link>
          )}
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
