import { z } from "zod";

/**
 * What the member app keeps in the account's training tables. The sets of a
 * lift, the items of a meal, a program's days and the body metrics are JSON;
 * these schemas check them on the way in and on the way back out.
 */

const amount = z.number().finite().min(0);

export const liftSetSchema = z.object({
  setNumber: z.number().int().min(1),
  weight: amount,
  reps: z.number().int().min(0),
  isCompleted: z.boolean(),
});

export const liftExerciseSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  targetCategory: z.string().max(60).optional(),
  sets: z.array(liftSetSchema).max(100),
});

/** `workouts_lift.exercises` */
export const liftPayloadSchema = z.object({
  exercises: z.array(liftExerciseSchema).max(60),
  totalVolumeKg: amount,
  totalSets: z.number().int().min(0),
  isPR: z.boolean().optional(),
});
export type LiftPayload = z.infer<typeof liftPayloadSchema>;

/** `workouts_move.details`: readings the phone had. */
export const moveDetailsSchema = z.object({
  paceMinKm: z.string().max(10).optional(),
  avgSpeedKmH: amount.optional(),
  elevationM: z.number().finite().optional(),
  avgBpm: amount.optional(),
});
export type MoveDetails = z.infer<typeof moveDetailsSchema>;

/** `food_logs.items` */
export const foodItemsSchema = z
  .array(
    z.object({
      name: z.string().min(1).max(120),
      portion: z.string().max(60),
      cal: amount,
      p: amount,
      c: amount,
      f: amount,
    }),
  )
  .max(40);

/** `training_programs.days` */
export const programDaysSchema = z
  .array(
    z.object({
      id: z.string().min(1).max(80),
      dayName: z.string().min(1).max(60),
      exercises: z
        .array(
          z.object({
            name: z.string().min(1).max(120),
            sets: z.number().int().min(0),
            reps: z.number().int().min(0),
            weightKg: amount,
          }),
        )
        .max(40),
    }),
  )
  .max(14);

/** `profiles.metrics`: body metrics and the daily targets worked out from them. */
export const bodyMetricsSchema = z.object({
  age: z.number().int().min(13).max(120),
  gender: z.enum(["male", "female"]),
  heightCm: z.number().min(50).max(272),
  weightKg: z.number().min(20).max(400),
  activityLevel: z.enum(["sedentary", "light", "moderate", "heavy", "athlete"]),
  goal: z.enum(["hypertrophy", "fat_loss", "strength", "endurance", "maintenance"]),
  bmr: amount,
  tdee: amount,
  bmi: amount,
  targets: z.object({ calories: amount, protein: amount, carbs: amount, fat: amount, hydration: amount }).optional(),
});
export type BodyMetrics = z.infer<typeof bodyMetricsSchema>;

/** GeoJSON for a route the app recorded as [latitude, longitude] points; null below 2 points. */
export function routeToGeoJson(points: readonly (readonly [number, number])[]) {
  if (points.length < 2 || points.length > 50000) return null;
  return { type: "LineString" as const, coordinates: points.map(([lat, lng]) => [lng, lat]) };
}

/** Back from GeoJSON to [latitude, longitude] points. */
export function geoJsonToRoute(value: unknown): [number, number][] {
  const parsed = z
    .object({ type: z.literal("LineString"), coordinates: z.array(z.tuple([z.number(), z.number()])) })
    .safeParse(value);
  return parsed.success ? parsed.data.coordinates.map(([lng, lat]) => [lat, lng]) : [];
}

/** A number typed into a form; empty is allowed for optional fields. */
const typedAmount = (max: number, message: string, required = false) =>
  z
    .string()
    .trim()
    .refine((value) => (required ? value !== "" : true), { message })
    .refine((value) => value === "" || /^\d+(\.\d+)?$/.test(value), { message: "Use numbers only" })
    .refine((value) => value === "" || Number(value) <= max, { message: `Up to ${max.toLocaleString("en-US")}` });

/** A meal typed in by hand, when the estimate did not recognise it: the form, as typed. */
export const manualMealFormSchema = z.object({
  name: z.string().trim().min(1, "Name the meal").max(120),
  calories: typedAmount(10000, "Enter the calories", true),
  protein: typedAmount(1000, "Enter the protein"),
  carbs: typedAmount(1000, "Enter the carbs"),
  fat: typedAmount(1000, "Enter the fat"),
});
export type ManualMealForm = z.infer<typeof manualMealFormSchema>;

export interface ManualMealInput {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** The checked form as numbers; an empty optional field is 0. */
export function toManualMeal(form: ManualMealForm): ManualMealInput {
  const amount = (value: string) => (value.trim() === "" ? 0 : Number(value));
  return {
    name: form.name.trim(),
    calories: amount(form.calories),
    protein: amount(form.protein),
    carbs: amount(form.carbs),
    fat: amount(form.fat),
  };
}
