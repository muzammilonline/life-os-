import type { Metadata } from "next";

import {
  AdminList,
  AdminRow,
  AdminSection,
  Badge,
} from "@/components/admin/admin-section";
import { DeleteButton } from "@/components/admin/delete-button";
import { TodoForm } from "@/components/admin/forms/todo-form";
import { getTodo, listTodos, type TodoRow } from "@/db/admin-queries";
import { PRIORITY_LABELS } from "@/lib/options";
import { formatDay } from "@/lib/time";

import { deleteTodo } from "./actions";

export const metadata: Metadata = { title: "Todos" };

const BASE = "/admin/todos";

function toFormValues(row: TodoRow) {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? "",
    dueDate: row.dueDate ?? "",
    priority: row.priority,
    done: row.done,
  };
}

const priorityTone = { high: "danger", med: "warning", low: "muted" } as const;

export default async function TodosAdminPage({
  searchParams,
}: PageProps<"/admin/todos">) {
  const { edit, saved } = await searchParams;
  const [rows, editing] = await Promise.all([
    listTodos(),
    getTodo(typeof edit === "string" ? edit : undefined),
  ]);

  return (
    <AdminSection
      title="Todos"
      description="Things to get done. Tick them off here or on the home dashboard."
      basePath={BASE}
      editing={editing !== null}
      saved={typeof saved === "string"}
      list={
        <AdminList empty="Nothing to do. Nice.">
          {rows.map((row) => (
            <AdminRow
              key={row.id}
              editHref={`${BASE}?edit=${row.id}`}
              active={editing?.id === row.id}
              actions={
                <DeleteButton
                  action={deleteTodo.bind(null, row.id)}
                  itemLabel={row.title}
                />
              }
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-sm ${row.done ? "text-muted line-through" : ""}`}
                >
                  {row.title}
                </span>
                <Badge tone={priorityTone[row.priority]}>
                  {PRIORITY_LABELS[row.priority]}
                </Badge>
                {row.done ? <Badge tone="success">Done</Badge> : null}
              </div>
              {row.dueDate || row.notes ? (
                <p className="mt-1 truncate text-xs text-muted">
                  {row.dueDate ? `Due ${formatDay(row.dueDate)}` : ""}
                  {row.dueDate && row.notes ? " · " : ""}
                  {row.notes ?? ""}
                </p>
              ) : null}
            </AdminRow>
          ))}
        </AdminList>
      }
      editor={
        <TodoForm
          key={`${editing?.id ?? "new"}-${saved ?? ""}`}
          initial={editing ? toFormValues(editing) : null}
        />
      }
    />
  );
}
