import { z } from "zod";

import {
  appointmentKind,
  appointmentStatus,
  mealType,
  notifyChannel,
  todoPriority,
  vacationStatus,
} from "@/db/schema";

// ---------------------------------------------------------------------------
// Form plumbing
// ---------------------------------------------------------------------------

export type FormState = {
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
} | null;

/**
 * FormData → plain object for zod. `arrays` collect repeated fields (checkbox
 * groups); `booleans` become true when the checkbox is present.
 */
export function readForm(
  data: FormData,
  {
    arrays = [],
    booleans = [],
  }: { arrays?: string[]; booleans?: string[] } = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of data.entries()) {
    if (
      typeof value !== "string" ||
      key.startsWith("$ACTION") ||
      arrays.includes(key)
    )
      continue;
    out[key] = value;
  }
  for (const key of arrays)
    out[key] = data.getAll(key).filter((v) => typeof v === "string");
  for (const key of booleans) out[key] = data.get(key) === "on";
  return out;
}

export function invalid(error: z.ZodError): FormState {
  return {
    message: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<
      string,
      string[] | undefined
    >,
  };
}

export const uuidSchema = z.uuid();

// ---------------------------------------------------------------------------
// Field schemas
// ---------------------------------------------------------------------------

const requiredText = (max: number) =>
  z.string().trim().min(1, "Required").max(max, `At most ${max} characters`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `At most ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));

const id = z
  .union([z.literal(""), z.uuid()])
  .optional()
  .transform((v) => v || null);

const clock = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Use HH:MM");

const days = z
  .array(z.coerce.number().int().min(0).max(6))
  .min(1, "Pick at least one day")
  .transform((list) => [...new Set(list)].sort((a, b) => a - b));

const channels = z
  .array(z.enum(notifyChannel.enumValues))
  .default([])
  .transform((list) => [...new Set(list)]);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const optionalDate = z
  .union([z.literal(""), isoDate])
  .optional()
  .transform((v) => v || null);

/** <input type="datetime-local"> value, interpreted in OWNER_TIMEZONE. */
const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Pick a date and time");

// ---------------------------------------------------------------------------
// Entity schemas
// ---------------------------------------------------------------------------

export const foodSchema = z.object({
  id,
  name: requiredText(120),
  meal: z.enum(mealType.enumValues),
  timeOfDay: clock,
  daysOfWeek: days,
  notes: optionalText(500),
  channels,
  active: z.boolean(),
});

export const doseSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
  timeOfDay: clock,
  daysOfWeek: days,
});

export const medicineSchema = z
  .object({
    id,
    name: requiredText(120),
    dosage: requiredText(80),
    instructions: optionalText(300),
    startDate: isoDate,
    endDate: optionalDate,
    channels,
    active: z.boolean(),
    doses: z
      .string()
      .transform((raw, ctx) => {
        try {
          return JSON.parse(raw) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: "Invalid intake times" });
          return z.NEVER;
        }
      })
      .pipe(z.array(doseSchema).max(12, "At most 12 intake times")),
  })
  .refine((m) => !m.endDate || m.endDate >= m.startDate, {
    path: ["endDate"],
    message: "End date must be on or after the start date",
  });

export const appointmentSchema = z
  .object({
    id,
    kind: z.enum(appointmentKind.enumValues),
    title: requiredText(160),
    startsAt: localDateTime,
    endsAt: z
      .union([z.literal(""), localDateTime])
      .optional()
      .transform((v) => v || null),
    location: optionalText(200),
    url: z
      .union([
        z.literal(""),
        z.url({ protocol: /^https?$/, message: "Use an http(s) link" }),
      ])
      .optional()
      .transform((v) => v || null),
    notes: optionalText(1000),
    status: z.enum(appointmentStatus.enumValues),
    remindMinutesBefore: z.coerce
      .number()
      .int()
      .min(0, "Can't be negative")
      .max(10080, "At most 7 days (10080 minutes)"),
    channels,
  })
  .refine((a) => !a.endsAt || a.endsAt >= a.startsAt, {
    path: ["endsAt"],
    message: "Must end after it starts",
  });

export const vacationSchema = z
  .object({
    id,
    title: requiredText(160),
    destination: requiredText(160),
    startDate: isoDate,
    endDate: isoDate,
    budget: z
      .union([
        z.literal(""),
        z.coerce.number().min(0, "Can't be negative").max(10_000_000),
      ])
      .optional()
      .transform((v) =>
        v === "" || v === undefined ? null : Math.round(v * 100),
      ),
    status: z.enum(vacationStatus.enumValues),
    unsplashPhotoId: z
      .union([
        z.literal(""),
        z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_-]{6,80}$/, "Paste only the id after photo-"),
      ])
      .optional()
      .transform((v) => v || null),
    notes: optionalText(1000),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "End date must be on or after the start date",
  });

export const todoSchema = z.object({
  id,
  title: requiredText(200),
  notes: optionalText(1000),
  dueDate: optionalDate,
  priority: z.enum(todoPriority.enumValues),
  done: z.boolean(),
});
