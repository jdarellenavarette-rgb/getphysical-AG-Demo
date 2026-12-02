import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "../../components/shell/BrandMark";
import { getSuiteSession } from "../../lib/active-facility";
import { signOut } from "../actions/auth";
import { reopenBusiness } from "../actions/facility";
import { BusinessAction } from "../(suite)/settings/BusinessActions";
import { createServerSupabase } from "../../lib/supabase/server";
import { CreateFacilityForm } from "./CreateFacilityForm";
import { DemoVenueButton } from "./DemoVenueButton";

export const metadata = { title: "Open a business" };
export const dynamic = "force-dynamic";

/** First run: the account is signed in but does not staff any facility yet. */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const session = await getSuiteSession();
  if (!session) redirect("/login");
  // Someone who already runs a business comes here on purpose to open another one.
  const adding = Boolean(session.active) && (await searchParams).new === "1";
  if (session.active && !adding) redirect("/");
  const { data: mode } = await (await createServerSupabase()).rpc("payments_mode");
  const demoAvailable = mode === "sandbox";

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-xl">
        <BrandMark size="lg" tagline className="mb-8" />
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-8">
          <p className="text-xs font-semibold tracking-[0.08em] text-primary uppercase">
            {adding ? "Another business" : "Step 1 of 2"}
          </p>
          <h1 className="mt-1 text-2xl sm:text-[1.75rem]">Open your business profile</h1>
          <p className="mt-2 mb-6 text-pretty text-muted-foreground">
            Signed in as {session.email ?? session.displayName}. Choose what you run. Each kind of business gets its own
            workspace, built around how it works. If your gym or club already uses GetPhysical, its owner needs to give
            your account access instead.
          </p>
          <CreateFacilityForm />
        </section>
        {session.closedFacilities.some((business) => business.role === "OWNER") && (
          <section className="mt-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:px-8">
            <h2 className="font-semibold">Businesses you closed</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Every record was kept. Reopening makes the business findable again; switch your plans back on to sell.
            </p>
            <ul className="grid grid-cols-1 gap-2">
              {session.closedFacilities
                .filter((business) => business.role === "OWNER")
                .map((business) => (
                  <li
                    key={business.id}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-border px-3 py-2.5"
                  >
                    <span className="min-w-0 truncate font-semibold">{business.name}</span>
                    <BusinessAction
                      action={reopenBusiness.bind(null, business.id)}
                      label="Reopen"
                      pendingLabel="Reopening…"
                      question={`Reopen ${business.name}?`}
                      yes="Yes, reopen"
                      variant="secondary"
                    />
                  </li>
                ))}
            </ul>
          </section>
        )}
        {demoAvailable && !adding && (
          <section className="mt-4 rounded-2xl border border-dashed border-input/70 p-5 sm:px-8">
            <h2 className="font-semibold">Just looking around?</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Open four demo businesses, one per workspace: a gym, a sports club, a coaching business and an event
              organizer. Nothing in them is real, and payments run in test mode.
            </p>
            <DemoVenueButton />
          </section>
        )}
        {adding && (
          <p className="mt-5 text-center text-sm">
            <Link
              href="/"
              className="font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Back to {session.active?.name}
            </Link>
          </p>
        )}
        <form action={signOut} className="mt-5 text-center">
          <button
            type="submit"
            className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
