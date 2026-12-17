import "server-only";
import { cookies } from "next/headers";

/** How a person has trimmed the getting-started guide for one business. Remembered in this browser only. */
export interface SetupPreferences {
  /** The whole guide was put away. */
  hidden: boolean;
  /** Steps set aside for later. */
  skipped: ReadonlySet<string>;
}

const HIDDEN = "hidden";
const STEP_ID = /^[a-z]{1,24}$/;

export function isSetupStepId(value: string): boolean {
  return STEP_ID.test(value) && value !== HIDDEN;
}

function cookieName(facilityId: string): string {
  return `gp_setup_${facilityId.replace(/[^A-Za-z0-9_-]/g, "")}`;
}

export async function readSetupPreferences(facilityId: string): Promise<SetupPreferences> {
  const parts = ((await cookies()).get(cookieName(facilityId))?.value ?? "").split(".");
  return { hidden: parts.includes(HIDDEN), skipped: new Set(parts.filter(isSetupStepId)) };
}

/** Only callable where cookies can be set: a Server Action. */
export async function writeSetupPreferences(facilityId: string, preferences: SetupPreferences): Promise<void> {
  const parts = [...(preferences.hidden ? [HIDDEN] : []), ...preferences.skipped];
  const store = await cookies();
  if (parts.length === 0) {
    store.delete(cookieName(facilityId));
    return;
  }
  store.set(cookieName(facilityId), parts.join("."), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
