import type { MoveSportType } from "../../store/trackingStore";

export const SPORTS_LIST: { id: MoveSportType; label: string; rateKcal: number }[] = [
  { id: "run", label: "Run", rateKcal: 68 },
  { id: "cycling", label: "Ride", rateKcal: 45 },
  { id: "walk", label: "Walk", rateKcal: 38 },
  { id: "pickleball", label: "Pickleball", rateKcal: 52 },
  { id: "tennis", label: "Tennis", rateKcal: 60 },
  { id: "boxing", label: "Boxing", rateKcal: 75 },
  { id: "basketball", label: "Hoops", rateKcal: 70 },
  { id: "swimming", label: "Swim", rateKcal: 65 },
  { id: "hiit", label: "HIIT", rateKcal: 80 },
  { id: "rowing", label: "Row", rateKcal: 62 },
  { id: "yoga", label: "Yoga", rateKcal: 30 },
];
