import { EmptyState, GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import type { FoodItem } from "@/types/dashboard";

import { ReminderBadge } from "./reminder-badge";

export function FoodCard({
  items,
  className,
}: {
  items: FoodItem[];
  className?: string;
}) {
  const todayCount = items.filter((i) => i.today).length;
  return (
    <GlassCard
      title="Food routine"
      icon="restaurant"
      accent="text-success"
      meta={`${todayCount} today`}
      className={className}
    >
      {items.length === 0 ? (
        <EmptyState>No meals planned yet.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-3 sm:py-2.5",
                item.today
                  ? "border-border bg-surface"
                  : "border-dashed border-border-strong bg-card",
              )}
            >
              <span className="w-[4.5rem] shrink-0 font-mono text-[13px] font-medium text-foreground sm:w-16 sm:text-xs">
                {item.time}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium break-words sm:text-sm">
                  {item.name}
                </p>
                <p className="text-[13px] text-muted capitalize sm:text-xs">
                  {item.meal}
                  {item.today ? "" : " · not today"}
                </p>
              </div>
              {item.reminders ? <ReminderBadge /> : null}
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
