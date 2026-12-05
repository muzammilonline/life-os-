// Seeds sample Life OS data so the dashboard and admin have something to show.
// Idempotent: every row has a fixed id and is upserted, so re-running updates
// in place (appointment/vacation/todo dates are re-anchored to "now").
// Run with `pnpm db:seed` after `pnpm db:migrate`.
//
// Builds its own client rather than importing src/db/index.ts, which is
// `server-only` and can't be loaded outside Next.

import { neon } from "@neondatabase/serverless";
import { getTableColumns, sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";

import { fromZonedInputValue, ownerTimeZone, toZonedDate } from "../lib/time";
import { loadEnv, missingDatabaseUrlMessage } from "./load-env";
import * as schema from "./schema";
import {
  appointments,
  foodRoutines,
  medicineDoses,
  medicines,
  todos,
  vacations,
} from "./schema";

const databaseUrl = loadEnv();
if (!databaseUrl) throw new Error(missingDatabaseUrlMessage);
const db = drizzle(neon(databaseUrl), { schema });

// Dates are anchored to the owner's calendar (OWNER_TIMEZONE, default
// Asia/Dubai), so "9:00" below means 9:00 local time.
const tz = ownerTimeZone();
const DAY = 86_400_000;
const now = Date.now();
const isoDate = (d: number) => toZonedDate(new Date(now + d * DAY), tz);
const inDays = (d: number, hour = 10) =>
  fromZonedInputValue(`${isoDate(d)}T${String(hour).padStart(2, "0")}:00`, tz);

const seedFood = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    name: "Oats, banana & green tea",
    meal: "breakfast",
    timeOfDay: "08:00",
    channels: ["email"],
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    name: "Grilled chicken salad",
    meal: "lunch",
    timeOfDay: "13:30",
    channels: [],
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    name: "Greek yogurt & almonds",
    meal: "snack",
    timeOfDay: "17:00",
    daysOfWeek: [1, 2, 3, 4, 5],
    channels: [],
  },
  {
    id: "00000000-0000-4000-8000-000000000104",
    name: "Daal, rice & vegetables",
    meal: "dinner",
    timeOfDay: "20:00",
    channels: ["email"],
  },
] satisfies (typeof foodRoutines.$inferInsert)[];

const seedMedicines = [
  {
    id: "00000000-0000-4000-8000-000000000201",
    name: "Vitamin D3",
    dosage: "1000 IU",
    instructions: "With breakfast",
    channels: ["email", "sms"],
  },
  {
    id: "00000000-0000-4000-8000-000000000202",
    name: "Omega-3",
    dosage: "1 capsule",
    instructions: "After meals",
    channels: ["email"],
  },
] satisfies (typeof medicines.$inferInsert)[];

const seedDoses = [
  {
    id: "00000000-0000-4000-8000-000000000211",
    medicineId: seedMedicines[0].id,
    timeOfDay: "08:15",
  },
  {
    id: "00000000-0000-4000-8000-000000000221",
    medicineId: seedMedicines[1].id,
    timeOfDay: "13:45",
  },
  {
    id: "00000000-0000-4000-8000-000000000222",
    medicineId: seedMedicines[1].id,
    timeOfDay: "20:15",
  },
] satisfies (typeof medicineDoses.$inferInsert)[];

const seedAppointments = [
  {
    id: "00000000-0000-4000-8000-000000000301",
    kind: "job",
    title: "Frontend interview: Acme Corp",
    startsAt: inDays(2, 9),
    location: "Google Meet",
    remindMinutesBefore: 60,
    channels: ["email", "sms"],
  },
  {
    id: "00000000-0000-4000-8000-000000000302",
    kind: "job",
    title: "Client sprint review",
    startsAt: inDays(5, 11),
    location: "Zoom",
    remindMinutesBefore: 30,
    channels: ["email"],
  },
  {
    id: "00000000-0000-4000-8000-000000000311",
    kind: "personal",
    title: "Dentist check-up",
    startsAt: inDays(3, 12),
    location: "City Dental Clinic",
    remindMinutesBefore: 120,
    channels: ["sms"],
  },
  {
    id: "00000000-0000-4000-8000-000000000312",
    kind: "personal",
    title: "Gym: leg day",
    startsAt: inDays(1, 14),
    remindMinutesBefore: 30,
    channels: [],
  },
] satisfies (typeof appointments.$inferInsert)[];

const seedVacations = [
  {
    id: "00000000-0000-4000-8000-000000000401",
    title: "Northern Areas road trip",
    destination: "Hunza Valley",
    startDate: isoDate(30),
    endDate: isoDate(37),
    budgetCents: 150_000,
    status: "planned",
  },
  {
    id: "00000000-0000-4000-8000-000000000402",
    title: "Long weekend by the sea",
    destination: "Istanbul",
    startDate: isoDate(90),
    endDate: isoDate(94),
    status: "idea",
  },
] satisfies (typeof vacations.$inferInsert)[];

const seedTodos = [
  {
    id: "00000000-0000-4000-8000-000000000501",
    title: "Update portfolio case study",
    priority: "high",
    dueDate: isoDate(1),
  },
  {
    id: "00000000-0000-4000-8000-000000000502",
    title: "Renew domain name",
    priority: "med",
    dueDate: isoDate(7),
  },
  {
    id: "00000000-0000-4000-8000-000000000503",
    title: "Book Hunza hotel",
    priority: "med",
    dueDate: isoDate(10),
  },
  {
    id: "00000000-0000-4000-8000-000000000504",
    title: "Read one chapter",
    priority: "low",
    done: true,
    completedAt: new Date(now),
  },
] satisfies (typeof todos.$inferInsert)[];

/** `SET col = excluded.col` for every non-key column, so re-runs update in place. */
function excludedSet(table: PgTable) {
  const set: Record<string, SQL> = {};
  for (const [key, column] of Object.entries(getTableColumns(table))) {
    if (key === "id" || key === "createdAt") continue;
    set[key] = sql.raw(`excluded."${column.name}"`);
  }
  return set;
}

async function upsert<T extends PgTable & { id: AnyPgColumn }>(
  table: T,
  rows: T["$inferInsert"][],
) {
  await db
    .insert(table)
    .values(rows)
    .onConflictDoUpdate({ target: table.id, set: excludedSet(table) });
}

async function main() {
  await upsert(foodRoutines, seedFood);
  await upsert(medicines, seedMedicines);
  await upsert(medicineDoses, seedDoses);
  await upsert(appointments, seedAppointments);
  await upsert(vacations, seedVacations);
  await upsert(todos, seedTodos);
  console.log(
    `Seeded ${seedFood.length} food routines, ${seedMedicines.length} medicines (${seedDoses.length} doses), ` +
      `${seedAppointments.length} appointments, ${seedVacations.length} vacations, ${seedTodos.length} todos.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
