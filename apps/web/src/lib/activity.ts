import { formatDateTime, formatPeso } from "./format";

/** One entry of the team activity log, as the database returns it. */
export interface ActivityEntry {
  id: number;
  at: string;
  actor: string;
  subject: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  label: string | null;
  /** INSERT / DELETE: field → value. UPDATE: field → [before, after], or null when the value is not kept. */
  details: Record<string, unknown>;
}

const NOUNS: Record<string, string> = {
  facilities: "the business details",
  facility_staff: "a team member",
  facility_staff_invites: "a team invitation",
  facility_memberships: "a member",
  facility_imported_members: "an imported member record",
  facility_products: "a plan",
  facility_spaces: "a court or space",
  facility_automations: "an automatic message",
  facility_payout_accounts: "the payout account",
  class_sessions: "a class",
  class_bookings: "a class booking",
  space_bookings: "a court booking",
  events: "an event",
  passes: "a pass",
  desk_payments: "a desk payment",
  coach_packs: "a session pack",
  crm_broadcasts: "a message to members",
  business_posts: "a post",
};

const FIELDS: Record<string, string> = {
  name: "Name",
  title: "Title",
  full_name: "Name",
  label: "Label",
  role: "Role",
  status: "Status",
  email: "Email",
  kind: "Kind",
  method: "Paid by",
  pass_type: "Pass",
  price_php: "Price",
  rate_php: "Hourly rate",
  peak_rate_php: "Peak rate",
  amount_php: "Amount",
  entry_fee_php: "Entry fee",
  day_pass_price_php: "Day pass price",
  monthly_sub_price_php: "Monthly price",
  court_hourly_price_php: "Court price per hour",
  duration_days: "Days valid",
  sessions_total: "Sessions",
  capacity: "Capacity",
  max_capacity: "Capacity",
  starts_at: "Starts",
  ends_at: "Ends",
  valid_until: "Valid until",
  publish_at: "Publishes",
  expires_on: "Expires",
  is_active: "On sale",
  enabled: "Switched on",
  is_open: "Open",
  sells_passes: "Sells passes",
  sells_memberships: "Sells memberships",
  app_booking: "Booking from the app",
  membership_grace_days: "Grace days",
  peak_start_hour: "Peak starts",
  peak_end_hour: "Peak ends",
  booked_for: "Booked for",
  booked_name: "Booked for",
  payer_name: "Paid by",
  audience: "Sent to",
  recipient_count: "Recipients",
  hours: "Opening hours",
  address: "Address",
  category: "Category",
  sport: "Sport",
  instructor: "Instructor",
  closed_at: "Closed",
};

const ROLES: Record<string, string> = { OWNER: "Owner", ADMIN: "Admin", STAFF: "Front desk", COACH: "Coach" };

function fieldName(key: string): string {
  if (FIELDS[key]) return FIELDS[key];
  const words = key.replace(/_(php|id|at|url)$/, "").replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function show(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "none";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (key.endsWith("_php") && typeof value === "number") return formatPeso(value);
  if ((key.endsWith("_at") || key === "valid_until") && typeof value === "string") return formatDateTime(value);
  if (key === "role" && typeof value === "string") return ROLES[value] ?? value;
  if (typeof value === "string") {
    const text = /^[A-Z_]+$/.test(value) ? value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ") : value;
    return text.length > 80 ? `${text.slice(0, 79)}…` : text;
  }
  return String(value);
}

function changed(details: Record<string, unknown>, key: string): [unknown, unknown] | null {
  const pair = details[key];
  return Array.isArray(pair) && pair.length === 2 ? [pair[0], pair[1]] : null;
}

/** "Changed a plan", "Reversed a desk payment", and so on. */
export function activityHeadline(entry: ActivityEntry): string {
  const { subject, action, details } = entry;
  const noun = NOUNS[subject] ?? "a record";
  if (subject === "facility_staff" && action === "INSERT" && details.role === "OWNER") return "Opened the business";
  if (subject === "facilities" && action === "UPDATE") {
    const closed = changed(details, "closed_at");
    if (closed) return closed[1] ? "Closed the business" : "Reopened the business";
  }
  if (subject === "facility_staff_invites") {
    if (action === "INSERT") return details.email ? "Invited a teammate by email" : "Invited a teammate";
    if ("accepted_at" in details) return "Accepted a team invitation";
    if ("cancelled_at" in details) return "Withdrew or declined a team invitation";
  }
  if (subject === "facility_staff" && action === "INSERT") return "Joined the team";
  if (subject === "desk_payments" && action === "INSERT") {
    return details.reverses ? "Reversed a desk payment" : "Took a desk payment";
  }
  if (subject === "passes" && action === "INSERT") return "Gave a pass";
  if (subject === "crm_broadcasts" && action === "INSERT") return "Sent a message to members";
  const verb = action === "INSERT" ? "Added" : action === "UPDATE" ? "Changed" : "Removed";
  return `${verb} ${noun}`;
}

/** What changed, one short line per field. */
export function activityLines(entry: ActivityEntry): string[] {
  const keys = Object.keys(entry.details).filter((key) => key !== "reverses");
  if (entry.action === "UPDATE") {
    return keys.map((key) => {
      const pair = changed(entry.details, key);
      return pair ? `${fieldName(key)}: ${show(key, pair[0])} → ${show(key, pair[1])}` : `${fieldName(key)} changed`;
    });
  }
  const labelled = new Set(["name", "title", "full_name", "label", "booked_for", "booked_name"]);
  return keys
    .filter((key) => !labelled.has(key) && entry.details[key] !== entry.label)
    .slice(0, 5)
    .map((key) => `${fieldName(key)}: ${show(key, entry.details[key])}`);
}
