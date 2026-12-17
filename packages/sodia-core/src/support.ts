import { z } from "zod";

/** "Report a problem": what members and business teams can tell the GetPhysical team about. */
export const PROBLEM_TOPICS = [
  { value: "BUG", label: "Something isn't working" },
  { value: "ACCOUNT", label: "My account or sign-in" },
  { value: "BUSINESS", label: "A business or a booking" },
  { value: "PAYMENT", label: "Payments or payouts" },
  { value: "IDEA", label: "An idea or a request" },
  { value: "OTHER", label: "Something else" },
] as const;

export type ProblemTopic = (typeof PROBLEM_TOPICS)[number]["value"];

export const problemTopicSchema = z.enum(["BUG", "ACCOUNT", "BUSINESS", "PAYMENT", "IDEA", "OTHER"], {
  message: "Choose what it's about",
});

/** What a person sends. The database checks the same limits. */
export const problemReportInputSchema = z.object({
  topic: problemTopicSchema,
  message: z
    .string()
    .trim()
    .min(5, "Tell us a little more: at least a few words")
    .max(2000, "Keep it under 2,000 characters"),
  mayContact: z.boolean(),
});
export type ProblemReportInput = z.infer<typeof problemReportInputSchema>;

export const PROBLEM_STATUSES = ["NEW", "SEEN", "RESOLVED"] as const;
export type ProblemStatus = (typeof PROBLEM_STATUSES)[number];

/** One row of `problem_report_inbox(...)`, read by the GetPhysical team. */
export const problemReportRowSchema = z.object({
  id: z.number().int(),
  created_at: z.string(),
  source: z.enum(["APP", "SUITE"]),
  topic: problemTopicSchema,
  message: z.string(),
  status: z.enum(PROBLEM_STATUSES),
  context: z.record(z.string(), z.unknown()),
  facility_id: z.string().nullable(),
  facility_name: z.string().nullable(),
  reporter_name: z.string(),
  reporter_username: z.string().nullable(),
  reporter_email: z.string().nullable(),
  handled_at: z.string().nullable(),
});
export type ProblemReportRow = z.infer<typeof problemReportRowSchema>;

export function problemTopicLabel(topic: ProblemTopic): string {
  return PROBLEM_TOPICS.find((t) => t.value === topic)?.label ?? "Something else";
}
