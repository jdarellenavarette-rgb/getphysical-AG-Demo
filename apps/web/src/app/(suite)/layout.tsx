import type { ReactNode } from "react";
import { Inbox, BadgeCheck, Flag, LifeBuoy, LogOut } from "lucide-react";
import { WORKSPACES } from "sodia-core";
import { cookies } from "next/headers";
import Link from "next/link";
import { SuiteNav } from "../../components/shell/SuiteNav";
import { SuiteTour } from "../../components/shell/SuiteTour";
import { ThemeToggle } from "../../components/shell/ThemeToggle";
import { Button } from "../../components/ui/button";
import { requireSuiteSession } from "../../lib/active-facility";
import { isPlatformAdmin } from "../../lib/data/support";
import { suiteNavFor } from "../../lib/nav";
import { TOUR_SEEN_COOKIE, tourStepsFor } from "../../lib/tour";
import { signOut } from "../actions/auth";

export const dynamic = "force-dynamic";

const ROLE_LABELS = { OWNER: "Owner", ADMIN: "Admin", STAFF: "Staff", COACH: "Coach" } as const;

/** Signed-in shell: which facility you are acting for, who you are, and the sections available. */
export default async function SuiteLayout({ children }: { children: ReactNode }) {
  const session = await requireSuiteSession();
  const facility = session.active;
  const navItems = suiteNavFor(facility.role, facility.kind);
  const [tourSeen, platformAdmin] = await Promise.all([
    cookies().then((jar) => jar.has(TOUR_SEEN_COOKIE)),
    isPlatformAdmin(),
  ]);

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
      <SuiteNav items={navItems} />
      <SuiteTour steps={tourStepsFor(navItems, WORKSPACES[facility.kind].product)} autoStart={!tourSeen} />
      <div className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-card/85 px-4 py-3 backdrop-blur lg:sticky lg:top-0 lg:z-10 lg:px-10">
          <div className="min-w-0">
            <p className="flex min-w-0 flex-wrap items-baseline gap-x-3">
              <span className="truncate text-base font-bold">{facility.name}</span>
              {session.facilities.length > 1 && (
                <Link
                  href="/settings#businesses"
                  className="text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Switch business
                </Link>
              )}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {WORKSPACES[facility.kind].product} · {WORKSPACES[facility.kind].category} ·{" "}
              {facility.plan === "PRO" ? "Pro plan" : "Free plan"}
              {facility.id.startsWith("demo_") && " · Demo with sample data"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {platformAdmin && (
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
              >
                <Inbox size={16} aria-hidden />
                Reports
              </Link>
            )}
            {platformAdmin && (
              <Link
                href="/admin/content-reports"
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
              >
                <Flag size={16} aria-hidden />
                Reported content
              </Link>
            )}
            {platformAdmin && (
              <Link
                href="/admin/plans"
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
              >
                <BadgeCheck size={16} aria-hidden />
                Plans
              </Link>
            )}
            <Link
              href="/report"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              <LifeBuoy size={16} aria-hidden />
              Report a problem
            </Link>
            <div className="text-right text-sm leading-tight">
              <p className="font-semibold">{session.displayName}</p>
              <p className="text-muted-foreground">{ROLE_LABELS[facility.role]}</p>
            </div>
            <ThemeToggle />
            <form action={signOut}>
              <Button type="submit" variant="secondary" size="sm">
                <LogOut size={16} aria-hidden />
                Sign out
              </Button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
