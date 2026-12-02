import Link from "next/link";
import { WORKSPACES } from "sodia-core";
import { LEGAL_DOCUMENTS } from "../../../lib/legal/documents";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { PageHeader } from "../../../components/ui/states";
import { canManageFacility, requireSection } from "../../../lib/active-facility";
import { loadTeam } from "../../../lib/data/team";
import { loadVenueProfile } from "../../../lib/data/venue";
import { createServerSupabase } from "../../../lib/supabase/server";
import { DemoVenueButton } from "../../welcome/DemoVenueButton";
import { Disclosure } from "../../../components/ui/disclosure";
import { closeBusiness, leaveBusiness, removeDemoWorkspaces, reopenBusiness } from "../../actions/facility";
import { BusinessAction } from "./BusinessActions";
import { BusinessList, type BusinessRow } from "./BusinessList";
import { TeamCard } from "./TeamCard";
import { VenueProfileForm } from "./VenueProfileForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await requireSection("settings");
  const facility = session.active;
  const [venue, team, { data: mode }] = await Promise.all([
    loadVenueProfile(facility.id),
    loadTeam(facility.id),
    (await createServerSupabase()).rpc("payments_mode"),
  ]);
  const isDemo = facility.id.startsWith("demo_");
  const toRow = (business: (typeof session.facilities)[number]): BusinessRow => ({
    id: business.id,
    name: business.name,
    workspace: `${WORKSPACES[business.kind].product} · ${WORKSPACES[business.kind].category}`,
    role: business.role.charAt(0) + business.role.slice(1).toLowerCase(),
  });
  const real = session.facilities.filter((business) => !business.id.startsWith("demo_")).map(toRow);
  const demos = session.facilities.filter((business) => business.id.startsWith("demo_")).map(toRow);
  const facts = [
    {
      label: "Type",
      value: `${WORKSPACES[facility.kind].product} · ${WORKSPACES[facility.kind].category}`,
    },
    { label: "Plan", value: facility.plan === "PRO" ? "Pro" : "Free" },
    { label: "Signed in as", value: session.email ?? session.displayName },
    { label: "Your role here", value: facility.role.charAt(0) + facility.role.slice(1).toLowerCase() },
  ];

  return (
    <>
      <PageHeader title="Settings" description="Your business details, your team, and your account here." />
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="grid gap-6 lg:col-span-2">
          <Card id="businesses" className="scroll-mt-28">
            <CardHeader>
              <CardTitle>Your businesses</CardTitle>
              <Link href="/welcome?new=1" className="text-sm font-semibold underline underline-offset-4">
                Open another business
              </Link>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4">
              {real.length > 0 ? (
                <BusinessList businesses={real} activeId={facility.id} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  You have not opened a business of your own yet. You are looking at a demo.
                </p>
              )}
              {demos.length > 0 &&
                (isDemo || real.length === 0 ? (
                  <div className="grid grid-cols-1 gap-2">
                    <p className="text-sm font-semibold">Demo workspaces</p>
                    <BusinessList businesses={demos} activeId={facility.id} />
                  </div>
                ) : (
                  <Disclosure label={`Show demo workspaces (${demos.length})`}>
                    <BusinessList businesses={demos} activeId={facility.id} />
                  </Disclosure>
                ))}
              {demos.length > 0 && (
                <div className="grid grid-cols-1 justify-items-start gap-2">
                  <p className="text-sm text-muted-foreground">
                    Demo workspaces hold sample data only. Nothing you do in them reaches a real customer.
                  </p>
                  <BusinessAction
                    action={removeDemoWorkspaces}
                    label="Remove the demo workspaces"
                    pendingLabel="Removing…"
                    question="Remove all demo workspaces from your account? You can open the demo again later."
                    yes="Yes, remove them"
                  />
                </div>
              )}
              {session.closedFacilities.length > 0 && (
                <div className="grid grid-cols-1 gap-2 border-t border-border pt-4">
                  <p className="text-sm font-semibold">Closed businesses</p>
                  <ul className="grid grid-cols-1 gap-2">
                    {session.closedFacilities.map((business) => (
                      <li
                        key={business.id}
                        className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-border px-3 py-2.5"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{business.name}</span>
                          <span className="block text-[0.8125rem] text-pretty text-muted-foreground">
                            Closed. Not shown in the app and not selling; every record is kept.
                          </span>
                        </span>
                        {business.role === "OWNER" && (
                          <BusinessAction
                            action={reopenBusiness.bind(null, business.id)}
                            label="Reopen"
                            pendingLabel="Reopening…"
                            question={`Reopen ${business.name}?`}
                            yes="Yes, reopen"
                            variant="secondary"
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!isDemo && (
                <div className="grid grid-cols-1 justify-items-start gap-2 border-t border-border pt-4">
                  <p className="text-sm font-semibold">{facility.name}</p>
                  {facility.role === "OWNER" ? (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Closing takes the business out of the app and stops it selling. Members, bookings, payments and
                        messages are all kept, and you can reopen it from this page.
                      </p>
                      <BusinessAction
                        action={closeBusiness}
                        label="Close this business"
                        pendingLabel="Closing…"
                        question={`Close ${facility.name}? It stops selling and is no longer found in the app.`}
                        yes="Yes, close it"
                      />
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Leaving takes away your access to this business. An owner or admin can add you back.
                      </p>
                      <BusinessAction
                        action={leaveBusiness}
                        label="Leave this business"
                        pendingLabel="Leaving…"
                        question={`Leave ${facility.name}? You lose access straight away.`}
                        yes="Yes, leave"
                      />
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Business profile</CardTitle>
            </CardHeader>
            <CardContent>
              <VenueProfileForm
                key={facility.id}
                venue={venue}
                canEdit={canManageFacility(facility.role)}
                showCourtPrice={facility.registryType === "COMMUNITY"}
              />
            </CardContent>
          </Card>
          <TeamCard
            team={team}
            canManage={canManageFacility(facility.role)}
            isOwner={facility.role === "OWNER"}
            currentUserId={session.userId}
          />
        </div>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-muted-foreground">{fact.label}</dt>
                  <dd className="font-semibold">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              Business type and plan can&apos;t be changed here. Photos aren&apos;t editable in the suite yet.
            </p>
            <p className="mt-4 text-sm">
              <Link href="/welcome?new=1" className="font-semibold underline underline-offset-4">
                Open another business
              </Link>
              <span className="text-muted-foreground">
                {" "}
                — a second location, or a different kind of business. Each one has its own workspace.
              </span>
            </p>
            <div className="mt-5 border-t border-border pt-5">
              <p className="mb-2 text-sm font-semibold">Terms and policies</p>
              <ul className="grid gap-1.5 text-sm">
                {LEGAL_DOCUMENTS.map((document) => (
                  <li key={document.slug}>
                    <Link href={`/legal/${document.slug}`} className="underline underline-offset-4">
                      {document.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {mode === "sandbox" && !isDemo && (
              <div className="mt-5 border-t border-border pt-5">
                <p className="mb-3 text-sm text-muted-foreground">
                  Want to see the suite with data in it? Open a demo gym with sample members, check-ins and sales.
                </p>
                <DemoVenueButton label="Open a demo venue" />
              </div>
            )}
            {isDemo && (
              <p className="mt-5 border-t border-border pt-5 text-sm text-muted-foreground">
                This is a demo business. Everything in it is sample data, and payments run in test mode. Switch between
                the demo workspaces under Your businesses.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
