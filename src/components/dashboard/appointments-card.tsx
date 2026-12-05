import { ExternalLink, MapPin } from "lucide-react";

import { EmptyState, GlassCard } from "@/components/ui/glass-card";
import type { AppointmentItem } from "@/types/dashboard";

import { ReminderBadge } from "./reminder-badge";

export function AppointmentsCard({
  kind,
  items,
  className,
}: {
  kind: "job" | "personal";
  items: AppointmentItem[];
  className?: string;
}) {
  const isJob = kind === "job";
  return (
    <GlassCard
      title={isJob ? "Job appointments" : "Personal appointments"}
      icon={isJob ? "work" : "event"}
      accent={isJob ? "text-accent" : "text-warning"}
      meta={`${items.length} upcoming`}
      className={className}
    >
      {items.length === 0 ? (
        <EmptyState>Nothing scheduled.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((appt) => (
            <li
              key={appt.id}
              className="flex gap-3 rounded-xl border border-border bg-surface px-3 py-3 sm:py-2.5"
            >
              <div className="w-[4.25rem] shrink-0 border-r border-border pr-3 text-center sm:w-16">
                <p className="text-xs font-medium text-muted uppercase">
                  {appt.date.split(",")[0]}
                </p>
                <p className="text-[15px] font-semibold sm:text-sm">
                  {appt.date.split(",")[1]?.trim()}
                </p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <p className="min-w-0 flex-1 text-[15px] font-medium break-words sm:text-sm">
                    {appt.title}
                  </p>
                  {appt.reminders ? <ReminderBadge /> : null}
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted sm:text-xs">
                  {appt.isToday ? (
                    <span className="rounded-full bg-accent/10 px-2 py-px font-semibold text-accent">
                      Today
                    </span>
                  ) : null}
                  <span className="font-mono font-medium text-foreground">
                    {appt.time}
                  </span>
                  {appt.location ? (
                    <span className="flex min-w-0 items-center gap-1">
                      <MapPin
                        aria-hidden
                        className="size-3 shrink-0"
                        strokeWidth={1.5}
                      />
                      <span className="break-words">{appt.location}</span>
                    </span>
                  ) : null}
                  {appt.url ? (
                    <a
                      href={appt.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      <ExternalLink
                        aria-hidden
                        className="size-3"
                        strokeWidth={1.5}
                      />
                      Join
                    </a>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
