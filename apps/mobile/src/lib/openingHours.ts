/**
 * Reading a venue's listed opening hours, as owners type them in the Business Suite:
 * "6 AM – 10 PM", "Mon–Sun, 5:00 AM – 11:00 PM", "Mon-Fri 6am-10pm, Sat-Sun 8am-6pm",
 * "Daily 6AM-10PM", "6 PM - 2 AM", "24/7". Times are Philippine time.
 */

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
type Day = (typeof DAYS)[number];

const MANILA_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Manila",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DAY = "(sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?";
const DASH = "\\s*(?:-|–|—|to)\\s*";
const TIME = "(?:\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)?|noon|midnight)";
const TOKENS = new RegExp(
  [
    `(?<range>${DAY}${DASH}${DAY})`,
    "(?<named>daily|every\\s*day|everyday|weekdays|weekends)",
    `(?<single>\\b${DAY})`,
    "(?<allDay>24\\s*/\\s*7|24\\s*h(?:ou)?rs?|24\\s*hours|open\\s*24)",
    `(?<times>${TIME}${DASH}${TIME})`,
  ].join("|"),
  "g",
);

/** "6", "6:30", "6AM", "10:00 PM", "22:00", "noon", "midnight" → minutes after midnight; null when not a time. */
function minutesOf(text: string): number | null {
  const t = text.trim().toLowerCase();
  if (t === "noon") return 12 * 60;
  if (t === "midnight") return 0;
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  const half = m[3]?.replace(/\./g, "");
  if (hour > 24 || minute > 59) return null;
  if (half === "pm" && hour < 12) hour += 12;
  if (half === "am" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

function dayRange(from: Day, to: Day): Day[] {
  const days: Day[] = [];
  for (let i = DAYS.indexOf(from); ; i = (i + 1) % 7) {
    days.push(DAYS[i]!);
    if (DAYS[i] === to || days.length === 7) return days;
  }
}

const dayOf = (word: string): Day | null => DAYS.find((d) => word.startsWith(d)) ?? null;

interface Rule {
  days: Day[] | null;
  open: number;
  close: number;
}

/** The opening rules in the text, each with the days it applies to (null: every day). */
function rulesOf(hours: string): Rule[] {
  const text = hours.toLowerCase();
  const rules: Rule[] = [];
  let days: Day[] | null = null;
  for (const match of text.matchAll(TOKENS)) {
    const g = match.groups ?? {};
    if (g.range) {
      const [from, to] = g.range.split(new RegExp(DASH)).map((part) => dayOf(part.trim()));
      if (from && to) days = dayRange(from, to);
    } else if (g.named) {
      days = g.named.startsWith("weekdays")
        ? dayRange("mon", "fri")
        : g.named.startsWith("weekends")
          ? ["sat", "sun"]
          : null;
    } else if (g.single) {
      const day = dayOf(g.single);
      // "Mon, Wed, Fri": a list of single days adds up.
      if (day) days = days && rules.every((r) => r.days !== days) ? [...days, day] : [day];
    } else if (g.allDay) {
      rules.push({ days, open: 0, close: 24 * 60 });
    } else if (g.times) {
      const [start, end] = g.times.split(new RegExp(DASH));
      const open = minutesOf(start ?? "");
      const close = minutesOf(end ?? "");
      if (open != null && close != null) rules.push({ days, open, close });
    }
  }
  return rules;
}

/**
 * Whether the venue is open at that moment, from its listed hours. Null when the hours can't be read;
 * the venue's own open/closed switch then decides.
 */
export function isOpenAt(hours: string | null, at: Date = new Date()): boolean | null {
  if (!hours) return null;
  const rules = rulesOf(hours);
  if (rules.length === 0) return null;
  const parts = Object.fromEntries(MANILA_CLOCK.formatToParts(at).map((p) => [p.type, p.value]));
  const today = dayOf((parts.weekday ?? "").toLowerCase());
  if (!today) return null;
  const yesterday = DAYS[(DAYS.indexOf(today) + 6) % 7]!;
  const now = Number(parts.hour ?? 0) * 60 + Number(parts.minute ?? 0);
  return rules.some((rule) => {
    const on = (day: Day) => rule.days === null || rule.days.includes(day);
    if (rule.open === 0 && rule.close === 24 * 60) return on(today);
    if (rule.close > rule.open) return on(today) && now >= rule.open && now < rule.close;
    // Past midnight ("6 PM – 2 AM"): the early hours belong to the night before.
    return (on(today) && now >= rule.open) || (on(yesterday) && now < rule.close);
  });
}
