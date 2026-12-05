"use client";

import { saveAppointment } from "@/app/admin/(protected)/appointments/actions";
import { EntityForm } from "@/components/admin/entity-form";
import {
  ChannelsField,
  errorFor,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/options";

export type AppointmentFormValues = {
  id: string;
  title: string;
  /** datetime-local values in the owner's timezone */
  startsAt: string;
  endsAt: string;
  location: string;
  url: string;
  notes: string;
  status: string;
  remindMinutesBefore: number;
  channels: string[];
};

export function AppointmentForm({
  kind,
  initial,
  timeZone,
}: {
  kind: "job" | "personal";
  initial: AppointmentFormValues | null;
  timeZone: string;
}) {
  const v: AppointmentFormValues = initial ?? {
    id: "",
    title: "",
    startsAt: "",
    endsAt: "",
    location: "",
    url: "",
    notes: "",
    status: "scheduled",
    remindMinutesBefore: 60,
    channels: [],
  };
  const base = `/admin/appointments/${kind}`;
  return (
    <EntityForm
      action={saveAppointment}
      submitLabel={initial ? "Save changes" : "Add appointment"}
      cancelHref={initial ? base : undefined}
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={v.id} />
          <input type="hidden" name="kind" value={kind} />
          <TextField
            label="Title"
            name="title"
            defaultValue={v.title}
            required
            maxLength={160}
            error={errorFor(state, "title")}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Starts"
              name="startsAt"
              type="datetime-local"
              defaultValue={v.startsAt}
              required
              error={errorFor(state, "startsAt")}
            />
            <TextField
              label="Ends"
              name="endsAt"
              type="datetime-local"
              defaultValue={v.endsAt}
              error={errorFor(state, "endsAt")}
            />
          </div>
          <p className="-mt-2 text-xs text-muted">Times are in {timeZone}.</p>
          <TextField
            label="Location"
            name="location"
            defaultValue={v.location}
            maxLength={200}
            error={errorFor(state, "location")}
          />
          <TextField
            label="Meeting link"
            name="url"
            type="url"
            defaultValue={v.url}
            placeholder="https://"
            error={errorFor(state, "url")}
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Status"
              name="status"
              options={APPOINTMENT_STATUS_LABELS}
              defaultValue={v.status}
              error={errorFor(state, "status")}
            />
            <TextField
              label="Remind (min before)"
              name="remindMinutesBefore"
              type="number"
              min={0}
              max={10080}
              step={5}
              defaultValue={v.remindMinutesBefore}
              error={errorFor(state, "remindMinutesBefore")}
            />
          </div>
          <TextAreaField
            label="Notes"
            name="notes"
            defaultValue={v.notes}
            maxLength={1000}
            error={errorFor(state, "notes")}
          />
          <ChannelsField defaultValue={v.channels} />
        </>
      )}
    </EntityForm>
  );
}
