"use client";

import { saveTodo } from "@/app/admin/(protected)/todos/actions";
import { EntityForm } from "@/components/admin/entity-form";
import {
  CheckboxField,
  errorFor,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { PRIORITY_LABELS } from "@/lib/options";

export type TodoFormValues = {
  id: string;
  title: string;
  notes: string;
  dueDate: string;
  priority: string;
  done: boolean;
};

export function TodoForm({ initial }: { initial: TodoFormValues | null }) {
  const v: TodoFormValues = initial ?? {
    id: "",
    title: "",
    notes: "",
    dueDate: "",
    priority: "med",
    done: false,
  };
  return (
    <EntityForm
      action={saveTodo}
      submitLabel={initial ? "Save changes" : "Add todo"}
      cancelHref={initial ? "/admin/todos" : undefined}
    >
      {(state) => (
        <>
          <input type="hidden" name="id" value={v.id} />
          <TextField
            label="Title"
            name="title"
            defaultValue={v.title}
            required
            maxLength={200}
            error={errorFor(state, "title")}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Due date"
              name="dueDate"
              type="date"
              defaultValue={v.dueDate}
              hint="Optional"
              error={errorFor(state, "dueDate")}
            />
            <SelectField
              label="Priority"
              name="priority"
              options={PRIORITY_LABELS}
              defaultValue={v.priority}
              error={errorFor(state, "priority")}
            />
          </div>
          <TextAreaField
            label="Notes"
            name="notes"
            defaultValue={v.notes}
            maxLength={1000}
            error={errorFor(state, "notes")}
          />
          <CheckboxField label="Done" name="done" defaultChecked={v.done} />
        </>
      )}
    </EntityForm>
  );
}
