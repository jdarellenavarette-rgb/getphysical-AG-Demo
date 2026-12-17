/** Venues are in the Philippines, so booking times are shown in Philippine time whatever the phone's zone. */
const TIME_ZONE = "Asia/Manila";

const dayTime = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const time = new Intl.DateTimeFormat("en-PH", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-PH", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

/** "Sat, 20 Dec, 6:00 PM" */
export const formatDayTime = (iso: string): string => dayTime.format(new Date(iso));
/** "6:00 PM" */
export const formatTime = (iso: string): string => time.format(new Date(iso));
/** "Sat, 20 Dec" for a `YYYY-MM-DD` date. */
export const formatDay = (date: string): string => day.format(new Date(`${date}T00:00:00Z`));

const isoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
/** The `YYYY-MM-DD` date in the Philippines at that moment (now by default). */
export const manilaDate = (at: Date | string = new Date()): string => isoDay.format(new Date(at));
