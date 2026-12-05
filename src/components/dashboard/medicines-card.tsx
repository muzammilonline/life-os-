import { Clock } from "lucide-react";

import { EmptyState, GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import type { MedicineItem } from "@/types/dashboard";

import { ReminderBadge } from "./reminder-badge";

export function MedicinesCard({
  items,
  className,
}: {
  items: MedicineItem[];
  className?: string;
}) {
  const dosesToday = items.reduce(
    (n, m) => n + m.doses.filter((d) => d.today).length,
    0,
  );
  return (
    <GlassCard
      title="Medicines"
      icon="medication"
      accent="text-danger"
      meta={`${dosesToday} doses today`}
      className={className}
    >
      {items.length === 0 ? (
        <EmptyState>No active medicines.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((med) => (
            <li
              key={med.id}
              className="rounded-xl border border-border bg-surface px-3 py-3 sm:py-2.5"
            >
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 text-[15px] font-medium break-words sm:text-sm">
                  {med.name}{" "}
                  <span className="font-normal text-muted">· {med.dosage}</span>
                </p>
                {med.reminders ? <ReminderBadge /> : null}
              </div>
              {med.instructions ? (
                <p className="mt-0.5 text-[13px] text-muted sm:text-xs">
                  {med.instructions}
                </p>
              ) : null}
              {med.doses.length > 0 ? (
                <ul
                  className="mt-2 flex flex-wrap gap-1.5"
                  aria-label="Intake times"
                >
                  {med.doses.map((dose) => (
                    <li
                      key={dose.id}
                      className={cn(
                        "flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[13px] sm:px-2 sm:py-0.5 sm:text-xs",
                        dose.today
                          ? "border-accent/20 bg-accent/10 font-medium text-accent"
                          : "border-dashed border-border-strong text-muted",
                      )}
                    >
                      <Clock aria-hidden className="size-3" strokeWidth={1.5} />
                      {dose.time}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
