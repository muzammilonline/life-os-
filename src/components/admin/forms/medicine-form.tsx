"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";

import { saveMedicine } from "@/app/admin/(protected)/medicines/actions";
import { EntityForm } from "@/components/admin/entity-form";
import {
  CheckboxField,
  ChannelsField,
  errorFor,
  TextField,
} from "@/components/admin/fields";
import { WEEKDAYS } from "@/lib/options";
import { cn } from "@/lib/utils";

type Dose = {
  key: string;
  id: string;
  timeOfDay: string;
  daysOfWeek: number[];
};

export type MedicineFormValues = {
  id: string;
  name: string;
  dosage: string;
  instructions: string;
  startDate: string;
  endDate: string;
  channels: string[];
  active: boolean;
  doses: Omit<Dose, "key">[];
};

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function DosesEditor({
  initial,
  error,
}: {
  initial: Omit<Dose, "key">[];
  error?: string;
}) {
  const [doses, setDoses] = useState<Dose[]>(() =>
    initial.map((d) => ({ ...d, key: d.id || crypto.randomUUID() })),
  );
  const update = (key: string, patch: Partial<Dose>) =>
    setDoses((list) =>
      list.map((d) => (d.key === key ? { ...d, ...patch } : d)),
    );

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm">Intake times</legend>
      {/* The server diffs these by id, so edited doses keep their identity. */}
      <input
        type="hidden"
        name="doses"
        value={JSON.stringify(
          doses.map(({ id, timeOfDay, daysOfWeek }) => ({
            id,
            timeOfDay,
            daysOfWeek,
          })),
        )}
      />
      <ul className="space-y-2">
        {doses.map((dose, index) => (
          <li
            key={dose.key}
            className="space-y-2 rounded-xl border border-border bg-surface p-2.5"
          >
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label={`Intake time ${index + 1}`}
                className="input"
                value={dose.timeOfDay}
                required
                onChange={(e) =>
                  update(dose.key, { timeOfDay: e.target.value })
                }
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label={`Remove intake time ${index + 1}`}
                onClick={() =>
                  setDoses((list) => list.filter((d) => d.key !== dose.key))
                }
              >
                <X aria-hidden className="size-3.5" strokeWidth={1.5} />
              </button>
            </div>
            <div
              className="flex flex-wrap gap-1"
              role="group"
              aria-label={`Days for intake time ${index + 1}`}
            >
              {WEEKDAYS.map((day, dow) => {
                const on = dose.daysOfWeek.includes(dow);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      update(dose.key, {
                        daysOfWeek: on
                          ? dose.daysOfWeek.filter((d) => d !== dow)
                          : [...dose.daysOfWeek, dow].sort((a, b) => a - b),
                      })
                    }
                    className={cn(
                      "rounded-full border border-border px-2 py-0.5 text-[11px] text-muted transition-colors",
                      on && "border-accent bg-accent/20 text-foreground",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-2 btn btn-ghost btn-sm"
        onClick={() =>
          setDoses((list) => [
            ...list,
            {
              key: crypto.randomUUID(),
              id: "",
              timeOfDay: "08:00",
              daysOfWeek: ALL_DAYS,
            },
          ])
        }
      >
        <Plus aria-hidden className="size-3.5" strokeWidth={1.5} />
        Add intake time
      </button>
      {error ? <p className="mt-1.5 text-xs text-danger">{error}</p> : null}
    </fieldset>
  );
}

export function MedicineForm({
  initial,
  today,
}: {
  initial: MedicineFormValues | null;
  today: string;
}) {
  const v: MedicineFormValues = initial ?? {
    id: "",
    name: "",
    dosage: "",
    instructions: "",
    startDate: today,
    endDate: "",
    channels: [],
    active: true,
    doses: [{ id: "", timeOfDay: "08:00", daysOfWeek: ALL_DAYS }],
  };
  return (
    <EntityForm
      action={saveMedicine}
      submitLabel={initial ? "Save changes" : "Add medicine"}
      cancelHref={initial ? "/admin/medicines" : undefined}
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={v.id} />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Name"
              name="name"
              defaultValue={v.name}
              required
              maxLength={120}
              error={errorFor(state, "name")}
            />
            <TextField
              label="Dosage"
              name="dosage"
              defaultValue={v.dosage}
              required
              maxLength={80}
              placeholder="500 mg"
              error={errorFor(state, "dosage")}
            />
          </div>
          <TextField
            label="Instructions"
            name="instructions"
            defaultValue={v.instructions}
            maxLength={300}
            placeholder="With food"
            error={errorFor(state, "instructions")}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Start date"
              name="startDate"
              type="date"
              defaultValue={v.startDate}
              required
              error={errorFor(state, "startDate")}
            />
            <TextField
              label="End date"
              name="endDate"
              type="date"
              defaultValue={v.endDate}
              hint="Optional"
              error={errorFor(state, "endDate")}
            />
          </div>
          <DosesEditor initial={v.doses} error={errorFor(state, "doses")} />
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
