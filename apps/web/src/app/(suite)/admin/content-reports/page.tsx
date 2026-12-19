import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag } from "lucide-react";
import { z } from "zod";
import {
  PROBLEM_STATUSES,
  canTakeDown,
  reportKindLabel,
  reportReasonLabel,
  type ContentReportRow,
  type ProblemStatus,
} from "sodia-core";
import { Badge } from "../../../../components/ui/badge";
import { Card, CardContent } from "../../../../components/ui/card";
import { ActionButton } from "../../../../components/ui/action-button";
import { EmptyState, PageHeader } from "../../../../components/ui/states";
import { requireSuiteSession } from "../../../../lib/active-facility";
import { isPlatformAdmin, loadContentReports, REPORTS_PAGE_SIZE } from "../../../../lib/data/support";
import { formatDateTime } from "../../../../lib/format";
import { cn } from "../../../../lib/utils";
import { setContentReportStatus, takeDownReportedContent } from "../../../actions/moderation";

export const metadata = { title: "Reported content" };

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
  return `/admin/content-reports?${params.toString()}`;
}

function ReportCard({ report }: { report: ContentReportRow }) {
  const media = report.snapshot_media?.startsWith("https://") ? report.snapshot_media : null;
  return (
    <li className="grid gap-2 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={STATUS_TONE[report.status]}>{STATUS_LABEL[report.status]}</Badge>
        <span className="font-semibold">
          {reportKindLabel(report.target_kind)} · {reportReasonLabel(report.reason)}
        </span>
        <span className="text-sm text-muted-foreground">
          · <time dateTime={report.created_at}>{formatDateTime(report.created_at)}</time>
          {report.reports_on_target > 1 ? ` · reported ${report.reports_on_target} times` : ""}
        </span>
        {report.taken_down_at ? <Badge tone="success">Taken down</Badge> : null}
        {!report.taken_down_at && !report.still_there ? <Badge tone="neutral">No longer there</Badge> : null}
      </div>
      <p className="text-sm">
        By{" "}
        <span className="font-semibold">
          {report.target_user_name}
          {report.target_user_username ? ` (@${report.target_user_username})` : ""}
        </span>
        , reported by {report.reporter_name}
      </p>
      {report.snapshot ? (
        <blockquote className="whitespace-pre-wrap break-words border-l-2 border-border pl-3">
          {report.snapshot}
        </blockquote>
      ) : null}
      {media ? (
        <a href={media} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
          Open the photo or video
        </a>
      ) : report.snapshot_media ? (
        <p className="text-sm text-muted-foreground">Sent with a file (kept private in the chat).</p>
      ) : null}
      {report.details ? <p className="text-sm text-muted-foreground">Reporter&apos;s note: {report.details}</p> : null}
      <div className="flex flex-wrap gap-2">
        {canTakeDown(report.target_kind) && report.still_there && (
          <ActionButton
            action={takeDownReportedContent.bind(null, report.id)}
            pendingLabel="Taking down…"
            confirm={{ question: "Remove it for everyone? This can't be undone.", yes: "Take down" }}
          >
            Take down
          </ActionButton>
        )}
        {report.status !== "SEEN" && (
          <ActionButton action={setContentReportStatus.bind(null, report.id, "SEEN")} pendingLabel="Saving…">
            Mark seen
          </ActionButton>
        )}
        {report.status !== "RESOLVED" && (
          <ActionButton action={setContentReportStatus.bind(null, report.id, "RESOLVED")} pendingLabel="Saving…">
            Mark resolved
          </ActionButton>
        )}
        {report.status !== "NEW" && (
          <ActionButton
            action={setContentReportStatus.bind(null, report.id, "NEW")}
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

/** Posts, stories, comments, messages and people that members reported, for the GetPhysical team only. */
export default async function ContentReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; before?: string }>;
}) {
  await requireSuiteSession();
  // Anyone else gets a plain "not found": the page does not admit it exists.
  if (!(await isPlatformAdmin())) notFound();
  const query = querySchema.parse(await searchParams);
  const status = query.status === "ALL" ? null : query.status;
  const reports = await loadContentReports(status, query.before);
  const last = reports.at(-1);

  return (
    <>
      <PageHeader
        title="Reported content"
        description="What members reported in the app. Review new reports within 24 hours: take down posts, stories and comments that break the rules. Only the GetPhysical team sees this page."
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
          icon={Flag}
          title={query.before ? "No older reports" : status === "NEW" ? "Nothing new" : "No reports here"}
          description="When members report a post, story, comment, message or profile, it shows up here, newest first."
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
