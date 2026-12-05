import { BellRing, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  AdminList,
  AdminRow,
  AdminSection,
  Badge,
} from "@/components/admin/admin-section";
import { DeleteButton } from "@/components/admin/delete-button";
import { AppointmentForm } from "@/components/admin/forms/appointment-form";
import {
  getAppointment,
  listAppointments,
  type AppointmentRow,
} from "@/db/admin-queries";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/options";
import { formatInstant, ownerTimeZone, toZonedInputValue } from "@/lib/time";

import { deleteAppointment } from "../actions";

const KINDS = {
  job: {
    title: "Job appointments",
    description: "Interviews, meetings and work calls.",
  },
  personal: {
    title: "Personal appointments",
    description: "Health, errands and everything else.",
  },
} as const;

type Kind = keyof typeof KINDS;
const isKind = (value: string): value is Kind => value in KINDS;

export async function generateMetadata({
  params,
}: PageProps<"/admin/appointments/[kind]">): Promise<Metadata> {
  const { kind } = await params;
  return { title: isKind(kind) ? KINDS[kind].title : "Appointments" };
}

function toFormValues(row: AppointmentRow, tz: string) {
  return {
    id: row.id,
    title: row.title,
    startsAt: toZonedInputValue(row.startsAt, tz),
    endsAt: row.endsAt ? toZonedInputValue(row.endsAt, tz) : "",
    location: row.location ?? "",
    url: row.url ?? "",
    notes: row.notes ?? "",
    status: row.status,
    remindMinutesBefore: row.remindMinutesBefore,
    channels: row.channels,
  };
}

const statusTone = {
  scheduled: "accent",
  done: "success",
  cancelled: "muted",
} as const;

export default async function AppointmentsAdminPage({
  params,
  searchParams,
}: PageProps<"/admin/appointments/[kind]">) {
  const [{ kind }, { edit, saved }] = await Promise.all([params, searchParams]);
  if (!isKind(kind)) notFound();

  const [rows, found] = await Promise.all([
    listAppointments(kind),
    getAppointment(typeof edit === "string" ? edit : undefined),
  ]);
  const editing = found?.kind === kind ? found : null;
  const tz = ownerTimeZone();
  const base = `/admin/appointments/${kind}`;

  return (
    <AdminSection
      title={KINDS[kind].title}
      description={`${KINDS[kind].description} Times shown in ${tz}.`}
      basePath={base}
      editing={editing !== null}
      saved={typeof saved === "string"}
      list={
        <AdminList empty="Nothing scheduled yet.">
          {rows.map((row) => {
            const when = formatInstant(row.startsAt, tz);
            const past = row.isPast;
            return (
              <AdminRow
                key={row.id}
                editHref={`${base}?edit=${row.id}`}
                active={editing?.id === row.id}
                actions={
                  <DeleteButton
                    action={deleteAppointment.bind(null, row.id, kind)}
                    itemLabel={row.title}
                  />
                }
              >
                <div
                  className={`flex flex-wrap items-center gap-2 ${past ? "opacity-60" : ""}`}
                >
                  <span className="text-sm">{row.title}</span>
                  <Badge tone={statusTone[row.status]}>
                    {APPOINTMENT_STATUS_LABELS[row.status]}
                  </Badge>
                  {past && row.status === "scheduled" ? (
                    <Badge tone="warning">Past</Badge>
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
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <span>
                    {when.date} · <span className="font-mono">{when.time}</span>
                  </span>
                  {row.location ? (
                    <span className="flex items-center gap-1">
                      <MapPin
                        aria-hidden
                        className="size-3"
                        strokeWidth={1.5}
                      />
                      {row.location}
                    </span>
                  ) : null}
                  {row.channels.length > 0 ? (
                    <span>Reminder {row.remindMinutesBefore} min before</span>
                  ) : null}
                </p>
              </AdminRow>
            );
          })}
        </AdminList>
      }
      editor={
        <AppointmentForm
          key={`${editing?.id ?? "new"}-${saved ?? ""}`}
          kind={kind}
          initial={editing ? toFormValues(editing, tz) : null}
          timeZone={tz}
        />
      }
    />
  );
}
