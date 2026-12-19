import { z } from "zod";
import { PROBLEM_STATUSES } from "./support";

/** What a member can report: a person, or something they posted or sent. */
export const REPORT_KINDS = ["USER", "POST", "STORY", "COMMENT", "MESSAGE"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/** Why, as the member picks it. */
export const REPORT_REASONS = [
  { value: "SPAM", label: "Spam" },
  { value: "HARASSMENT", label: "Harassment or bullying" },
  { value: "HATE", label: "Hate speech or symbols" },
  { value: "NUDITY", label: "Nudity or sexual content" },
  { value: "VIOLENCE", label: "Violence or threats" },
  { value: "SELF_HARM", label: "Suicide or self-harm" },
  { value: "SCAM", label: "Scam or fraud" },
  { value: "IMPERSONATION", label: "Pretending to be someone" },
  { value: "OTHER", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];
const reasonValues = REPORT_REASONS.map((r) => r.value) as [ReportReason, ...ReportReason[]];

export const REPORT_DETAILS_MAX = 1000;

export function reportReasonLabel(reason: string): string {
  return REPORT_REASONS.find((r) => r.value === reason)?.label ?? "Something else";
}

export function reportKindLabel(kind: ReportKind): string {
  return { USER: "Profile", POST: "Post", STORY: "Story", COMMENT: "Comment", MESSAGE: "Message" }[kind];
}

/** What a report form sends. */
export const contentReportInputSchema = z.object({
  kind: z.enum(REPORT_KINDS),
  targetId: z.string().uuid(),
  reason: z.enum(reasonValues),
  details: z.string().trim().max(REPORT_DETAILS_MAX, `Keep it under ${REPORT_DETAILS_MAX} characters.`).optional(),
});
export type ContentReportInput = z.infer<typeof contentReportInputSchema>;

/** One row of `content_report_inbox(...)`, read by the GetPhysical team. */
export const contentReportRowSchema = z.object({
  id: z.number().int(),
  created_at: z.string(),
  target_kind: z.enum(REPORT_KINDS),
  target_id: z.string(),
  reason: z.enum(reasonValues),
  details: z.string().nullable(),
  snapshot: z.string().nullable(),
  snapshot_media: z.string().nullable(),
  status: z.enum(PROBLEM_STATUSES),
  taken_down_at: z.string().nullable(),
  still_there: z.boolean(),
  reports_on_target: z.number().int(),
  reporter_name: z.string(),
  target_user_id: z.string().nullable(),
  target_user_name: z.string(),
  target_user_username: z.string().nullable(),
  handled_at: z.string().nullable(),
});
export type ContentReportRow = z.infer<typeof contentReportRowSchema>;

/** Posts, stories and comments can be taken down by the team; people and messages cannot. */
export function canTakeDown(kind: ReportKind): boolean {
  return kind === "POST" || kind === "STORY" || kind === "COMMENT";
}
