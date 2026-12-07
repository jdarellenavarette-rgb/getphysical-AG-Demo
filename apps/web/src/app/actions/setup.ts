"use server";

import { revalidatePath } from "next/cache";
import { requireSuiteSession } from "../../lib/active-facility";
import type { ActionResult } from "../../lib/form-state";
import { isSetupStepId, readSetupPreferences, writeSetupPreferences } from "../../lib/setup-preferences";

const done = (message: string): ActionResult => {
  revalidatePath("/", "layout");
  return { ok: true, message };
};

/** Set one getting-started step aside. It stays available; nothing about the business changes. */
export async function skipSetupStep(stepId: string): Promise<ActionResult> {
  const { active } = await requireSuiteSession();
  if (!isSetupStepId(stepId)) return { ok: false, message: "That step can't be skipped." };
  const preferences = await readSetupPreferences(active.id);
  await writeSetupPreferences(active.id, { ...preferences, skipped: new Set([...preferences.skipped, stepId]) });
  return done("Skipped for now.");
}

/** Put the whole getting-started guide away for this business. */
export async function hideSetupGuide(): Promise<ActionResult> {
  const { active } = await requireSuiteSession();
  const preferences = await readSetupPreferences(active.id);
  await writeSetupPreferences(active.id, { ...preferences, hidden: true });
  return done("Guide hidden.");
}

/** Bring the guide back with every step in it, including the ones that were skipped. */
export async function restoreSetupGuide(): Promise<ActionResult> {
  const { active } = await requireSuiteSession();
  await writeSetupPreferences(active.id, { hidden: false, skipped: new Set() });
  return done("The guide is back on your home screen.");
}
