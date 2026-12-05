import "server-only";

import { asc, eq, getTableColumns, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  appointments,
  foodRoutines,
  medicineDoses,
  medicines,
  todos,
  vacations,
} from "@/db/schema";
import { requireOwner } from "@/lib/session";
import { uuidSchema } from "@/lib/validation";

// Admin reads. Every function authorizes first (requireOwner) and is
// deliberately uncached: the owner should always see what's in the database.

export type FoodRow = typeof foodRoutines.$inferSelect;
export type MedicineRow = typeof medicines.$inferSelect & {
  doses: (typeof medicineDoses.$inferSelect)[];
};
export type AppointmentRow = typeof appointments.$inferSelect;
export type VacationRow = typeof vacations.$inferSelect;
export type TodoRow = typeof todos.$inferSelect;

const isUuid = (id: string | undefined): id is string =>
  uuidSchema.safeParse(id).success;

export async function getAdminCounts() {
  await requireOwner();
  const [row] = await db
    .execute<{
      food: number;
      medicines: number;
      job: number;
      personal: number;
      vacations: number;
      todos: number;
    }>(
      sql`
    SELECT
      (SELECT count(*)::int FROM ${foodRoutines} WHERE active) AS food,
      (SELECT count(*)::int FROM ${medicines} WHERE active) AS medicines,
      (SELECT count(*)::int FROM ${appointments} WHERE kind = 'job' AND status = 'scheduled' AND starts_at >= now()) AS job,
      (SELECT count(*)::int FROM ${appointments} WHERE kind = 'personal' AND status = 'scheduled' AND starts_at >= now()) AS personal,
      (SELECT count(*)::int FROM ${vacations} WHERE status <> 'done' AND end_date >= current_date) AS vacations,
      (SELECT count(*)::int FROM ${todos} WHERE NOT done) AS todos
  `,
    )
    .then((result) => result.rows);
  return (
    row ?? {
      food: 0,
      medicines: 0,
      job: 0,
      personal: 0,
      vacations: 0,
      todos: 0,
    }
  );
}

export async function listFood(): Promise<FoodRow[]> {
  await requireOwner();
  return db
    .select()
    .from(foodRoutines)
    .orderBy(asc(foodRoutines.timeOfDay), asc(foodRoutines.name));
}

export async function getFood(id: string | undefined): Promise<FoodRow | null> {
  await requireOwner();
  if (!isUuid(id)) return null;
  const [row] = await db
    .select()
    .from(foodRoutines)
    .where(eq(foodRoutines.id, id));
  return row ?? null;
}

export async function listMedicines(): Promise<MedicineRow[]> {
  await requireOwner();
  const meds = await db.select().from(medicines).orderBy(asc(medicines.name));
  if (meds.length === 0) return [];
  const doses = await db
    .select()
    .from(medicineDoses)
    .where(
      inArray(
        medicineDoses.medicineId,
        meds.map((m) => m.id),
      ),
    )
    .orderBy(asc(medicineDoses.timeOfDay));
  return meds.map((m) => ({
    ...m,
    doses: doses.filter((d) => d.medicineId === m.id),
  }));
}

export async function getMedicine(
  id: string | undefined,
): Promise<MedicineRow | null> {
  await requireOwner();
  if (!isUuid(id)) return null;
  const [med] = await db.select().from(medicines).where(eq(medicines.id, id));
  if (!med) return null;
  const doses = await db
    .select()
    .from(medicineDoses)
    .where(eq(medicineDoses.medicineId, id))
    .orderBy(asc(medicineDoses.timeOfDay));
  return { ...med, doses };
}

/** Upcoming first (soonest at the top), then past ones, most recent first. */
export async function listAppointments(
  kind: "job" | "personal",
): Promise<(AppointmentRow & { isPast: boolean })[]> {
  await requireOwner();
  return db
    .select({
      ...getTableColumns(appointments),
      isPast: sql<boolean>`${appointments.startsAt} < now()`,
    })
    .from(appointments)
    .where(eq(appointments.kind, kind))
    .orderBy(
      sql`(${appointments.startsAt} < now() - interval '1 hour')`,
      sql`CASE WHEN ${appointments.startsAt} >= now() - interval '1 hour' THEN ${appointments.startsAt} END ASC`,
      sql`${appointments.startsAt} DESC`,
    );
}

export async function getAppointment(
  id: string | undefined,
): Promise<AppointmentRow | null> {
  await requireOwner();
  if (!isUuid(id)) return null;
  const [row] = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, id));
  return row ?? null;
}

export async function listVacations(): Promise<VacationRow[]> {
  await requireOwner();
  return db.select().from(vacations).orderBy(asc(vacations.startDate));
}

export async function getVacation(
  id: string | undefined,
): Promise<VacationRow | null> {
  await requireOwner();
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(vacations).where(eq(vacations.id, id));
  return row ?? null;
}

export async function listTodos(): Promise<TodoRow[]> {
  await requireOwner();
  return db
    .select()
    .from(todos)
    .orderBy(
      asc(todos.done),
      sql`${todos.priority} DESC`,
      sql`${todos.dueDate} ASC NULLS LAST`,
      sql`${todos.createdAt} DESC`,
    );
}

export async function getTodo(id: string | undefined): Promise<TodoRow | null> {
  await requireOwner();
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(todos).where(eq(todos.id, id));
  return row ?? null;
}
