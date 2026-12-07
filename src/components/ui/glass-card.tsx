import type { ReactNode } from "react";

import { Tilt } from "@/components/motion/tilt";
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
    <Tilt className={cn("h-full", className)}>
      <section data-reveal className="flex h-full flex-col glass p-4 sm:p-5">
        <header className="mb-4 flex items-center gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl bg-current/10 text-[22px] sm:size-9 sm:text-xl",
              accent,
            )}
          >
            <MaterialIcon name={icon} />
          </span>
          <h3 className="min-w-0 flex-1 text-base font-semibold tracking-tight sm:text-[15px]">
            {title}
          </h3>
          {meta ? (
            <div className="shrink-0 rounded-full bg-surface-strong px-2.5 py-1 text-[13px] font-medium text-muted sm:text-xs">
              {meta}
            </div>
          ) : null}
        </header>
        <div className="flex-1">{children}</div>
      </section>
    </Tilt>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border-strong px-4 py-6 text-center text-[15px] text-muted sm:text-sm">
      {children}
    </p>
  );
}
