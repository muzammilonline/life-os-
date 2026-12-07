import type { DashboardView } from "@/lib/dashboard-view";
import type { DashboardData } from "@/types/dashboard";

import { AppointmentsCard } from "./appointments-card";
import { FoodCard } from "./food-card";
import { MedicinesCard } from "./medicines-card";
import { TodosCard } from "./todos-card";
import { VacationsCard } from "./vacations-card";
import { ViewFilter } from "./view-filter";

/**
 * One grid cell. `views` lists the filter tabs it belongs to (besides "all");
 * ViewFilter reads it from `data-views` to show or hide the slot.
 */
function Slot({
  views,
  className,
  children,
}: {
  views: Exclude<DashboardView, "all">[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-views={views.join(" ")} className={className}>
      {children}
    </div>
  );
}

// Desktop (6 tracks):  food 3 | medicines 3
//                      job 2 | personal 2 | todos 2 (2 rows)
//                      vacations 4        |
// Filtered views switch to 2 equal columns (see `.bento[data-filtered]`).
export function BentoGrid({
  data,
  live,
}: {
  data: DashboardData;
  live: boolean;
}) {
  return (
    <ViewFilter>
      <Slot views={["today", "schedule"]} className="xl:col-span-3">
        <FoodCard items={data.food} />
      </Slot>
      <Slot views={["today", "schedule"]} className="xl:col-span-3">
        <MedicinesCard items={data.medicines} />
      </Slot>
      <Slot views={["schedule"]} className="xl:col-span-2">
        <AppointmentsCard kind="job" items={data.jobAppointments} />
      </Slot>
      <Slot views={["schedule"]} className="xl:col-span-2">
        <AppointmentsCard kind="personal" items={data.personalAppointments} />
      </Slot>
      <Slot
        views={["today"]}
        className="sm:col-span-2 xl:col-span-2 xl:row-span-2"
      >
        <TodosCard items={data.todos} live={live} />
      </Slot>
      <Slot views={["trips"]} className="sm:col-span-2 xl:col-span-4">
        <VacationsCard items={data.vacations} />
      </Slot>
    </ViewFilter>
  );
}
