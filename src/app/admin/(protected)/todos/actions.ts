"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { todos } from "@/db/schema";
import { attemptWrite } from "@/lib/admin-actions";
import { requireOwner } from "@/lib/session";
import {
  invalid,
  readForm,
  todoSchema,
  uuidSchema,
  type FormState,
} from "@/lib/validation";

const BASE = "/admin/todos";

export async function saveTodo(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireOwner();
  const parsed = todoSchema.safeParse(
    readForm(formData, { booleans: ["done"] }),
  );
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...rest } = parsed.data;

  let savedId = id;
  const result = await attemptWrite(async () => {
    if (id) {
      // Keep the original completion time when a done item is re-saved.
      const [current] = await db
        .select({ done: todos.done, completedAt: todos.completedAt })
        .from(todos)
        .where(eq(todos.id, id));
      const completedAt = rest.done
        ? current?.done
          ? current.completedAt
          : new Date()
        : null;
      await db
        .update(todos)
        .set({ ...rest, completedAt })
        .where(eq(todos.id, id));
    } else {
      const [row] = await db
        .insert(todos)
        .values({ ...rest, completedAt: rest.done ? new Date() : null })
        .returning({ id: todos.id });
      savedId = row?.id ?? null;
    }
  });
  if (result !== "ok") return result;

  updateTag("todos");
  redirect(`${BASE}?saved=${savedId}`);
}

export async function deleteTodo(id: string): Promise<void> {
  await requireOwner();
  await db.delete(todos).where(eq(todos.id, uuidSchema.parse(id)));
  updateTag("todos");
  redirect(BASE);
}
