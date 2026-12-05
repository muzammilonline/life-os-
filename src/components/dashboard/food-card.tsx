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
                "flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5",
                !item.today && "opacity-50",
              )}
            >
              <span className="w-16 shrink-0 font-mono text-xs text-muted">
                {item.time}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{item.name}</p>
                <p className="text-xs text-muted capitalize">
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
