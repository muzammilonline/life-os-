"use server";

import { and, eq, notInArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { medicineDoses, medicines } from "@/db/schema";
import { txDb } from "@/db/tx";
import { attemptWrite } from "@/lib/admin-actions";
import { requireOwner } from "@/lib/session";
import {
  invalid,
  medicineSchema,
  readForm,
  uuidSchema,
  type FormState,
} from "@/lib/validation";

const BASE = "/admin/medicines";

export async function saveMedicine(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();
  const parsed = medicineSchema.safeParse(
    readForm(formData, { arrays: ["channels"], booleans: ["active"] }),
  );
  if (!parsed.success) return invalid(parsed.error);
  const { id, doses, ...values } = parsed.data;

  let savedId = id;
  const result = await attemptWrite(() =>
    txDb.transaction(async (tx) => {
      let medicineId: string;
      if (id) {
        const updated = await tx
          .update(medicines)
          .set(values)
          .where(eq(medicines.id, id))
          .returning({ id: medicines.id });
        if (updated.length === 0) throw new Error("Medicine not found");
        medicineId = id;
      } else {
        const [row] = await tx
          .insert(medicines)
          .values(values)
          .returning({ id: medicines.id });
        if (!row) throw new Error("Insert failed");
        medicineId = row.id;
      }
      savedId = medicineId;

      // Diff the intake times instead of replacing them, so a dose keeps its id
      // (the reminder log's idempotency key) when it's edited.
      const keep = doses.flatMap((d) => (d.id ? [d.id] : []));
      await tx
        .delete(medicineDoses)
        .where(
          and(
            eq(medicineDoses.medicineId, medicineId),
            keep.length > 0 ? notInArray(medicineDoses.id, keep) : undefined,
          ),
        );
      for (const dose of doses) {
        const fields = {
          timeOfDay: dose.timeOfDay,
          daysOfWeek: dose.daysOfWeek,
        };
        if (dose.id) {
          await tx
            .update(medicineDoses)
            .set(fields)
            .where(
              and(
                eq(medicineDoses.id, dose.id),
                eq(medicineDoses.medicineId, medicineId),
              ),
            );
        } else {
          await tx.insert(medicineDoses).values({ medicineId, ...fields });
        }
      }
    }),
  );
  if (result !== "ok") return result;

  updateTag("medicines");
  redirect(`${BASE}?saved=${savedId}`);
}

export async function deleteMedicine(id: string): Promise<void> {
  await requireOwner();
  // Doses go with it (ON DELETE CASCADE).
  await db.delete(medicines).where(eq(medicines.id, uuidSchema.parse(id)));
  updateTag("medicines");
  redirect(BASE);
}
