"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Check } from "lucide-react";
import { useOptimistic, useRef, useState, useTransition } from "react";

import { toggleTodo } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { Priority, TodoItem } from "@/types/dashboard";

gsap.registerPlugin(useGSAP);

const GLOW = "rgb(99 102 241";
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  const scope = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const firstRun = useRef(true);
  const { contextSafe } = useGSAP({ scope });

  const doneCount = optimistic.filter((t) => t.done).length;
  const total = optimistic.length;
  const ratio = total === 0 ? 0 : doneCount / total;

  // Progress bar: tween the fill to the new ratio (scaleX, GPU-only). A full
  // list gets a short success glow.
  useGSAP(
    () => {
      const bar = fill.current;
      if (!bar) return;
      const instant = firstRun.current || reducedMotion();
      firstRun.current = false;
      gsap.to(bar, {
        scaleX: ratio,
        duration: instant ? 0 : 0.7,
        ease: "power3.out",
      });
      if (ratio === 1 && !instant) {
        gsap.fromTo(
          bar,
          { boxShadow: "0 0 0px 0px rgb(16 185 129 / 0)" },
          {
            boxShadow: "0 0 14px 2px rgb(16 185 129 / 0.55)",
            duration: 0.35,
            yoyo: true,
            repeat: 1,
            clearProps: "boxShadow",
          },
        );
      }
    },
    { scope, dependencies: [ratio] },
  );

  // Tactile feedback, attached to the existing toggle (saving is unchanged):
  // an elastic pop on the checkbox and a soft glow around the row.
  const playTick = contextSafe((input: HTMLInputElement, done: boolean) => {
    if (reducedMotion()) return;
    const box = input.nextElementSibling;
    const row = input.closest("label");
    if (done) {
      gsap.fromTo(
        box,
        { scale: 0.55 },
        { scale: 1, duration: 0.7, ease: "elastic.out(1.1, 0.35)" },
      );
      gsap.fromTo(
        row,
        {
          boxShadow: `0 0 0 2px ${GLOW} / 0.45), 0 0 18px 2px ${GLOW} / 0.25)`,
        },
        {
          boxShadow: `0 0 0 0px ${GLOW} / 0), 0 0 0px 0px ${GLOW} / 0)`,
          duration: 0.8,
          ease: "power2.out",
          clearProps: "boxShadow",
        },
      );
    } else {
      gsap.fromTo(
        box,
        { scale: 0.8 },
        { scale: 1, duration: 0.3, ease: "back.out(2)" },
      );
    }
  });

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
    <div ref={scope}>
      <div className="mb-3 flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Todos completed"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={doneCount}
          className="h-2 flex-1 overflow-hidden rounded-full bg-surface-strong"
        >
          <div
            ref={fill}
            className="h-full w-full origin-left rounded-full bg-linear-to-r from-accent to-accent-2"
            // Start empty; GSAP owns the transform from here on.
            style={{ transform: "scaleX(0)" }}
          />
        </div>
        <span className="shrink-0 text-[13px] font-medium text-muted tabular-nums sm:text-xs">
          {doneCount}/{total} done
        </span>
      </div>
      <ul className="space-y-1.5">
        {optimistic.map((todo) => (
          <li key={todo.id}>
            <label className="group flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface sm:py-2">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={todo.done}
                onChange={(e) => {
                  playTick(e.currentTarget, e.currentTarget.checked);
                  onToggle(todo.id, e.currentTarget.checked);
                }}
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
    </div>
  );
}
