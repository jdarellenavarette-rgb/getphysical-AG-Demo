import Link from "next/link";
import { notFound } from "next/navigation";
import { Inbox } from "lucide-react";
import { z } from "zod";
import { PROBLEM_STATUSES, problemTopicLabel, type ProblemReportRow, type ProblemStatus } from "sodia-core";
import { Badge } from "../../../../components/ui/badge";
import { Card, CardContent } from "../../../../components/ui/card";
import { ActionButton } from "../../../../components/ui/action-button";
import { EmptyState, PageHeader } from "../../../../components/ui/states";
import { requireSuiteSession } from "../../../../lib/active-facility";
import { isPlatformAdmin, loadProblemReports, REPORTS_PAGE_SIZE } from "../../../../lib/data/support";
import { formatDateTime } from "../../../../lib/format";
import { cn } from "../../../../lib/utils";
import { setProblemReportStatus } from "../../../actions/support";

export const metadata = { title: "Problem reports" };

const FILTERS: { value: ProblemStatus | null; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "SEEN", label: "Seen" },
  { value: "RESOLVED", label: "Resolved" },
  { value: null, label: "All" },
];
const STATUS_TONE = { NEW: "warning", SEEN: "neutral", RESOLVED: "success" } as const;
const STATUS_LABEL = { NEW: "New", SEEN: "Seen", RESOLVED: "Resolved" } as const;

const querySchema = z.object({
  status: z.enum([...PROBLEM_STATUSES, "ALL"]).catch("NEW"),
  before: z.coerce.number().int().positive().optional().catch(undefined),
});

function hrefFor(status: ProblemStatus | null, before?: number): string {
  const params = new URLSearchParams({ status: status ?? "ALL" });
  if (before) params.set("before", String(before));
  return `/admin/reports?${params.toString()}`;
}

function ReportCard({ report }: { report: ProblemReportRow }) {
  const context = Object.entries(report.context)
    .filter(([, value]) => typeof value === "string")
    .map(([key, value]) => `${key.replace("_", " ")}: ${String(value)}`);
  return (
    <li className="grid gap-2 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={STATUS_TONE[report.status]}>{STATUS_LABEL[report.status]}</Badge>
        <span className="font-semibold">{problemTopicLabel(report.topic)}</span>
        <span className="text-sm text-muted-foreground">
          · {report.source === "APP" ? "From the app" : "From the Business Suite"} ·{" "}
          <time dateTime={report.created_at}>{formatDateTime(report.created_at)}</time>
        </span>
      </div>
      <p className="whitespace-pre-wrap break-words">{report.message}</p>
      <p className="text-sm text-muted-foreground">
        {report.reporter_name}
        {report.reporter_username ? ` (@${report.reporter_username})` : ""}
        {report.facility_name ? ` · about ${report.facility_name}` : ""}
        {" · "}
        {report.reporter_email ? (
          <a href={`mailto:${report.reporter_email}`} className="underline underline-offset-4">
            {report.reporter_email}
          </a>
        ) : (
          "asked not to be contacted"
        )}
        {context.length > 0 ? ` · ${context.join(", ")}` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        {report.status !== "SEEN" && (
          <ActionButton action={setProblemReportStatus.bind(null, report.id, "SEEN")} pendingLabel="Saving…">
            Mark seen
          </ActionButton>
        )}
        {report.status !== "RESOLVED" && (
          <ActionButton action={setProblemReportStatus.bind(null, report.id, "RESOLVED")} pendingLabel="Saving…">
            Mark resolved
          </ActionButton>
        )}
        {report.status !== "NEW" && (
          <ActionButton
            action={setProblemReportStatus.bind(null, report.id, "NEW")}
            pendingLabel="Saving…"
            variant="ghost"
          >
            Back to new
          </ActionButton>
        )}
      </div>
    </li>
  );
}

/** What members and business teams have reported, for the GetPhysical team only. */
export default async function ProblemReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; before?: string }>;
}) {
  await requireSuiteSession();
  // Anyone else gets a plain "not found": the page does not admit it exists.
  if (!(await isPlatformAdmin())) notFound();
  const query = querySchema.parse(await searchParams);
  const status = query.status === "ALL" ? null : query.status;
  const reports = await loadProblemReports(status, query.before);
  const last = reports.at(-1);

  return (
    <>
      <PageHeader
        title="Problem reports"
        description="What members and business teams have sent to GetPhysical. Only the GetPhysical team sees this page."
      />
      <nav aria-label="Filter reports" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.label}
            href={hrefFor(filter.value)}
            aria-current={filter.value === status ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold",
              filter.value === status ? "border-foreground bg-foreground text-background" : "border-border",
            )}
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      {reports.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={query.before ? "No older reports" : status === "NEW" ? "Nothing new" : "No reports here"}
          description="Reports sent from the app and the Business Suite show up here, newest first."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ol className="divide-y divide-border">
              {reports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
      {reports.length === REPORTS_PAGE_SIZE && last && (
        <div className="mt-4">
          <Link href={hrefFor(status, last.id)} className="text-sm font-semibold underline underline-offset-4">
            Older reports
          </Link>
        </div>
      )}
    </>
  );
}
