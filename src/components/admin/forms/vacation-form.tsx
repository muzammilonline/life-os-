"use client";

import { saveVacation } from "@/app/admin/(protected)/vacations/actions";
import { EntityForm } from "@/components/admin/entity-form";
import {
  errorFor,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { VACATION_STATUS_LABELS } from "@/lib/options";

export type VacationFormValues = {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget: string;
  status: string;
  unsplashPhotoId: string;
  notes: string;
};

export function VacationForm({
  initial,
}: {
  initial: VacationFormValues | null;
}) {
  const v: VacationFormValues = initial ?? {
    id: "",
    title: "",
    destination: "",
    startDate: "",
    endDate: "",
    budget: "",
    status: "idea",
    unsplashPhotoId: "",
    notes: "",
  };
  return (
    <EntityForm
      action={saveVacation}
      submitLabel={initial ? "Save changes" : "Add trip"}
      cancelHref={initial ? "/admin/vacations" : undefined}
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={v.id} />
          <TextField
            label="Trip name"
            name="title"
            defaultValue={v.title}
            required
            maxLength={160}
            error={errorFor(state, "title")}
          />
          <TextField
            label="Destination"
            name="destination"
            defaultValue={v.destination}
            required
            maxLength={160}
            error={errorFor(state, "destination")}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="From"
              name="startDate"
              type="date"
              defaultValue={v.startDate}
              required
              error={errorFor(state, "startDate")}
            />
            <TextField
              label="To"
              name="endDate"
              type="date"
              defaultValue={v.endDate}
              required
              error={errorFor(state, "endDate")}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Status"
              name="status"
              options={VACATION_STATUS_LABELS}
              defaultValue={v.status}
              error={errorFor(state, "status")}
            />
            <TextField
              label="Budget"
              name="budget"
              type="number"
              min={0}
              step="0.01"
              defaultValue={v.budget}
              hint="Optional"
              error={errorFor(state, "budget")}
            />
          </div>
          <TextField
            label="Unsplash photo id"
            name="unsplashPhotoId"
            defaultValue={v.unsplashPhotoId}
            placeholder="1506905925346-21bda4d32df4"
            hint="Optional. The part after photo- in an images.unsplash.com URL."
            error={errorFor(state, "unsplashPhotoId")}
          />
          <TextAreaField
            label="Notes"
            name="notes"
            defaultValue={v.notes}
            maxLength={1000}
            error={errorFor(state, "notes")}
          />
        </>
      )}
    </EntityForm>
  );
}
