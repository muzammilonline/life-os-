import type { ReactNode } from "react";

import {
  MaterialIcon,
  type MaterialIconName,
} from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

export function GlassCard({
  title,
  icon,
  accent = "text-accent",
  meta,
  className,
  children,
}: {
  title: string;
  icon: MaterialIconName;
  /** Tailwind text colour class for the icon badge. */
  accent?: string;
  meta?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section data-reveal className={cn("flex flex-col glass p-5", className)}>
      <header className="mb-4 flex items-center gap-3">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-surface-strong text-xl",
            accent,
          )}
        >
          <MaterialIcon name={icon} />
        </span>
        <h3 className="flex-1 text-sm font-medium">{title}</h3>
        {meta ? <div className="text-xs text-muted">{meta}</div> : null}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
      {children}
    </p>
  );
}
