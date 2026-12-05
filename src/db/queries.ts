import "server-only";

import { and, asc, desc, eq, gte, isNull, lte, ne, or, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db";
import {
  appointments,
  foodRoutines,
  medicineDoses,
  medicines,
  todos,
  vacations,
} from "@/db/schema";
import {
  daysBetween,
  formatClock,
  formatDay,
  formatInstant,
  ownerTimeZone,
} from "@/lib/time";
import type {
  AppointmentItem,
  DashboardData,
  FoodItem,
  MedicineItem,
  TodoItem,
  VacationItem,
} from "@/types/dashboard";

// All dashboard reads. Each is cached per table tag; writes call
// updateTag("<tag>"). "Today" is evaluated in Postgres in OWNER_TIMEZONE, and
// cacheLife("minutes") keeps those relative facts fresh.

const today = (tz: string) => sql`(now() AT TIME ZONE ${tz})::date`;
const todayDow = (tz: string) =>
  sql`EXTRACT(DOW FROM now() AT TIME ZONE ${tz})::smallint`;

export async function getFoodRoutines(): Promise<FoodItem[]> {
  "use cache";
  cacheTag("food");
  cacheLife("minutes");
  const tz = ownerTimeZone();

  const rows = await db
    .select({
      id: foodRoutines.id,
      name: foodRoutines.name,
      meal: foodRoutines.meal,
      timeOfDay: foodRoutines.timeOfDay,
      notes: foodRoutines.notes,
      channels: foodRoutines.channels,
      today: sql<boolean>`${todayDow(tz)} = ANY(${foodRoutines.daysOfWeek})`,
    })
    .from(foodRoutines)
    .where(eq(foodRoutines.active, true))
    .orderBy(asc(foodRoutines.timeOfDay));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    meal: r.meal,
    time: formatClock(r.timeOfDay),
    today: r.today,
    notes: r.notes,
    reminders: r.channels.length > 0,
  }));
}

export async function getMedicines(): Promise<MedicineItem[]> {
  "use cache";
  cacheTag("medicines");
  cacheLife("minutes");
  const tz = ownerTimeZone();

  const rows = await db
    .select({
      id: medicines.id,
      name: medicines.name,
      dosage: medicines.dosage,
      instructions: medicines.instructions,
      channels: medicines.channels,
      doseId: medicineDoses.id,
      doseTime: medicineDoses.timeOfDay,
      doseToday: sql<boolean>`${todayDow(tz)} = ANY(${medicineDoses.daysOfWeek})`,
    })
    .from(medicines)
    .leftJoin(medicineDoses, eq(medicineDoses.medicineId, medicines.id))
    .where(
      and(
        eq(medicines.active, true),
        lte(medicines.startDate, today(tz)),
        or(isNull(medicines.endDate), gte(medicines.endDate, today(tz))),
      ),
    )
    .orderBy(asc(medicines.name), asc(medicineDoses.timeOfDay));

  const byId = new Map<string, MedicineItem>();
  for (const r of rows) {
    let item = byId.get(r.id);
    if (!item) {
      item = {
        id: r.id,
        name: r.name,
        dosage: r.dosage,
        instructions: r.instructions,
        doses: [],
        reminders: r.channels.length > 0,
      };
      byId.set(r.id, item);
    }
    if (r.doseId && r.doseTime) {
      item.doses.push({
        id: r.doseId,
        time: formatClock(r.doseTime),
        today: Boolean(r.doseToday),
      });
    }
  }
  return [...byId.values()];
}

export async function getUpcomingAppointments(
  kind: "job" | "personal",
): Promise<AppointmentItem[]> {
  "use cache";
  cacheTag("appointments");
  cacheLife("minutes");
  const tz = ownerTimeZone();

  const rows = await db
    .select({
      id: appointments.id,
      title: appointments.title,
      startsAt: appointments.startsAt,
      location: appointments.location,
      url: appointments.url,
      channels: appointments.channels,
      isToday: sql<boolean>`(${appointments.startsAt} AT TIME ZONE ${tz})::date = ${today(tz)}`,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.kind, kind),
        eq(appointments.status, "scheduled"),
        gte(appointments.startsAt, sql`now() - interval '1 hour'`),
      ),
    )
    .orderBy(asc(appointments.startsAt))
    .limit(4);

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    ...formatInstant(r.startsAt, tz),
    isToday: r.isToday,
    location: r.location,
    url: r.url,
    reminders: r.channels.length > 0,
  }));
}

const budgetFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export async function getUpcomingVacations(): Promise<VacationItem[]> {
  "use cache";
  cacheTag("vacations");
  cacheLife("minutes");
  const tz = ownerTimeZone();

  const rows = await db
    .select({
      id: vacations.id,
      title: vacations.title,
      destination: vacations.destination,
      startDate: vacations.startDate,
      endDate: vacations.endDate,
      budgetCents: vacations.budgetCents,
      status: vacations.status,
      unsplashPhotoId: vacations.unsplashPhotoId,
      daysUntil: sql<number>`(${vacations.startDate} - ${today(tz)})::int`,
    })
    .from(vacations)
    .where(and(ne(vacations.status, "done"), gte(vacations.endDate, today(tz))))
    .orderBy(asc(vacations.startDate))
    .limit(3);

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    destination: r.destination,
    dates: `${formatDay(r.startDate)} – ${formatDay(r.endDate)}`,
    nights: daysBetween(r.startDate, r.endDate),
    daysUntil: Number(r.daysUntil),
    status: r.status,
    unsplashPhotoId: r.unsplashPhotoId,
    budget:
      r.budgetCents === null ? null : budgetFormat.format(r.budgetCents / 100),
  }));
}

export async function getTodos(): Promise<TodoItem[]> {
  "use cache";
  cacheTag("todos");
  cacheLife("minutes");
  const tz = ownerTimeZone();

  const rows = await db
    .select({
      id: todos.id,
      title: todos.title,
      dueDate: todos.dueDate,
      priority: todos.priority,
      done: todos.done,
      overdue: sql<boolean>`coalesce(NOT ${todos.done} AND ${todos.dueDate} < ${today(tz)}, false)`,
    })
    .from(todos)
    // Open items, plus anything completed in the last 24h so a toggle doesn't
    // make the row vanish.
    .where(
      or(
        eq(todos.done, false),
        gte(todos.completedAt, sql`now() - interval '24 hours'`),
      ),
    )
    .orderBy(
      asc(todos.done),
      desc(todos.priority),
      sql`${todos.dueDate} ASC NULLS LAST`,
      desc(todos.createdAt),
    )
    .limit(8);

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    due: r.dueDate ? formatDay(r.dueDate) : null,
    overdue: r.overdue,
    priority: r.priority,
    done: r.done,
  }));
}

export async function getDashboardData(): Promise<DashboardData> {
  const [
    food,
    medicineList,
    jobAppointments,
    personalAppointments,
    vacationList,
    todoList,
  ] = await Promise.all([
    getFoodRoutines(),
    getMedicines(),
    getUpcomingAppointments("job"),
    getUpcomingAppointments("personal"),
    getUpcomingVacations(),
    getTodos(),
  ]);
  return {
    food,
    medicines: medicineList,
    jobAppointments,
    personalAppointments,
    vacations: vacationList,
    todos: todoList,
  };
}
