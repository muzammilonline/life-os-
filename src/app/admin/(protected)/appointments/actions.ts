"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { appointments } from "@/db/schema";
import { attemptWrite } from "@/lib/admin-actions";
import { requireOwner } from "@/lib/session";
import { fromZonedInputValue, ownerTimeZone } from "@/lib/time";
import {
  appointmentSchema,
  invalid,
  readForm,
  uuidSchema,
  type FormState,
} from "@/lib/validation";

export async function saveAppointment(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();
  const parsed = appointmentSchema.safeParse(
    readForm(formData, { arrays: ["channels"] }),
  );
  if (!parsed.success) return invalid(parsed.error);
  const { id, startsAt, endsAt, ...rest } = parsed.data;

  // Form times are wall-clock times in the owner's timezone.
  const tz = ownerTimeZone();
  const values = {
    ...rest,
    startsAt: fromZonedInputValue(startsAt, tz),
    endsAt: endsAt ? fromZonedInputValue(endsAt, tz) : null,
  };

  let savedId = id;
  const result = await attemptWrite(async () => {
    if (id) {
      await db.update(appointments).set(values).where(eq(appointments.id, id));
    } else {
      const [row] = await db
        .insert(appointments)
        .values(values)
        .returning({ id: appointments.id });
      savedId = row?.id ?? null;
    }
  });
  if (result !== "ok") return result;

  updateTag("appointments");
  redirect(`/admin/appointments/${values.kind}?saved=${savedId}`);
}

export async function deleteAppointment(
  id: string,
  kind: "job" | "personal",
): Promise<void> {
  await requireOwner();
  await db
    .delete(appointments)
    .where(eq(appointments.id, uuidSchema.parse(id)));
  updateTag("appointments");
  redirect(`/admin/appointments/${kind === "job" ? "job" : "personal"}`);
}
