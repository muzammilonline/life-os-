import { BellRing } from "lucide-react";
import type { Metadata } from "next";

import {
  AdminList,
  AdminRow,
  AdminSection,
  Badge,
} from "@/components/admin/admin-section";
import { DeleteButton } from "@/components/admin/delete-button";
import { FoodForm } from "@/components/admin/forms/food-form";
import { getFood, listFood, type FoodRow } from "@/db/admin-queries";
import { formatDays, MEAL_LABELS } from "@/lib/options";
import { formatClock } from "@/lib/time";

import { deleteFood } from "./actions";

export const metadata: Metadata = { title: "Food routine" };

const BASE = "/admin/food";

function toFormValues(row: FoodRow) {
  return {
    id: row.id,
    name: row.name,
    meal: row.meal,
    timeOfDay: row.timeOfDay.slice(0, 5),
    daysOfWeek: row.daysOfWeek,
    notes: row.notes ?? "",
    channels: row.channels,
    active: row.active,
  };
}

export default async function FoodAdminPage({
  searchParams,
}: PageProps<"/admin/food">) {
  const { edit, saved } = await searchParams;
  const [rows, editing] = await Promise.all([
    listFood(),
    getFood(typeof edit === "string" ? edit : undefined),
  ]);

  return (
    <AdminSection
      title="Food routine"
      description="Meals and the times you plan to have them."
      basePath={BASE}
      editing={editing !== null}
      saved={typeof saved === "string"}
      list={
        <AdminList empty="No meals yet. Add your first one.">
          {rows.map((row) => (
            <AdminRow
              key={row.id}
              editHref={`${BASE}?edit=${row.id}`}
              active={editing?.id === row.id}
              actions={
                <DeleteButton
                  action={deleteFood.bind(null, row.id)}
                  itemLabel={row.name}
                />
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 font-mono text-xs text-muted">
                  {formatClock(row.timeOfDay)}
                </span>
                <span className="text-sm">{row.name}</span>
                <Badge>{MEAL_LABELS[row.meal]}</Badge>
                {row.active ? null : <Badge tone="warning">Paused</Badge>}
                {row.channels.length > 0 ? (
                  <BellRing
                    aria-label="Reminders on"
                    role="img"
                    className="size-3.5 text-accent-2"
                    strokeWidth={1.5}
                  />
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted">
                {formatDays(row.daysOfWeek)}
              </p>
            </AdminRow>
          ))}
        </AdminList>
      }
      editor={
        <FoodForm
          key={`${editing?.id ?? "new"}-${saved ?? ""}`}
          initial={editing ? toFormValues(editing) : null}
        />
      }
    />
  );
}
