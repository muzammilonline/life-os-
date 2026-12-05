"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { vacations } from "@/db/schema";
import { attemptWrite } from "@/lib/admin-actions";
import { requireOwner } from "@/lib/session";
import {
  invalid,
  readForm,
  uuidSchema,
  vacationSchema,
  type FormState,
} from "@/lib/validation";

const BASE = "/admin/vacations";

export async function saveVacation(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();
  const parsed = vacationSchema.safeParse(readForm(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, budget, ...rest } = parsed.data;
  const values = { ...rest, budgetCents: budget };

  let savedId = id;
  const result = await attemptWrite(async () => {
    if (id) {
      await db.update(vacations).set(values).where(eq(vacations.id, id));
    } else {
      const [row] = await db
        .insert(vacations)
        .values(values)
        .returning({ id: vacations.id });
      savedId = row?.id ?? null;
    }
  });
  if (result !== "ok") return result;

  updateTag("vacations");
  redirect(`${BASE}?saved=${savedId}`);
}

export async function deleteVacation(id: string): Promise<void> {
  await requireOwner();
  await db.delete(vacations).where(eq(vacations.id, uuidSchema.parse(id)));
  updateTag("vacations");
  redirect(BASE);
}
