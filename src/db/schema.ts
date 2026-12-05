import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const notifyChannel = pgEnum("notify_channel", ["email", "sms"]);
export const mealType = pgEnum("meal_type", [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
]);
export const appointmentKind = pgEnum("appointment_kind", ["job", "personal"]);
export const appointmentStatus = pgEnum("appointment_status", [
  "scheduled",
  "done",
  "cancelled",
]);
export const vacationStatus = pgEnum("vacation_status", [
  "idea",
  "planned",
  "booked",
  "done",
]);
export const todoPriority = pgEnum("todo_priority", ["low", "med", "high"]);
export const notificationSource = pgEnum("notification_source", [
  "food",
  "medicine_dose",
  "appointment",
]);
export const notificationStatus = pgEnum("notification_status", [
  "pending",
  "sent",
  "failed",
]);

// ---------------------------------------------------------------------------
// Shared columns
// ---------------------------------------------------------------------------

const id = () => uuid("id").primaryKey().defaultRandom();

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Empty array = no reminders for this item. */
const channels = () =>
  notifyChannel("channels")
    .array()
    .notNull()
    .default(sql`'{}'::notify_channel[]`);

/** 0 = Sunday … 6 = Saturday, matching Postgres `EXTRACT(DOW ...)`. */
const daysOfWeek = () =>
  smallint("days_of_week")
    .array()
    .notNull()
    .default(sql`'{0,1,2,3,4,5,6}'::smallint[]`);

const validDays = (column: string) =>
  sql`${sql.raw(column)} <@ '{0,1,2,3,4,5,6}'::smallint[] AND cardinality(${sql.raw(column)}) > 0`;

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const foodRoutines = pgTable(
  "food_routines",
  {
    id: id(),
    name: text("name").notNull(),
    meal: mealType("meal").notNull(),
    timeOfDay: time("time_of_day").notNull(),
    daysOfWeek: daysOfWeek(),
    notes: text("notes"),
    channels: channels(),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("food_routines_days_valid", validDays("days_of_week")),
    index("food_routines_time_idx").on(t.timeOfDay),
  ],
);

export const medicines = pgTable(
  "medicines",
  {
    id: id(),
    name: text("name").notNull(),
    dosage: text("dosage").notNull(),
    instructions: text("instructions"),
    startDate: date("start_date").notNull().defaultNow(),
    endDate: date("end_date"),
    channels: channels(),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  () => [
    check(
      "medicines_dates_valid",
      sql`end_date IS NULL OR end_date >= start_date`,
    ),
  ],
);

export const medicineDoses = pgTable(
  "medicine_doses",
  {
    id: id(),
    medicineId: uuid("medicine_id")
      .notNull()
      .references(() => medicines.id, { onDelete: "cascade" }),
    timeOfDay: time("time_of_day").notNull(),
    daysOfWeek: daysOfWeek(),
    ...timestamps,
  },
  (t) => [
    check("medicine_doses_days_valid", validDays("days_of_week")),
    index("medicine_doses_medicine_idx").on(t.medicineId),
  ],
);

export const appointments = pgTable(
  "appointments",
  {
    id: id(),
    kind: appointmentKind("kind").notNull(),
    title: text("title").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    location: text("location"),
    url: text("url"),
    notes: text("notes"),
    status: appointmentStatus("status").notNull().default("scheduled"),
    remindMinutesBefore: integer("remind_minutes_before").notNull().default(60),
    channels: channels(),
    ...timestamps,
  },
  (t) => [
    check(
      "appointments_ends_after_start",
      sql`ends_at IS NULL OR ends_at >= starts_at`,
    ),
    check(
      "appointments_remind_range",
      sql`remind_minutes_before BETWEEN 0 AND 10080`,
    ),
    index("appointments_kind_starts_idx").on(t.kind, t.startsAt),
  ],
);

export const vacations = pgTable(
  "vacations",
  {
    id: id(),
    title: text("title").notNull(),
    destination: text("destination").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    budgetCents: integer("budget_cents"),
    notes: text("notes"),
    unsplashPhotoId: text("unsplash_photo_id"),
    status: vacationStatus("status").notNull().default("idea"),
    ...timestamps,
  },
  (t) => [
    check("vacations_dates_valid", sql`end_date >= start_date`),
    check(
      "vacations_budget_non_negative",
      sql`budget_cents IS NULL OR budget_cents >= 0`,
    ),
    index("vacations_start_idx").on(t.startDate),
  ],
);

export const todos = pgTable(
  "todos",
  {
    id: id(),
    title: text("title").notNull(),
    notes: text("notes"),
    dueDate: date("due_date"),
    priority: todoPriority("priority").notNull().default("med"),
    done: boolean("done").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check(
      "todos_completed_consistent",
      sql`(done AND completed_at IS NOT NULL) OR (NOT done AND completed_at IS NULL)`,
    ),
    index("todos_done_due_idx").on(t.done, t.dueDate),
  ],
);

/**
 * One row per (item, occurrence, channel). The unique index is the idempotency
 * key: the reminder job claims an occurrence with INSERT ... ON CONFLICT DO
 * NOTHING, so overlapping or repeated cron runs never send the same alert twice.
 */
export const notificationLog = pgTable(
  "notification_log",
  {
    id: id(),
    sourceType: notificationSource("source_type").notNull(),
    sourceId: uuid("source_id").notNull(),
    occurrenceAt: timestamp("occurrence_at", { withTimezone: true }).notNull(),
    channel: notifyChannel("channel").notNull(),
    status: notificationStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("notification_log_occurrence_uq").on(
      t.sourceType,
      t.sourceId,
      t.occurrenceAt,
      t.channel,
    ),
    index("notification_log_status_idx").on(t.status),
  ],
);
