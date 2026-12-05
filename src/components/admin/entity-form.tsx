"use client";

import Link from "next/link";
import { startTransition, useActionState, type ReactNode } from "react";

import type { FormState } from "@/lib/validation";

/**
 * Wraps a create/edit form around a Server Action that returns FormState on
 * validation errors and redirects on success. It submits manually rather than
 * through the `action` prop, so React doesn't reset the fields when there are
 * errors.
 */
export function EntityForm({
  action,
  submitLabel,
  cancelHref,
  children,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submitLabel: string;
  cancelHref?: string;
  children: (state: FormState) => ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {children(state)}
      {state?.message ? (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex gap-2 pt-1">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {cancelHref ? (
          <Link href={cancelHref} className="btn btn-ghost">
            Cancel
          </Link>
        ) : null}
      </div>
    </form>
  );
}
