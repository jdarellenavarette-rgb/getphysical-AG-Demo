import {
  bodyMetricsSchema,
  foodItemsSchema,
  geoJsonToRoute,
  liftPayloadSchema,
  moveDetailsSchema,
  programDaysSchema,
  routeToGeoJson,
  type BodyMetrics,
} from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { manilaDate } from "../lib/manilaTime";
import type { LiftSession, LoggedMeal, MoveActivity, MoveSportType, TrainingProgram } from "../store/trackingTypes";
import { failure, type ServiceResult } from "./serviceResult";

/** Saves the member's training, meals and water to their account, and loads them back. */

const HISTORY_LIMIT = 100;
const MEAL_DAYS = 30;
const SPORTS: readonly MoveSportType[] = [
  "run",
  "cycling",
  "walk",
  "hike",
  "pickleball",
  "tennis",
  "boxing",
  "basketball",
  "swimming",
  "hiit",
  "rowing",
  "yoga",
];

export interface TrackingHistory {
  liftSessions: LiftSession[];
  moveActivities: MoveActivity[];
  foodMeals: LoggedMeal[];
  savedPrograms: TrainingProgram[];
  hydrationToday: number;
  metrics: BodyMetrics | null;
}

type Write = Promise<ServiceResult<null>>;

async function client() {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return null;
  return supabase;
}
const signedOut = { ok: false, reason: "signed_out", message: "Sign in to save this to your account." } as const;
const done = (error: { message: string; code?: string } | null): ServiceResult<null> =>
  // Sent twice after a lost reply: the first one was saved.
  !error || error.code === "23505" ? { ok: true, data: null } : failure(error);

export async function saveLift(session: LiftSession): Write {
  const supabase = await client();
  if (!supabase) return signedOut;
  const exercises = liftPayloadSchema.parse({
    exercises: session.exercises,
    totalVolumeKg: session.totalVolumeKg,
    totalSets: session.totalSets,
    isPR: session.isPR,
  });
  const { error } = await supabase.from("workouts_lift").insert({
    id: session.id,
    title: session.title.slice(0, 120) || "Workout",
    duration_seconds: Math.max(0, Math.round(session.durationSeconds)),
    exercises,
    created_at: session.date,
  });
  return done(error);
}

export async function saveMove(activity: MoveActivity): Write {
  const supabase = await client();
  if (!supabase) return signedOut;
  const route = routeToGeoJson(activity.routeCoords);
  const ended = new Date(activity.date);
  const details = moveDetailsSchema.parse({
    paceMinKm: activity.paceMinKm,
    avgSpeedKmH: activity.avgSpeedKmH,
    elevationM: activity.elevationM,
    avgBpm: activity.avgBpm,
  });
  const { error } = await supabase.from("workouts_move").insert({
    id: activity.id,
    type: activity.sport.toUpperCase(),
    sport: activity.sport,
    title: activity.title.slice(0, 120),
    duration_seconds: Math.max(0, Math.round(activity.durationSeconds)),
    calories: Math.max(0, Math.round(activity.caloriesBurned)),
    current_pace: activity.paceMinKm,
    details,
    started_at: new Date(ended.getTime() - activity.durationSeconds * 1000).toISOString(),
    ended_at: ended.toISOString(),
    created_at: activity.date,
    // With a route, the database works the distance out from it.
    ...(route ? { route_geojson: route } : { distance_km: activity.distanceKm }),
  });
  return done(error);
}

export async function saveMeal(meal: LoggedMeal): Write {
  const supabase = await client();
  if (!supabase) return signedOut;
  const { error } = await supabase.from("food_logs").insert({
    id: meal.id,
    name: meal.name.slice(0, 120) || "Meal",
    calories: Math.max(0, meal.totalCal),
    protein: Math.max(0, meal.totalP),
    carbs: Math.max(0, meal.totalC),
    fat: Math.max(0, meal.totalF),
    items: foodItemsSchema.parse(meal.items),
    notes: meal.oracleNotes?.slice(0, 500) ?? null,
    created_at: meal.date,
  });
  return done(error);
}

export async function deleteMeals(ids: string[]): Write {
  const supabase = await client();
  if (!supabase) return signedOut;
  const { error } = await supabase.from("food_logs").delete().in("id", ids);
  return done(error);
}

export async function addWater(id: string, liters: number, at: string): Write {
  const supabase = await client();
  if (!supabase) return signedOut;
  const { error } = await supabase
    .from("hydration_logs")
    .insert({ id, liters, logged_date: manilaDate(at), created_at: at });
  return done(error);
}

export async function saveProgram(program: TrainingProgram): Write {
  const supabase = await client();
  if (!supabase) return signedOut;
  const { error } = await supabase.from("training_programs").upsert({
    id: program.id,
    title: program.title.slice(0, 120) || "Program",
    description: program.description.slice(0, 1000) || null,
    days: programDaysSchema.parse(program.days),
  });
  return done(error);
}

export async function saveMetrics(metrics: BodyMetrics): Write {
  const supabase = await client();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return signedOut;
  const { error } = await supabase
    .from("profiles")
    .update({ metrics: bodyMetricsSchema.parse(metrics) })
    .eq("id", userId);
  return done(error);
}

const toNumber = (value: number | null) => Number(value ?? 0);

/** The member's recent history, from their account. */
export async function loadTrackingHistory(): Promise<ServiceResult<TrackingHistory>> {
  const supabase = await client();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return signedOut;
  const mealsSince = new Date(Date.now() - MEAL_DAYS * 86400000).toISOString();
  const [lifts, moves, meals, programs, water, profile] = await Promise.all([
    supabase
      .from("workouts_lift")
      .select("id, title, duration_seconds, exercises, created_at")
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT),
    supabase
      .from("workouts_move")
      .select(
        "id, type, sport, title, duration_seconds, distance_km, current_pace, calories, details, route_geojson, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT),
    supabase
      .from("food_logs")
      .select("id, name, calories, protein, carbs, fat, items, notes, created_at")
      .gte("created_at", mealsSince)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("training_programs")
      .select("id, title, description, days, updated_at")
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase.from("hydration_logs").select("liters").eq("logged_date", manilaDate()).limit(200),
    supabase.from("profiles").select("metrics").eq("id", userId).maybeSingle(),
  ]);
  const error = lifts.error ?? moves.error ?? meals.error ?? programs.error ?? water.error ?? profile.error;
  if (error) return failure(error);

  const liftSessions = (lifts.data ?? []).map((row): LiftSession => {
    const payload = liftPayloadSchema.safeParse(row.exercises);
    const body = payload.success ? payload.data : { exercises: [], totalVolumeKg: 0, totalSets: 0 };
    return {
      id: row.id,
      title: row.title,
      date: row.created_at ?? new Date().toISOString(),
      durationSeconds: row.duration_seconds ?? 0,
      ...body,
    };
  });
  const moveActivities = (moves.data ?? []).map((row): MoveActivity => {
    const details = moveDetailsSchema.safeParse(row.details ?? {});
    const extra = details.success ? details.data : {};
    const sport = SPORTS.find((s) => s === (row.sport ?? row.type.toLowerCase())) ?? "run";
    return {
      id: row.id,
      sport,
      title: row.title ?? "Activity",
      date: row.created_at ?? new Date().toISOString(),
      durationSeconds: row.duration_seconds ?? 0,
      distanceKm: toNumber(row.distance_km),
      paceMinKm: extra.paceMinKm ?? row.current_pace ?? "-:--",
      avgSpeedKmH: extra.avgSpeedKmH,
      caloriesBurned: toNumber(row.calories),
      routeCoords: geoJsonToRoute(row.route_geojson),
      elevationM: extra.elevationM,
      avgBpm: extra.avgBpm,
    };
  });
  const foodMeals = (meals.data ?? []).map((row): LoggedMeal => {
    const items = foodItemsSchema.safeParse(row.items ?? []);
    return {
      id: row.id,
      name: row.name,
      date: row.created_at ?? new Date().toISOString(),
      totalCal: toNumber(row.calories),
      totalP: toNumber(row.protein),
      totalC: toNumber(row.carbs),
      totalF: toNumber(row.fat),
      items: items.success ? items.data : [],
      oracleNotes: row.notes ?? undefined,
    };
  });
  const savedPrograms = (programs.data ?? []).map((row): TrainingProgram => {
    const days = programDaysSchema.safeParse(row.days);
    return { id: row.id, title: row.title, description: row.description ?? "", days: days.success ? days.data : [] };
  });
  const hydrationToday = (water.data ?? []).reduce((sum, row) => sum + toNumber(row.liters), 0);
  const metrics = bodyMetricsSchema.safeParse(profile.data?.metrics);
  return {
    ok: true,
    data: {
      liftSessions,
      moveActivities,
      foodMeals,
      savedPrograms,
      hydrationToday,
      metrics: metrics.success ? metrics.data : null,
    },
  };
}
