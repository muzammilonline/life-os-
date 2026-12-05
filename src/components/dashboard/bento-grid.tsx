import type { DashboardData } from "@/types/dashboard";

import { AppointmentsCard } from "./appointments-card";
import { FoodCard } from "./food-card";
import { MedicinesCard } from "./medicines-card";
import { TodosCard } from "./todos-card";
import { VacationsCard } from "./vacations-card";

// Desktop (6 tracks):  food 3 | medicines 3
//                      job 2 | personal 2 | todos 2 (2 rows)
//                      vacations 4        |
export function BentoGrid({
  data,
  live,
}: {
  data: DashboardData;
  live: boolean;
}) {
  return (
    <div className="bento">
      <FoodCard items={data.food} className="xl:col-span-3" />
      <MedicinesCard items={data.medicines} className="xl:col-span-3" />
      <AppointmentsCard
        kind="job"
        items={data.jobAppointments}
        className="xl:col-span-2"
      />
      <AppointmentsCard
        kind="personal"
        items={data.personalAppointments}
        className="xl:col-span-2"
      />
      <TodosCard
        items={data.todos}
        live={live}
        className="sm:col-span-2 xl:col-span-2 xl:row-span-2"
      />
      <VacationsCard
        items={data.vacations}
        className="sm:col-span-2 xl:col-span-4"
      />
    </div>
  );
}
