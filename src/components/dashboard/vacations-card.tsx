import { CalendarDays, MapPin, Plane } from "lucide-react";
import Image from "next/image";

import { EmptyState, GlassCard } from "@/components/ui/glass-card";
import { unsplash } from "@/lib/images";
import type { VacationItem } from "@/types/dashboard";

function countdown(daysUntil: number) {
  if (daysUntil <= 0) return "Happening now";
  if (daysUntil === 1) return "Tomorrow";
  return `In ${daysUntil} days`;
}

export function VacationsCard({
  items,
  className,
}: {
  items: VacationItem[];
  className?: string;
}) {
  return (
    <GlassCard
      title="Vacation plans"
      icon="flight"
      accent="text-accent-2"
      className={className}
    >
      {items.length === 0 ? (
        <EmptyState>No trips planned. Time to dream one up.</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((trip) => (
            <li
              key={trip.id}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="relative h-28 bg-linear-to-br from-indigo-100 to-emerald-50 sm:h-24 dark:from-indigo-950 dark:to-emerald-950">
                {trip.unsplashPhotoId ? (
                  <Image
                    src={unsplash(trip.unsplashPhotoId)}
                    alt={trip.destination}
                    fill
                    sizes="(min-width: 1280px) 20vw, (min-width: 640px) 40vw, 90vw"
                    className="object-cover"
                  />
                ) : (
                  <Plane
                    aria-hidden
                    className="absolute top-1/2 left-1/2 size-8 -translate-1/2 -rotate-12 text-accent/50"
                    strokeWidth={1.25}
                  />
                )}
                <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-foreground shadow-sm dark:bg-slate-900/85">
                  {countdown(trip.daysUntil)}
                </span>
                <span className="absolute top-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-foreground capitalize shadow-sm dark:bg-slate-900/85">
                  {trip.status}
                </span>
              </div>
              <div className="p-3">
                <p className="text-[15px] font-semibold break-words sm:text-sm">
                  {trip.title}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted sm:text-xs">
                  <MapPin aria-hidden className="size-3" strokeWidth={1.5} />
                  {trip.destination}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted sm:text-xs">
                  <CalendarDays
                    aria-hidden
                    className="size-3"
                    strokeWidth={1.5}
                  />
                  {trip.dates} · {trip.nights} nights
                </p>
                {trip.budget ? (
                  <p className="mt-0.5 text-[13px] text-muted sm:text-xs">
                    Budget {trip.budget}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
