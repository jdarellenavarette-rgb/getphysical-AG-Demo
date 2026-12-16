import { z } from "zod";

/** Who is writing. Shared by the form and the server action so the two cannot drift. */
export const ROLES = [
  { value: "gym", label: "Gym or studio", product: "GymDash" },
  { value: "club", label: "Sports club or courts", product: "Clubdash" },
  { value: "coach", label: "Coach or trainer", product: "CoachDash" },
  { value: "organizer", label: "Event organizer", product: "Organizer Pro" },
  { value: "member", label: "I train", product: "GetPhysical app" },
] as const;

export type Role = (typeof ROLES)[number]["value"];

const ROLE_VALUES = ROLES.map((role) => role.value) as [Role, ...Role[]];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLE_VALUES as readonly string[]).includes(value);
}

/**
 * Where the visitor came from, when a link says so (for example the flyer's QR code opens
 * /contact?from=flyer). Only a short lowercase label is accepted; anything else is ignored.
 */
export function cleanSource(value: unknown): string | undefined {
  return typeof value === "string" && /^[a-z0-9-]{1,32}$/.test(value) ? value : undefined;
}

export const LIMITS = { name: 80, email: 254, business: 120, city: 80, message: 2000 } as const;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .transform((value) => (value === "" ? undefined : value));

export const contactSchema = z.object({
  role: z.enum(ROLE_VALUES, { message: "Choose the option that fits you best." }),
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(LIMITS.name, `Name must be ${LIMITS.name} characters or fewer.`),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(LIMITS.email, "That email address is too long.")
    .email("Enter a valid email address, like name@example.com."),
  business: optionalText(LIMITS.business, "Business name"),
  city: optionalText(LIMITS.city, "City"),
  message: optionalText(LIMITS.message, "Message"),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type ContactField = keyof ContactInput;

export type ContactState =
  | { status: "idle" }
  | { status: "success"; role: Role }
  | {
      status: "error";
      /** Shown above the form. */
      message: string;
      fieldErrors: Partial<Record<ContactField, string>>;
      /** What the visitor typed, so a failed attempt does not clear the form. */
      values: Partial<Record<ContactField, string>>;
    };
