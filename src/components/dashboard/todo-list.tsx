"use client";

import { Check } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { toggleTodo } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { Priority, TodoItem } from "@/types/dashboard";

const priorityDot: Record<Priority, string> = {
  high: "bg-danger",
  med: "bg-warning",
  low: "bg-muted",
};

/**
 * `live`: toggles are saved through a Server Action with an optimistic update.
 * Preview mode (sample data): toggles only change local state.
 */
export function TodoList({
  items,
  live,
}: {
  items: TodoItem[];
  live: boolean;
}) {
  const [local, setLocal] = useState(items);
  const source = live ? items : local;
  const [optimistic, applyOptimistic] = useOptimistic(
    source,
    (state, change: { id: string; done: boolean }) =>
      state.map((t) => (t.id === change.id ? { ...t, done: change.done } : t)),
  );
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onToggle(id: string, done: boolean) {
    setError(null);
    if (!live) {
      setLocal((prev) => prev.map((t) => (t.id === id ? { ...t, done } : t)));
      return;
    }
    startTransition(async () => {
      applyOptimistic({ id, done });
      try {
        await toggleTodo(id, done);
      } catch {
        setError("Couldn't save that change. Try again.");
      }
    });
  }

  return (
    <>
      <ul className="space-y-1.5">
        {optimistic.map((todo) => (
          <li key={todo.id}>
            <label className="group flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface sm:py-2">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={todo.done}
                onChange={(e) => onToggle(todo.id, e.target.checked)}
              />
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 border-border-strong bg-card transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent",
                  todo.done && "border-accent bg-accent",
                )}
              >
                {todo.done ? (
                  <Check
                    className="size-3.5 text-on-accent"
                    strokeWidth={2.5}
                  />
                ) : null}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-[15px] font-medium break-words transition-colors sm:text-sm",
                    todo.done && "font-normal text-muted line-through",
                  )}
                >
                  {todo.title}
                </span>
                {todo.due ? (
                  <span
                    className={cn(
                      "text-[13px] sm:text-xs",
                      todo.overdue ? "font-medium text-danger" : "text-muted",
                    )}
                  >
                    {todo.overdue ? "Overdue · " : "Due "}
                    {todo.due}
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-2 size-2 shrink-0 rounded-full",
                  priorityDot[todo.priority],
                )}
                title={`${todo.priority} priority`}
              />
            </label>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-2 text-[13px] text-danger sm:text-xs">
          {error}
        </p>
      ) : null}
    </>
  );
}
