import type { Metadata } from "next";

import {
  AdminList,
  AdminRow,
  AdminSection,
  Badge,
} from "@/components/admin/admin-section";
import { DeleteButton } from "@/components/admin/delete-button";
import { VacationForm } from "@/components/admin/forms/vacation-form";
import {
  getVacation,
  listVacations,
  type VacationRow,
} from "@/db/admin-queries";
import { VACATION_STATUS_LABELS } from "@/lib/options";
import { daysBetween, formatDay } from "@/lib/time";

import { deleteVacation } from "./actions";

export const metadata: Metadata = { title: "Vacations" };

const BASE = "/admin/vacations";

function toFormValues(row: VacationRow) {
  return {
    id: row.id,
    title: row.title,
    destination: row.destination,
    startDate: row.startDate,
    endDate: row.endDate,
    budget: row.budgetCents === null ? "" : String(row.budgetCents / 100),
    status: row.status,
    unsplashPhotoId: row.unsplashPhotoId ?? "",
    notes: row.notes ?? "",
  };
}

const statusTone = {
  idea: "muted",
  planned: "accent",
  booked: "success",
  done: "muted",
} as const;

export default async function VacationsAdminPage({
  searchParams,
}: PageProps<"/admin/vacations">) {
  const { edit, saved } = await searchParams;
  const [rows, editing] = await Promise.all([
    listVacations(),
    getVacation(typeof edit === "string" ? edit : undefined),
  ]);

  return (
    <AdminSection
      title="Vacations"
      description="Trips you're dreaming about, planning or have booked."
      basePath={BASE}
      editing={editing !== null}
      saved={typeof saved === "string"}
      list={
        <AdminList empty="No trips yet.">
          {rows.map((row) => (
            <AdminRow
              key={row.id}
              editHref={`${BASE}?edit=${row.id}`}
              active={editing?.id === row.id}
              actions={
                <DeleteButton
                  action={deleteVacation.bind(null, row.id)}
                  itemLabel={row.title}
                />
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">{row.title}</span>
                <Badge tone={statusTone[row.status]}>
                  {VACATION_STATUS_LABELS[row.status]}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted">
                {row.destination} · {formatDay(row.startDate)} –{" "}
                {formatDay(row.endDate)} ·{" "}
                {daysBetween(row.startDate, row.endDate)} nights
                {row.budgetCents !== null
                  ? ` · Budget ${(row.budgetCents / 100).toLocaleString("en-US")}`
                  : ""}
              </p>
            </AdminRow>
          ))}
        </AdminList>
      }
      editor={
        <VacationForm
          key={`${editing?.id ?? "new"}-${saved ?? ""}`}
          initial={editing ? toFormValues(editing) : null}
        />
      }
    />
  );
}
