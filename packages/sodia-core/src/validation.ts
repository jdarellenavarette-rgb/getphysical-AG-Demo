import { z } from "zod";
import { SODIA_FIELD_LIMITS } from "./constants";

/**
 * Zod validation schemas enforcing business logic across Mobile and Web
 */

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+63|0)?9\d{9}$/, "Please enter a valid Philippine mobile number (e.g. +63 917 123 4567)");

export const otpSchema = z
  .string()
  .trim()
  .length(SODIA_FIELD_LIMITS.OTP_CODE_LENGTH, `OTP code must be exactly ${SODIA_FIELD_LIMITS.OTP_CODE_LENGTH} digits`)
  .regex(/^\d+$/, "OTP code must contain only numbers");

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(24, "Username cannot exceed 24 characters")
  .regex(/^[a-zA-Z0-9_.]+$/, "Username can only contain letters, numbers, underscores, and periods");

export const ageGateSchema = z.string().refine(
  (dobString) => {
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return false;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 13;
  },
  { message: "You must be 13 or older to create a GetPhysical account" },
);

export function isMinorUser(dobString: string): boolean {
  const birthDate = new Date(dobString);
  if (isNaN(birthDate.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age < 18;
}

export const postCaptionSchema = z
  .string()
  .max(
    SODIA_FIELD_LIMITS.POST_CAPTION_MAX_CHARS,
    `Caption cannot exceed ${SODIA_FIELD_LIMITS.POST_CAPTION_MAX_CHARS} characters`,
  );

export const challengeEntryCaptionSchema = z
  .string()
  .max(
    SODIA_FIELD_LIMITS.CHALLENGE_ENTRY_CAPTION_MAX_CHARS,
    `Challenge caption cannot exceed ${SODIA_FIELD_LIMITS.CHALLENGE_ENTRY_CAPTION_MAX_CHARS} characters`,
  );

export const bioSchema = z
  .string()
  .max(SODIA_FIELD_LIMITS.BIO_MAX_CHARS, `Bio cannot exceed ${SODIA_FIELD_LIMITS.BIO_MAX_CHARS} characters`);

export const fitnessGoalsSchema = z
  .array(z.string())
  .min(SODIA_FIELD_LIMITS.FITNESS_GOALS_MIN, `Select at least ${SODIA_FIELD_LIMITS.FITNESS_GOALS_MIN} goal`)
  .max(SODIA_FIELD_LIMITS.FITNESS_GOALS_MAX, `Select at most ${SODIA_FIELD_LIMITS.FITNESS_GOALS_MAX} goals`);

export const workoutSetSchema = z.object({
  setNumber: z.number().int().positive(),
  type: z.enum(["warmup", "working", "drop", "failure"]),
  weightKg: z.number().min(0),
  reps: z.number().int().min(1),
  isCompleted: z.boolean(),
});

export const foodItemSchema = z.object({
  name: z.string().min(1, "Food name required"),
  calories: z.number().min(0),
  proteinGrams: z.number().min(0),
  carbsGrams: z.number().min(0),
  fatsGrams: z.number().min(0),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
});

// -----------------------------------------------------------------------------
// Sign-in & profile setup (mobile + web)
// -----------------------------------------------------------------------------
export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

/** Email OTP. Supabase projects issue 6–8 digit codes depending on config. */
export const emailOtpSchema = z
  .string()
  .trim()
  .regex(/^\d{6,8}$/, "Enter the code from your email");

export const dobSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine(
    (v) => !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()) && new Date(`${v}T00:00:00Z`) < new Date(),
    "Enter a real date",
  );

export const profileSetupSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(40),
  lastName: z.string().trim().min(1, "Last name is required").max(40),
  username: usernameSchema,
  dob: dobSchema.pipe(ageGateSchema),
});
export type ProfileSetupInput = z.infer<typeof profileSetupSchema>;

/** Editing your profile later: names, username, bio and details (the date of birth stays as set). */
export const profileEditSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(40),
  lastName: z.string().trim().min(1, "Last name is required").max(40),
  username: usernameSchema,
  bio: z.string().trim().max(150, "Keep your bio under 150 characters"),
  city: z.string().trim().max(60, "Keep the city under 60 characters").default(""),
  website: z
    .string()
    .trim()
    .max(200, "That link is too long")
    .refine(
      (v) => v === "" || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(withScheme(v)),
      "Enter a web address, like getphysical.fitness",
    )
    .default(""),
  sports: z.array(z.string().trim().min(1).max(30)).max(8, "Pick up to 8 sports").default([]),
});

/** A web address as typed, with https:// added when it was left out. */
export function withScheme(url: string): string {
  const trimmed = url.trim();
  return trimmed === "" || /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
export type ProfileEditInput = z.infer<typeof profileEditSchema>;
