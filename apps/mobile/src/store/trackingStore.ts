import { create } from "zustand";
import * as Crypto from "expo-crypto";
import * as tracking from "../services/trackingService";
import type { TrackingHistory } from "../services/trackingHistory";
import { useTrackingSync } from "./trackingSync";
import { manilaDate } from "../lib/manilaTime";

import type { LiftSession, LoggedMeal, MoveActivity, TrainingProgram, UserBiometrics } from "./trackingTypes";

export type * from "./trackingTypes";

export interface TrackingState {
  liftSessions: LiftSession[];
  moveActivities: MoveActivity[];
  foodMeals: LoggedMeal[];
  savedPrograms: TrainingProgram[];
  userBiometrics: UserBiometrics;
  hydrationLiters: number;
  /** The Manila day hydrationLiters is for; water drunk yesterday is not today's. */
  hydrationDate: string;
  dailyTargets: { calories: number; protein: number; carbs: number; fat: number; hydration: number };
  saveLiftSession: (session: Omit<LiftSession, "id" | "date">) => LiftSession;
  saveMoveActivity: (act: Omit<MoveActivity, "id" | "date">) => MoveActivity;
  saveFoodMeal: (meal: Omit<LoggedMeal, "id" | "date">) => LoggedMeal;
  saveProgram: (prog: TrainingProgram) => void;
  updateBiometrics: (bio: Partial<UserBiometrics>, targets?: TrackingState["dailyTargets"]) => void;
  deleteFoodMeal: (id: string) => void;
  clearFoodMeals: (ids: string[]) => void;
  addHydration: (liters: number) => void;
  /** True once the person has entered their own body metrics. */
  hasSetBiometrics: boolean;
  /** Puts the member's history from their account on screen. */
  loadHistory: (history: TrackingHistory) => void;
  resetTracking: () => void;
}

/**
 * Neutral starting values so the calculators have something to work from.
 * `hasSetBiometrics` stays false until the person enters their own.
 */
const DEFAULT_BIOMETRICS: UserBiometrics = {
  age: 30,
  gender: "male",
  heightCm: 170,
  weightKg: 70,
  activityLevel: "moderate",
  goal: "maintenance",
  bmr: 0,
  tdee: 0,
  bmi: 0,
};

const DEFAULT_TARGETS = { calories: 2000, protein: 120, carbs: 250, fat: 65, hydration: 2.5 };

const save = useTrackingSync.getState().persist;
const now = () => new Date().toISOString();

/** Water logged today (Manila time): zero once the day has changed. */
export const todaysWater = (state: Pick<TrackingState, "hydrationLiters" | "hydrationDate">): number =>
  state.hydrationDate === manilaDate() ? state.hydrationLiters : 0;

export const useTrackingStore = create<TrackingState>((set, get) => ({
  liftSessions: [],
  moveActivities: [],
  foodMeals: [],
  savedPrograms: [],
  userBiometrics: DEFAULT_BIOMETRICS,
  hasSetBiometrics: false,
  hydrationLiters: 0,
  hydrationDate: manilaDate(),
  dailyTargets: DEFAULT_TARGETS,

  resetTracking: () => {
    useTrackingSync.getState().clear();
    set({
      liftSessions: [],
      moveActivities: [],
      foodMeals: [],
      savedPrograms: [],
      userBiometrics: DEFAULT_BIOMETRICS,
      hasSetBiometrics: false,
      hydrationLiters: 0,
      hydrationDate: manilaDate(),
      dailyTargets: DEFAULT_TARGETS,
    });
  },

  loadHistory: (h) =>
    set((state) => {
      // Anything saved on this phone but not yet in the account stays on screen.
      const keep = <T extends { id: string }>(local: T[], remote: T[]) => {
        const known = new Set(remote.map((item) => item.id));
        return [...local.filter((item) => !known.has(item.id)), ...remote];
      };
      const pendingKeys = new Set(useTrackingSync.getState().pending.map((p) => p.key));
      const unsent = <T extends { id: string }>(items: T[]) => items.filter((item) => pendingKeys.has(item.id));
      return {
        liftSessions: keep(unsent(state.liftSessions), h.liftSessions),
        moveActivities: keep(unsent(state.moveActivities), h.moveActivities),
        foodMeals: keep(unsent(state.foodMeals), h.foodMeals),
        savedPrograms: h.savedPrograms,
        // Today's water from the account, plus anything added on this phone today and not yet sent.
        hydrationLiters: Math.max(todaysWater(state), +h.hydrationToday.toFixed(2)),
        hydrationDate: manilaDate(),
        ...(h.metrics
          ? {
              userBiometrics: { ...DEFAULT_BIOMETRICS, ...h.metrics },
              hasSetBiometrics: true,
              dailyTargets: h.metrics.targets ?? state.dailyTargets,
            }
          : {}),
      };
    }),

  saveLiftSession: (data) => {
    const s: LiftSession = { ...data, id: Crypto.randomUUID(), date: now() };
    set((state) => ({ liftSessions: [s, ...state.liftSessions] }));
    save(s.id, () => tracking.saveLift(s));
    return s;
  },

  saveMoveActivity: (data) => {
    const a: MoveActivity = { ...data, id: Crypto.randomUUID(), date: now() };
    set((state) => ({ moveActivities: [a, ...state.moveActivities] }));
    save(a.id, () => tracking.saveMove(a));
    return a;
  },

  saveFoodMeal: (data) => {
    const m: LoggedMeal = { ...data, id: Crypto.randomUUID(), date: now() };
    set((state) => ({ foodMeals: [m, ...state.foodMeals] }));
    save(m.id, () => tracking.saveMeal(m));
    return m;
  },

  saveProgram: (prog) => {
    set((state) => ({ savedPrograms: [prog, ...state.savedPrograms.filter((p) => p.id !== prog.id)] }));
    save(`program:${prog.id}`, () => tracking.saveProgram(prog));
  },

  updateBiometrics: (bio, targets) => {
    set((state) => ({
      userBiometrics: { ...state.userBiometrics, ...bio },
      hasSetBiometrics: true,
      dailyTargets: targets ? { ...state.dailyTargets, ...targets } : state.dailyTargets,
    }));
    const { userBiometrics, dailyTargets } = get();
    save("metrics", () => tracking.saveMetrics({ ...userBiometrics, targets: dailyTargets }));
  },

  deleteFoodMeal: (id) => {
    set((state) => ({ foodMeals: state.foodMeals.filter((m) => m.id !== id) }));
    save(`delete:${id}`, () => tracking.deleteMeals([id]));
  },
  /** Clears the meals of the day passed in (today's diary). */
  clearFoodMeals: (ids) => {
    set((state) => ({ foodMeals: state.foodMeals.filter((m) => !ids.includes(m.id)) }));
    if (ids.length > 0) save(`delete:${ids.join(",")}`, () => tracking.deleteMeals(ids));
  },
  addHydration: (liters) => {
    const before = todaysWater(get());
    const after = Math.min(6, Math.max(0, +(before + liters).toFixed(2)));
    if (after <= before) return;
    set({ hydrationLiters: after, hydrationDate: manilaDate() });
    const id = Crypto.randomUUID();
    const at = now();
    save(id, () => tracking.addWater(id, +(after - before).toFixed(2), at));
  },
}));
