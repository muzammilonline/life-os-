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
              className="overflow-hidden rounded-xl border border-border bg-surface"
            >
              <div className="relative h-24 bg-linear-to-br from-accent/30 to-accent-2/20">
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
                    className="absolute top-1/2 left-1/2 size-8 -translate-1/2 -rotate-12 text-foreground/40"
                    strokeWidth={1.25}
                  />
                )}
                <span className="absolute top-2 left-2 rounded-full bg-background/70 px-2 py-0.5 text-[11px] backdrop-blur">
                  {countdown(trip.daysUntil)}
                </span>
                <span className="absolute top-2 right-2 rounded-full bg-background/70 px-2 py-0.5 text-[11px] capitalize backdrop-blur">
                  {trip.status}
                </span>
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-medium">{trip.title}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <MapPin aria-hidden className="size-3" strokeWidth={1.5} />
                  {trip.destination}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                  <CalendarDays
                    aria-hidden
                    className="size-3"
                    strokeWidth={1.5}
                  />
                  {trip.dates} · {trip.nights} nights
                </p>
                {trip.budget ? (
                  <p className="mt-0.5 text-xs text-muted">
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
