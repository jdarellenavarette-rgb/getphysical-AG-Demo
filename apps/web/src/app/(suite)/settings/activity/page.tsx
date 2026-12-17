import Link from "next/link";
import { ArrowLeft, History } from "lucide-react";
import { z } from "zod";
import { Card, CardContent } from "../../../../components/ui/card";
import { EmptyState, Notice, PageHeader } from "../../../../components/ui/states";
import { canManageFacility, requireSection } from "../../../../lib/active-facility";
import { activityHeadline, activityLines } from "../../../../lib/activity";
import { ACTIVITY_PAGE_SIZE, loadActivity } from "../../../../lib/data/activity";
import { formatDateTime } from "../../../../lib/format";

export const metadata = { title: "Team activity" };

const beforeSchema = z.coerce.number().int().positive();

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  const session = await requireSection("settings");
  const facility = session.active;
  const back = (
    <Link
      href="/settings"
      className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Back to Settings
    </Link>
  );

  if (!canManageFacility(facility.role)) {
    return (
      <>
        <PageHeader title="Team activity" description={`What the team has changed at ${facility.name}.`} />
        <Notice tone="warning">Only the owner or an admin can read the activity log.</Notice>
        <div className="mt-4">{back}</div>
      </>
    );
  }

  const before = beforeSchema.safeParse((await searchParams).before);
  const entries = await loadActivity(facility.id, before.success ? before.data : undefined);
  const last = entries.at(-1);

  return (
    <>
      <PageHeader
        title="Team activity"
        description={`Who changed what at ${facility.name}. Entries are written automatically and cannot be edited or deleted.`}
      />
      <div className="mb-4">{back}</div>
      {entries.length === 0 ? (
        <EmptyState
          icon={History}
          title={before.success ? "No older entries" : "Nothing logged yet"}
          description="Changes your team makes to plans, prices, members, passes, payments and the team itself show up here."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ol className="divide-y divide-border">
              {entries.map((entry) => {
                const lines = activityLines(entry);
                return (
                  <li key={entry.id} className="grid gap-1 px-5 py-4 sm:grid-cols-[11rem_1fr] sm:gap-4">
                    <div className="text-sm text-muted-foreground">
                      <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
                      <span className="block font-semibold text-foreground">{entry.actor}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {activityHeadline(entry)}
                        {entry.label && <span className="font-normal text-muted-foreground"> · {entry.label}</span>}
                      </p>
                      {lines.length > 0 && (
                        <ul className="mt-1 grid gap-0.5 text-sm text-muted-foreground">
                          {lines.map((line) => (
                            <li key={line} className="break-words">
                              {line}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      )}
      <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
        {before.success && (
          <Link href="/settings/activity" className="underline underline-offset-4">
            Newest entries
          </Link>
        )}
        {last && entries.length === ACTIVITY_PAGE_SIZE && (
          <Link href={`/settings/activity?before=${last.id}`} className="underline underline-offset-4">
            Older entries
          </Link>
        )}
      </div>
    </>
  );
}
