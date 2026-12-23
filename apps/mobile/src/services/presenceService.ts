import { getSessionUserId, getSupabase } from "../lib/supabase";

/** Someone counts as "Active now" for five minutes after they were last in the app. */
const ACTIVE_NOW_MS = 5 * 60_000;

/** Tells the server you are in the app, so the people you chat with see "Active now" (if you show it). */
export async function touchActivity(): Promise<void> {
  const supabase = getSupabase();
  if (supabase && (await getSessionUserId())) await supabase.rpc("touch_activity");
}

/** When each of these people was last active, for those who share it with you. */
export async function loadActivity(userIds: readonly string[]): Promise<Record<string, string>> {
  const supabase = getSupabase();
  if (!supabase || userIds.length === 0 || !(await getSessionUserId())) return {};
  const { data, error } = await supabase.rpc("activity_of", { p_user_ids: [...userIds].slice(0, 100) });
  if (error || !data) return {};
  return Object.fromEntries(data.map((row) => [row.user_id, row.last_active_at]));
}

export function isActiveNow(iso: string | undefined | false, now = Date.now()): boolean {
  return !!iso && now - Date.parse(iso) < ACTIVE_NOW_MS;
}

/** "Active now", "Active 12m ago", "Active 3h ago", or nothing after a day, as in Messenger. */
export function activeLabel(iso: string | undefined, now = Date.now()): string | null {
  if (!iso) return null;
  if (isActiveNow(iso, now)) return "Active now";
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
  if (minutes < 60) return `Active ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `Active ${hours}h ago` : null;
}

export async function loadMyActivityStatus(): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return true;
  const { data, error } = await supabase.rpc("my_activity_status");
  return error ? true : data;
}

export async function saveMyActivityStatus(show: boolean): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return false;
  const { error } = await supabase.rpc("set_activity_status", { p_show: show });
  return !error;
}
