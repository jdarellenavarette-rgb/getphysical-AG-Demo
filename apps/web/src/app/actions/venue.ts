"use server";

import { z } from "zod";
import { withScheme } from "sodia-core";
import { requireSuiteSession } from "../../lib/active-facility";
import { createServerSupabase } from "../../lib/supabase/server";

export interface VenueFormState {
  status: "idle" | "form_validation" | "permission_denied" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<VenueField, string>>;
}

type VenueField =
  | "name"
  | "address"
  | "hours"
  | "about"
  | "maxCapacity"
  | "courtHourlyPricePhp"
  | "amenities"
  | "contactPhone"
  | "contactEmail"
  | "website";

const optionalNumber = (max: number, label: string) =>
  z.preprocess(
    (value) => (value === "" || value == null ? null : Number(value)),
    z
      .number({ message: `${label} must be a number` })
      .min(0, `${label} can't be negative`)
      .max(max, `${label} is too high`)
      .nullable(),
  );

const venueSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(120, "Name is too long"),
  address: z.string().trim().max(200, "Address is too long"),
  hours: z.string().trim().max(200, "Opening hours are too long"),
  about: z.string().trim().max(500, "Keep the description to 500 characters"),
  maxCapacity: optionalNumber(100_000, "Capacity").pipe(z.number().int("Capacity must be a whole number").nullable()),
  courtHourlyPricePhp: optionalNumber(1_000_000, "Court price"),
  amenities: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    )
    .pipe(
      z.array(z.string().max(40, "Each amenity must be 40 characters or fewer")).max(20, "List up to 20 amenities"),
    ),
  contactPhone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[0-9+() -]{6,30}$/.test(v), "Enter a phone number, like +63 917 123 4567")
    .default(""),
  contactEmail: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter an email address")
    .default(""),
  website: z
    .string()
    .trim()
    .max(200, "That link is too long")
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(withScheme(v)),
      "Enter a web address, like yourgym.ph",
    )
    .default(""),
});

/** Update the venue details members see in the GetPhysical app. Only owners and admins may; RLS enforces it. */
export async function updateVenueProfile(_prev: VenueFormState, formData: FormData): Promise<VenueFormState> {
  const parsed = venueSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: VenueFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as VenueField;
      fieldErrors[key] ??= issue.message;
    }
    return { status: "form_validation", fieldErrors };
  }

  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("facilities")
    .update({
      name: parsed.data.name,
      address: parsed.data.address,
      hours: parsed.data.hours,
      about: parsed.data.about || null,
      max_capacity: parsed.data.maxCapacity,
      court_hourly_price_php: parsed.data.courtHourlyPricePhp,
      amenities: parsed.data.amenities,
      contact_phone: parsed.data.contactPhone || null,
      contact_email: parsed.data.contactEmail || null,
      website_url: withScheme(parsed.data.website) || null,
    })
    .eq("id", active.id)
    .select("id");
  if (error) return { status: "error", message: "We couldn't save the venue details. Please retry." };
  // RLS filters the row out for non-admins, so nothing is updated and nothing is returned.
  if (data.length === 0) {
    return { status: "permission_denied", message: "Only the owner or an admin can change venue details." };
  }
  return { status: "success", message: "Venue details saved." };
}

const imageSchema = z.object({
  kind: z.enum(["logo", "cover"]),
  url: z.string().url().max(500).nullable(),
});

/**
 * Puts an uploaded logo or cover photo on the business's profile, or takes it off (null). The upload
 * itself goes straight from the browser to the business's own folder; the database checks the address.
 */
export async function setBusinessImage(kind: "logo" | "cover", url: string | null): Promise<VenueFormState> {
  const parsed = imageSchema.safeParse({ kind, url });
  if (!parsed.success) return { status: "error", message: "That image can't be used." };
  const { active } = await requireSuiteSession();
  const supabase = await createServerSupabase();
  const column = parsed.data.kind === "logo" ? { logo_url: parsed.data.url } : { cover_url: parsed.data.url };
  const { data, error } = await supabase.from("facilities").update(column).eq("id", active.id).select("id");
  if (error) {
    return {
      status: "error",
      message: /MEDIA_NOT_ALLOWED/.test(error.message)
        ? "Upload the image here first."
        : "We couldn't save the image. Please retry.",
    };
  }
  if (data.length === 0) {
    return { status: "permission_denied", message: "Only the owner or an admin can change the business's photos." };
  }
  return { status: "success", message: parsed.data.kind === "logo" ? "Logo saved." : "Cover photo saved." };
}
