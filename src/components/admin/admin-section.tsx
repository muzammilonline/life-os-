import { CheckCircle2, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Two-panel section: the list on the left, a sticky create/edit panel on the
 * right. `editing` switches the panel title.
 */
export function AdminSection({
  title,
  description,
  basePath,
  editing,
  saved,
  list,
  editor,
}: {
  title: string;
  description: string;
  basePath: string;
  editing: boolean;
  saved: boolean;
  list: ReactNode;
  editor: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {editing ? (
          <Link href={basePath} className="btn btn-ghost btn-sm">
            <Plus aria-hidden className="size-3.5" strokeWidth={1.5} />
            New
          </Link>
        ) : null}
      </header>

      {saved ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
        >
          <CheckCircle2 aria-hidden className="size-4" strokeWidth={1.5} />
          Saved.
        </p>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">{list}</div>
        <aside className="h-fit glass p-5 xl:sticky xl:top-6">
          <h2 className="mb-4 text-sm font-medium">
            {editing ? "Edit" : "Add new"}
          </h2>
          {editor}
        </aside>
      </div>
    </div>
  );
}

export function AdminList({
  empty,
  children,
}: {
  empty: string;
  children: ReactNode[];
}) {
  if (children.length === 0) {
    return (
      <p className="glass px-4 py-10 text-center text-sm text-muted">{empty}</p>
    );
  }
  return <ul className="space-y-2">{children}</ul>;
}

/** One list row: content on the left, Edit/Delete on the right. */
export function AdminRow({
  editHref,
  active,
  actions,
  children,
}: {
  editHref: string;
  active: boolean;
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <li
      className={`flex flex-wrap items-center gap-3 glass px-4 py-3 ${active ? "ring-2 ring-accent/60" : ""}`}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0 items-center gap-2">
        <Link href={editHref} className="btn btn-ghost btn-sm" scroll={false}>
          Edit
        </Link>
        {actions}
      </div>
    </li>
  );
}

export function Badge({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: "muted" | "accent" | "success" | "warning" | "danger";
}) {
  const tones = {
    muted: "border-border bg-surface text-muted",
    accent: "border-accent/30 bg-accent/10 text-accent",
    success: "border-success/30 bg-success/10 text-success",
    warning: "border-warning/30 bg-warning/10 text-warning",
    danger: "border-danger/30 bg-danger/10 text-danger",
  } as const;
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
