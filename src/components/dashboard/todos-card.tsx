import { EmptyState, GlassCard } from "@/components/ui/glass-card";
import type { TodoItem } from "@/types/dashboard";

import { TodoList } from "./todo-list";

export function TodosCard({
  items,
  live,
  className,
}: {
  items: TodoItem[];
  live: boolean;
  className?: string;
}) {
  const open = items.filter((t) => !t.done).length;
  return (
    <GlassCard
      title="Todos"
      icon="checklist"
      meta={`${open} open`}
      className={className}
    >
      {items.length === 0 ? (
        <EmptyState>All clear. Nothing to do.</EmptyState>
      ) : (
        <TodoList items={items} live={live} />
      )}
    </GlassCard>
  );
}
