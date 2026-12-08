"use server";

import { headers } from "next/headers";
import { cleanSource, contactSchema, type ContactField, type ContactState } from "@/lib/contact";
import { sendContactEmail } from "@/lib/mail";

const FIELDS: ContactField[] = ["role", "name", "email", "business", "city", "message"];

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * At most five messages from one address in ten minutes. Kept in memory, so it is per server
 * instance: enough to blunt a burst, not a substitute for a shared limiter if abuse appears.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

async function overLimit(): Promise<boolean> {
  const forwarded = (await headers()).get("x-forwarded-for");
  const address = forwarded?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const times = (recent.get(address) ?? []).filter((time) => now - time < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) {
    recent.set(address, times);
    return true;
  }
  times.push(now);
  recent.set(address, times);
  if (recent.size > 5000) recent.clear();
  return false;
}

export async function submitContact(_previous: ContactState, formData: FormData): Promise<ContactState> {
  const values: Partial<Record<ContactField, string>> = {};
  for (const field of FIELDS) values[field] = text(formData, field);

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<ContactField, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ContactField;
      fieldErrors[field] ??= issue.message;
    }
    return { status: "error", message: "Check the highlighted fields and try again.", fieldErrors, values };
  }

  // A field people never see. Automated form-fillers complete it; they get the same thank-you and no email is sent.
  if (text(formData, "company_website") !== "") {
    return { status: "success", role: parsed.data.role };
  }

  if (await overLimit()) {
    return {
      status: "error",
      message: "You have sent several messages in a short time. Please wait a few minutes and try again.",
      fieldErrors: {},
      values,
    };
  }

  const result = await sendContactEmail(parsed.data, cleanSource(text(formData, "source")));
  if (result === "sent") return { status: "success", role: parsed.data.role };

  return {
    status: "error",
    message:
      result === "not_configured"
        ? "This form is not switched on yet, so your message was not sent. Please try again soon."
        : "We could not send your message. Nothing was lost on your side: please try again in a moment.",
    fieldErrors: {},
    values,
  };
}
