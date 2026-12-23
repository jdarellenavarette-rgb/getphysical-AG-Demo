/** A local calendar day, as "YYYY-M-D", so sessions late at night count for the day they happened. */
const dayKey = (date: Date): string => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/**
 * Days in a row with at least one workout or run, counting back from today. A streak whose last
 * session was yesterday is still alive until today ends, so it reads 0 only after a full day off.
 */
export function dayStreak(sessionDates: readonly string[], today: Date = new Date()): number {
  const days = new Set(sessionDates.map((iso) => dayKey(new Date(iso))));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
