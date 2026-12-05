"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { todos } from "@/db/schema";
import { requireOwner } from "@/lib/session";

const toggleInput = z.object({ id: z.uuid(), done: z.boolean() });

/** Mark a todo done/undone from the home dashboard. Owner only. */
export async function toggleTodo(id: string, done: boolean): Promise<void> {
  await requireOwner();
  const input = toggleInput.parse({ id, done });

  await db
    .update(todos)
    .set({ done: input.done, completedAt: input.done ? new Date() : null })
    .where(eq(todos.id, input.id));

  updateTag("todos");
}
