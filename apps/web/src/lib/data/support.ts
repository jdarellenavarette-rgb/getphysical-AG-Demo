import "server-only";
import { z } from "zod";
import {
  contentReportRowSchema,
  problemReportRowSchema,
  type ContentReportRow,
  type ProblemReportRow,
  type ProblemStatus,
} from "sodia-core";
import { createServerSupabase } from "../supabase/server";

export const REPORTS_PAGE_SIZE = 50;

/** Whether the signed-in person is on the GetPhysical team. */
export async function isPlatformAdmin(): Promise<boolean> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("is_platform_admin");
  return !error && data === true;
}

/** The GetPhysical team's report inbox, newest first. Throws when it can't be read, for the error page. */
export async function loadProblemReports(status: ProblemStatus | null, before?: number): Promise<ProblemReportRow[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("problem_report_inbox", {
    ...(status ? { p_status: status } : {}),
    ...(before ? { p_before: before } : {}),
    p_limit: REPORTS_PAGE_SIZE,
  });
  if (error) throw new Error("Couldn't load the reports.");
  return z.array(problemReportRowSchema).parse(data ?? []);
}

/** Reported posts, stories, comments, messages and people, newest first. Throws when they can't be read. */
export async function loadContentReports(status: ProblemStatus | null, before?: number): Promise<ContentReportRow[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("content_report_inbox", {
    ...(status ? { p_status: status } : {}),
    ...(before ? { p_before: before } : {}),
    p_limit: REPORTS_PAGE_SIZE,
  });
  if (error) throw new Error("Couldn't load the reports.");
  return z.array(contentReportRowSchema).parse(data ?? []);
}
