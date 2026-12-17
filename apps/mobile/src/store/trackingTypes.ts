/** What the member app tracks: lifts, runs and other activities, meals, programs and body metrics. */

export interface LoggedSet {
  setNumber: number;
  weight: number;
  reps: number;
  isCompleted: boolean;
}

export interface LoggedExercise {
  id: string;
  name: string;
  targetCategory?: string;
  sets: LoggedSet[];
}

export interface LiftSession {
  id: string;
  title: string;
  date: string;
  durationSeconds: number;
  exercises: LoggedExercise[];
  totalVolumeKg: number;
  totalSets: number;
  isPR?: boolean;
}

export type MoveSportType =
  | "run"
  | "cycling"
  | "walk"
  | "hike"
  | "pickleball"
  | "tennis"
  | "boxing"
  | "basketball"
  | "swimming"
  | "hiit"
  | "rowing"
  | "yoga";

export interface MoveActivity {
  id: string;
  sport: MoveSportType;
  title: string;
  date: string;
  durationSeconds: number;
  distanceKm: number;
  paceMinKm: string;
  avgSpeedKmH?: number;
  caloriesBurned: number;
  routeCoords: [number, number][];
  /** Only set when a sensor actually reported it. */
  elevationM?: number;
  avgBpm?: number;
}

export interface FoodItemBreakdown {
  name: string;
  portion: string;
  cal: number;
  p: number;
  c: number;
  f: number;
}

export interface LoggedMeal {
  id: string;
  name: string;
  date: string;
  totalCal: number;
  totalP: number;
  totalC: number;
  totalF: number;
  items: FoodItemBreakdown[];
  oracleNotes?: string;
}

export interface ProgramExercise {
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
}

export interface ProgramDay {
  id: string;
  dayName: string;
  exercises: ProgramExercise[];
}

export interface TrainingProgram {
  id: string;
  title: string;
  description: string;
  days: ProgramDay[];
}

export interface UserBiometrics {
  age: number;
  gender: "male" | "female";
  heightCm: number;
  weightKg: number;
  activityLevel: "sedentary" | "light" | "moderate" | "heavy" | "athlete";
  goal: "hypertrophy" | "fat_loss" | "strength" | "endurance" | "maintenance";
  bmr: number;
  tdee: number;
  bmi: number;
}
