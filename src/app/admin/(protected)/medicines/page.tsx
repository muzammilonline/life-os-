import { BellRing } from "lucide-react";
import type { Metadata } from "next";

import {
  AdminList,
  AdminRow,
  AdminSection,
  Badge,
} from "@/components/admin/admin-section";
import { DeleteButton } from "@/components/admin/delete-button";
import { MedicineForm } from "@/components/admin/forms/medicine-form";
import {
  getMedicine,
  listMedicines,
  type MedicineRow,
} from "@/db/admin-queries";
import { formatDays } from "@/lib/options";
import { formatClock, formatDay, ownerTimeZone, toZonedDate } from "@/lib/time";

import { deleteMedicine } from "./actions";

export const metadata: Metadata = { title: "Medicines" };

const BASE = "/admin/medicines";

function toFormValues(row: MedicineRow) {
  return {
    id: row.id,
    name: row.name,
    dosage: row.dosage,
    instructions: row.instructions ?? "",
    startDate: row.startDate,
    endDate: row.endDate ?? "",
    channels: row.channels,
    active: row.active,
    doses: row.doses.map((d) => ({
      id: d.id,
      timeOfDay: d.timeOfDay.slice(0, 5),
      daysOfWeek: d.daysOfWeek,
    })),
  };
}

export default async function MedicinesAdminPage({
  searchParams,
}: PageProps<"/admin/medicines">) {
  const { edit, saved } = await searchParams;
  const [rows, editing] = await Promise.all([
    listMedicines(),
    getMedicine(typeof edit === "string" ? edit : undefined),
  ]);
  const today = toZonedDate(new Date(), ownerTimeZone());

  return (
    <AdminSection
      title="Medicines"
      description="What you take, and when."
      basePath={BASE}
      editing={editing !== null}
      saved={typeof saved === "string"}
      list={
        <AdminList empty="No medicines yet.">
          {rows.map((row) => (
            <AdminRow
              key={row.id}
              editHref={`${BASE}?edit=${row.id}`}
              active={editing?.id === row.id}
              actions={
                <DeleteButton
                  action={deleteMedicine.bind(null, row.id)}
                  itemLabel={row.name}
                />
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">{row.name}</span>
                <span className="text-xs text-muted">{row.dosage}</span>
                {row.active ? null : <Badge tone="warning">Paused</Badge>}
                {row.endDate && row.endDate < today ? (
                  <Badge>Ended</Badge>
                ) : null}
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
                {formatDay(row.startDate)}
                {row.endDate ? ` – ${formatDay(row.endDate)}` : " onwards"}
                {row.instructions ? ` · ${row.instructions}` : ""}
              </p>
              {row.doses.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {row.doses.map((dose) => (
                    <li
                      key={dose.id}
                      className="rounded-full border border-border px-2 py-0.5 text-[11px]"
                    >
                      <span className="font-mono">
                        {formatClock(dose.timeOfDay)}
                      </span>
                      <span className="text-muted">
                        {" "}
                        · {formatDays(dose.daysOfWeek)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-warning">
                  No intake times set.
                </p>
              )}
            </AdminRow>
          ))}
        </AdminList>
      }
      editor={
        <MedicineForm
          key={`${editing?.id ?? "new"}-${saved ?? ""}`}
          initial={editing ? toFormValues(editing) : null}
          today={today}
        />
      }
    />
  );
}
