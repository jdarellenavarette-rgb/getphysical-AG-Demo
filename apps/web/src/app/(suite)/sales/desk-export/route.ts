import { z } from "zod";
import { canManageFacility, requireSection } from "../../../../lib/active-facility";
import { readAllPages } from "../../../../lib/data/all-pages";
import { DESK_KIND_LABELS, DESK_METHOD_LABELS, type DeskKind, type DeskMethod } from "../../../../lib/data/desk";
import { loadTeam } from "../../../../lib/data/team";
import { createServerSupabase } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_DAYS = 366;
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00+08:00`)));

/** Quote a CSV cell; also neutralise values a spreadsheet would run as a formula. */
function cell(value: string | number | null): string {
  const text = value == null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/**
 * Download the business's desk payments between two dates (Philippine time, both included) as CSV,
 * for the accountant. Every entry, reversals included, so the total matches the desk record.
 */
export async function GET(request: Request) {
  const { active } = await requireSection("sales");
  if (!canManageFacility(active.role)) {
    return new Response("Only the owner or an admin can export desk payments.", { status: 403 });
  }
  const params = new URL(request.url).searchParams;
  const range = z.object({ from: day, to: day }).safeParse({ from: params.get("from"), to: params.get("to") });
  if (!range.success) return new Response("Choose a start and end date.", { status: 400 });
  const start = new Date(`${range.data.from}T00:00:00+08:00`);
  const end = new Date(`${range.data.to}T00:00:00+08:00`);
  end.setUTCDate(end.getUTCDate() + 1);
  const days = (end.getTime() - start.getTime()) / 86_400_000;
  if (days < 1 || days > MAX_DAYS)
    return new Response("Choose up to a year, with the end after the start.", { status: 400 });

  const supabase = await createServerSupabase();
  const [{ data, error }, team] = await Promise.all([
    readAllPages((from, to) =>
      supabase
        .from("desk_payments")
        .select("id, created_at, amount_php, method, kind, payer_name, note, reverses, taken_by")
        .eq("facility_id", active.id)
        .gte("created_at", start.toISOString())
        .lt("created_at", end.toISOString())
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    loadTeam(active.id),
  ]);
  if (error) return new Response("Couldn't read the desk payments. Please retry.", { status: 500 });
  const nameOf = new Map(team.map((member) => [member.userId, member.name]));

  const header = [
    "Entry",
    "Date and time",
    "Amount (PHP)",
    "Method",
    "For",
    "Paid by",
    "Note",
    "Reverses entry",
    "Taken by",
  ];
  const lines = data.map((row) =>
    [
      row.id,
      row.created_at,
      Number(row.amount_php).toFixed(2),
      DESK_METHOD_LABELS[row.method as DeskMethod] ?? row.method,
      DESK_KIND_LABELS[row.kind as DeskKind] ?? row.kind,
      row.payer_name,
      row.note,
      row.reverses,
      row.taken_by ? (nameOf.get(row.taken_by) ?? "Former team member") : null,
    ]
      .map(cell)
      .join(","),
  );
  const total = data.reduce((sum, row) => sum + Number(row.amount_php), 0);
  const csv = [header.map(cell).join(","), ...lines, ["Total", "", total.toFixed(2)].map(cell).join(",")].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="desk-payments-${range.data.from}-to-${range.data.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
