"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { foodRoutines } from "@/db/schema";
import { attemptWrite } from "@/lib/admin-actions";
import { requireOwner } from "@/lib/session";
import {
  foodSchema,
  invalid,
  readForm,
  uuidSchema,
  type FormState,
} from "@/lib/validation";

const BASE = "/admin/food";

export async function saveFood(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();
  const parsed = foodSchema.safeParse(
    readForm(formData, {
      arrays: ["daysOfWeek", "channels"],
      booleans: ["active"],
    }),
  );
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...values } = parsed.data;

  let savedId = id;
  const result = await attemptWrite(async () => {
    if (id) {
      await db.update(foodRoutines).set(values).where(eq(foodRoutines.id, id));
    } else {
      const [row] = await db
        .insert(foodRoutines)
        .values(values)
        .returning({ id: foodRoutines.id });
      savedId = row?.id ?? null;
    }
  });
  if (result !== "ok") return result;

  updateTag("food");
  redirect(`${BASE}?saved=${savedId}`);
}

export async function deleteFood(id: string): Promise<void> {
  await requireOwner();
  await db
    .delete(foodRoutines)
    .where(eq(foodRoutines.id, uuidSchema.parse(id)));
  updateTag("food");
  redirect(BASE);
}
