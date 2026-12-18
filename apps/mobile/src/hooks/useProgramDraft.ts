import { useState } from "react";
import type { ProgramDay, ProgramExercise } from "../store/trackingStore";
import { showAlert } from "../lib/alerts";

/** The days and exercises of a program being written, with the edits the builder offers. */
export function useProgramDraft() {
  const [days, setDays] = useState<ProgramDay[]>([
    {
      id: "day_1",
      dayName: "Day 1: Upper Push & Pull",
      exercises: [
        { name: "Barbell Bench Press", sets: 4, reps: 8, weightKg: 80 },
        { name: "Barbell Bent-Over Row", sets: 3, reps: 10, weightKg: 70 },
      ],
    },
    {
      id: "day_2",
      dayName: "Day 2: Lower & Core",
      exercises: [{ name: "Barbell Back Squat", sets: 4, reps: 6, weightKg: 120 }],
    },
  ]);

  const addDay = () => {
    setDays((prev) => [
      ...prev,
      {
        id: `day_${Date.now()}`,
        dayName: `Day ${prev.length + 1}: Split`,
        exercises: [{ name: "Overhead Press", sets: 3, reps: 10, weightKg: 40 }],
      },
    ]);
  };

  const removeDay = (dayIdx: number) => {
    if (days.length <= 1) return showAlert("Requirement", "A program must contain at least 1 day.");
    setDays((prev) => prev.filter((_, idx) => idx !== dayIdx));
  };

  const updateDayName = (dayIdx: number, val: string) => {
    setDays((prev) => prev.map((d, i) => (i === dayIdx ? { ...d, dayName: val } : d)));
  };

  const addExercise = (dayIdx: number) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? { ...d, exercises: [...d.exercises, { name: "New Exercise", sets: 3, reps: 10, weightKg: 50 }] }
          : d,
      ),
    );
  };

  const removeExercise = (dayIdx: number, exIdx: number) => {
    setDays((prev) =>
      prev.map((d, i) => {
        if (i !== dayIdx) return d;
        if (d.exercises.length <= 1) {
          showAlert("Requirement", "Each day must have at least 1 exercise.");
          return d;
        }
        return { ...d, exercises: d.exercises.filter((_, idx) => idx !== exIdx) };
      }),
    );
  };

  const updateExercise = (
    dayIdx: number,
    exIdx: number,
    field: keyof ProgramExercise,
    val: ProgramExercise[keyof ProgramExercise],
  ) => {
    setDays((prev) =>
      prev.map((d, i) =>
        i !== dayIdx
          ? d
          : { ...d, exercises: d.exercises.map((ex, eIdx) => (eIdx === exIdx ? { ...ex, [field]: val } : ex)) },
      ),
    );
  };

  return { days, addDay, removeDay, updateDayName, addExercise, removeExercise, updateExercise };
}
