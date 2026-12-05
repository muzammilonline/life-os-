"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";

/** Confirms, then runs a bound Server Action (which redirects when done). */
export function DeleteButton({
  action,
  itemLabel,
}: {
  action: () => Promise<void>;
  itemLabel: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-danger btn-sm"
      disabled={pending}
      aria-label={`Delete ${itemLabel}`}
      onClick={() => {
        if (!window.confirm(`Delete "${itemLabel}"? This can't be undone.`))
          return;
        startTransition(() => action());
      }}
    >
      <Trash2 aria-hidden className="size-3.5" strokeWidth={1.5} />
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
