import {
  bodyMetricsSchema,
  foodItemsSchema,
  geoJsonToRoute,
  liftPayloadSchema,
  moveDetailsSchema,
  programDaysSchema,
  type BodyMetrics,
} from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { manilaDate } from "../lib/manilaTime";
import type { LiftSession, LoggedMeal, MoveActivity, MoveSportType, TrainingProgram } from "../store/trackingTypes";
import { failure, type ServiceResult } from "./serviceResult";

/** Loads the member's training, meals, water and body metrics back from their account. */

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

const toNumber = (value: number | null) => Number(value ?? 0);

/**
 * The member's recent history, from their account. Every query names the member: a coach may also
 * read their clients' records, which must not show up as the coach's own.
 */
export async function loadTrackingHistory(): Promise<ServiceResult<TrackingHistory>> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return { ok: false, reason: "signed_out", message: "Sign in to see your history." };
  const mealsSince = new Date(Date.now() - MEAL_DAYS * 86400000).toISOString();
  const [lifts, moves, meals, programs, water, profile] = await Promise.all([
    supabase
      .from("workouts_lift")
      .select("id, title, duration_seconds, exercises, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT),
    supabase
      .from("workouts_move")
      .select(
        "id, type, sport, title, duration_seconds, distance_km, current_pace, calories, details, route_geojson, created_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(HISTORY_LIMIT),
    supabase
      .from("food_logs")
      .select("id, name, calories, protein, carbs, fat, items, notes, created_at")
      .eq("user_id", userId)
      .gte("created_at", mealsSince)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("training_programs")
      .select("id, title, description, days, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase.from("hydration_logs").select("liters").eq("user_id", userId).eq("logged_date", manilaDate()).limit(200),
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

/** Sends anything waiting to be saved, then reloads the member's workouts, runs and meals. */
export async function refreshTrackingHistory(): Promise<void> {
  const { useTrackingSync } = await import("../store/trackingSync");
  const { useTrackingStore } = await import("../store/trackingStore");
  await useTrackingSync.getState().retry();
  const history = await loadTrackingHistory();
  if (history.ok) useTrackingStore.getState().loadHistory(history.data);
}
