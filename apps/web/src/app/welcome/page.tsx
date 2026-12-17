import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "../../components/shell/BrandMark";
import { getSuiteSession } from "../../lib/active-facility";
import { signOut } from "../actions/auth";
import { reopenBusiness } from "../actions/facility";
import { BusinessAction } from "../(suite)/settings/BusinessActions";
import { CreateFacilityForm } from "./CreateFacilityForm";
import { StaffInvitations } from "../../components/team/StaffInvitations";
import { loadMyInvitations } from "../../lib/data/invitations";

export const metadata = { title: "Open a business" };
export const dynamic = "force-dynamic";

/** First run: the account is signed in but does not staff any facility yet. */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const session = await getSuiteSession();
  if (!session) redirect("/login");
  // Someone who already runs a business comes here on purpose to open another one.
  const adding = Boolean(session.active) && (await searchParams).new === "1";
  if (session.active && !adding) redirect("/");
  const invitations = await loadMyInvitations();

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl">
        <BrandMark size="lg" tagline className="mb-8" />
        <div className="mb-5">
          <StaffInvitations invitations={invitations} />
        </div>
        <section className="rounded-3xl border border-border bg-card p-7 shadow-sm sm:p-9">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            {adding ? "Another business" : "Step 1 of 2"}
          </p>
          <h1 className="mt-1 text-3xl">Open your business profile</h1>
          <p className="mt-2 mb-7 text-muted-foreground">
            Signed in as {session.email ?? session.displayName}. Choose what you run. Each kind of business gets its own
            workspace, built around how it works. If your gym or club already uses GetPhysical, its owner needs to give
            your account access instead.
          </p>
          <CreateFacilityForm />
        </section>
        {session.closedFacilities.some((business) => business.role === "OWNER") && (
          <section className="mt-5 rounded-3xl border border-border bg-card p-6">
            <h2 className="font-semibold">Businesses you closed</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Every record was kept. Reopening makes the business findable again; switch your plans back on to sell.
            </p>
            <ul className="grid gap-2">
              {session.closedFacilities
                .filter((business) => business.role === "OWNER")
                .map((business) => (
                  <li key={business.id} className="flex flex-wrap items-center justify-between gap-3">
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
