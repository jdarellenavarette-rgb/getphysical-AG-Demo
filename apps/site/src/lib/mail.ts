import "server-only";
import { ROLES, type ContactInput } from "./contact";
import { LINKS, SITE_URL } from "./site";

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

interface Message {
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html?: string;
}

/** Sends one email through Resend. Returns false, after logging why, if it was not accepted. */
async function send(config: MailConfig, message: Message): Promise<boolean> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.from,
        to: [message.to],
        reply_to: message.replyTo,
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("Email was refused", response.status, await response.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("Email could not be sent", error);
    return false;
  }
}

/**
 * A first name that is safe to print in an email to an address we have not verified: letters,
 * spaces, hyphens and apostrophes only, and short. Anything else (a link, a sales line typed
 * into the name box) is dropped and the greeting goes out without a name.
 */
function greetingName(name: string): string | undefined {
  const full = name.trim();
  if (!/^[\p{L}\p{M}'’. -]{1,60}$/u.test(full)) return undefined;
  const first = full.split(/\s+/)[0] ?? "";
  return first.length <= 30 ? first : undefined;
}

/**
 * The "we received your message" email to the person who filled in the form.
 *
 * It never repeats what they typed. The address is unverified, so someone could enter another
 * person's email; a fixed message means the form cannot be used to send that person arbitrary text.
 */
function confirmation(input: ContactInput): Pick<Message, "subject" | "text" | "html"> {
  const name = greetingName(input.name);
  const hello = name ? `Hi ${name},` : "Hi,";
  const member = input.role === "member";
  const lead = member
    ? "Thanks for joining the waitlist for the GetPhysical app. You are on the list, and we will email you when it opens."
    : "Thanks for getting in touch with GetPhysical. We have your message and will reply to this address soon.";
  const next = member
    ? undefined
    : {
        line: "While you wait, you can open your business and look around with a demo venue.",
        label: "Open the Business Suite",
        href: LINKS.signIn,
      };
  const ignore = "If you did not contact us, you can ignore this email.";

  const text = [
    hello,
    "",
    lead,
    ...(next ? ["", `${next.line} ${next.href}`] : []),
    "",
    ignore,
    "",
    "GetPhysical",
    SITE_URL,
  ].join("\n");

  const paragraph = 'style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2e36"';
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f5f4f4;font-family:Arial,Helvetica,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f4">
      <tr>
        <td align="center" style="padding:32px 16px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px">
            <tr>
              <td style="padding:28px 32px 0;font-size:20px;font-weight:bold;color:#2b2e36">GetPhysical</td>
            </tr>
            <tr>
              <td style="padding:20px 32px 12px">
                <p ${paragraph}>${hello}</p>
                <p ${paragraph}>${lead}</p>
                ${
                  next
                    ? `<p ${paragraph}>${next.line}</p>
                <p style="margin:0 0 20px"><a href="${next.href}" style="display:inline-block;background:#2b2e36;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:12px 22px;border-radius:999px">${next.label}</a></p>`
                    : ""
                }
                <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#5d616b">${ignore}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 28px;border-top:1px solid #ecebec;font-size:13px;color:#5d616b">
                <a href="${SITE_URL}" style="color:#5d616b">${SITE_URL.replace(/^https?:\/\//, "")}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: member ? "You are on the GetPhysical waitlist" : "We received your message", text, html };
}

/**
 * Emails one contact-form submission to the team, then a confirmation to the person who sent it.
 *
 * The result describes the first email only: if the team has the enquiry, the visitor is told it
 * was sent even when the confirmation could not be delivered (for example a mistyped address).
 */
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

  const delivered = await send(config, {
    to: config.to,
    replyTo: input.email,
    // Fixed wording: nothing the visitor typed goes into a header-like field.
    subject: `Website enquiry: ${role?.label ?? "visitor"}`,
    text: lines.join("\n"),
  });
  if (!delivered) return "failed";

  // Replies to the confirmation go to the team's inbox.
  await send(config, { to: input.email, replyTo: config.to, ...confirmation(input) });
  return "sent";
}
