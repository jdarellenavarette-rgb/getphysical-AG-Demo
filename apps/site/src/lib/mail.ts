import "server-only";
import { ROLES, type ContactInput } from "./contact";

interface MailConfig {
  apiKey: string;
  to: string;
  from: string;
}

function mailConfig(): MailConfig | null {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  return apiKey && to && from ? { apiKey, to, from } : null;
}

/** False until the three contact settings are present (see .env.example). */
export function contactFormConfigured(): boolean {
  return mailConfig() !== null;
}

export type SendResult = "sent" | "not_configured" | "failed";

/** Emails one contact-form submission to the team through Resend. */
export async function sendContactEmail(input: ContactInput, source?: string): Promise<SendResult> {
  const config = mailConfig();
  if (!config) return "not_configured";

  const role = ROLES.find((entry) => entry.value === input.role);
  const lines = [
    `From: ${input.name} <${input.email}>`,
    `They are: ${role?.label ?? input.role} (${role?.product ?? "unknown"})`,
    `Business: ${input.business ?? "not given"}`,
    `City: ${input.city ?? "not given"}`,
    `Came from: ${source ?? "the website"}`,
    "",
    input.message ?? "(no message)",
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: input.email,
        // Fixed wording: nothing the visitor typed goes into a header-like field.
        subject: `Website enquiry: ${role?.label ?? "visitor"}`,
        text: lines.join("\n"),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("Contact email was refused", response.status, await response.text());
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error("Contact email could not be sent", error);
    return "failed";
  }
}
