import type {
  appointmentStatus,
  mealType,
  notifyChannel,
  todoPriority,
  vacationStatus,
} from "@/db/schema";

// Labels for enum-backed selects. Type-checked against the DB enums, and safe
// to import from client components (type-only schema import).

type Values<T extends { enumValues: readonly string[] }> =
  T["enumValues"][number];

export const MEAL_LABELS = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
} satisfies Record<Values<typeof mealType>, string>;

export const APPOINTMENT_STATUS_LABELS = {
  scheduled: "Scheduled",
  done: "Done",
  cancelled: "Cancelled",
} satisfies Record<Values<typeof appointmentStatus>, string>;

export const VACATION_STATUS_LABELS = {
  idea: "Idea",
  planned: "Planned",
  booked: "Booked",
  done: "Done",
} satisfies Record<Values<typeof vacationStatus>, string>;

export const PRIORITY_LABELS = {
  low: "Low",
  med: "Medium",
  high: "High",
} satisfies Record<Values<typeof todoPriority>, string>;

export const CHANNEL_LABELS = {
  email: "Email",
  sms: "SMS",
} satisfies Record<Values<typeof notifyChannel>, string>;

/** Index = Postgres DOW (0 = Sunday). */
export const WEEKDAYS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export function formatDays(days: number[]): string {
  if (days.length === 7) return "Every day";
  const set = new Set(days);
  if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d)))
    return "Weekdays";
  if (set.size === 2 && set.has(0) && set.has(6)) return "Weekends";
  return [...days]
    .sort((a, b) => a - b)
    .map((d) => WEEKDAYS[d])
    .join(", ");
}
