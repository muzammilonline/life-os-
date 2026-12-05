"use client";

import { saveFood } from "@/app/admin/(protected)/food/actions";
import { EntityForm } from "@/components/admin/entity-form";
import {
  CheckboxField,
  ChannelsField,
  DaysField,
  errorFor,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { MEAL_LABELS } from "@/lib/options";

export type FoodFormValues = {
  id: string;
  name: string;
  meal: string;
  timeOfDay: string;
  daysOfWeek: number[];
  notes: string;
  channels: string[];
  active: boolean;
};

const empty: FoodFormValues = {
  id: "",
  name: "",
  meal: "breakfast",
  timeOfDay: "08:00",
  daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  notes: "",
  channels: [],
  active: true,
};

export function FoodForm({ initial }: { initial: FoodFormValues | null }) {
  const v = initial ?? empty;
  return (
    <EntityForm
      action={saveFood}
      submitLabel={initial ? "Save changes" : "Add meal"}
      cancelHref={initial ? "/admin/food" : undefined}
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={v.id} />
          <TextField
            label="What"
            name="name"
            defaultValue={v.name}
            required
            maxLength={120}
            placeholder="Oats & berries"
            error={errorFor(state, "name")}
          />
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Meal"
              name="meal"
              options={MEAL_LABELS}
              defaultValue={v.meal}
              error={errorFor(state, "meal")}
            />
            <TextField
              label="Time"
              name="timeOfDay"
              type="time"
              defaultValue={v.timeOfDay}
              required
              error={errorFor(state, "timeOfDay")}
            />
          </div>
          <DaysField
            defaultValue={v.daysOfWeek}
            error={errorFor(state, "daysOfWeek")}
          />
          <TextAreaField
            label="Notes"
            name="notes"
            defaultValue={v.notes}
            maxLength={500}
            error={errorFor(state, "notes")}
          />
          <ChannelsField defaultValue={v.channels} />
          <CheckboxField
            label="Active"
            name="active"
            defaultChecked={v.active}
          />
        </>
      )}
    </EntityForm>
  );
}
