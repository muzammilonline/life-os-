import type { ComponentProps, ReactNode } from "react";

import { CHANNEL_LABELS, WEEKDAYS } from "@/lib/options";
import { cn } from "@/lib/utils";
import type { FormState } from "@/lib/validation";

export function errorFor(state: FormState, name: string): string | undefined {
  return state?.fieldErrors?.[name]?.[0];
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

type InputProps = ComponentProps<"input"> & {
  label: string;
  name: string;
  error?: string;
  hint?: string;
};

export function TextField({
  label,
  name,
  error,
  hint,
  className,
  ...props
}: InputProps) {
  return (
    <Field
      label={label}
      htmlFor={name}
      error={error}
      hint={hint}
      className={className}
    >
      <input
        id={name}
        name={name}
        className="input"
        aria-invalid={error ? true : undefined}
        {...props}
      />
    </Field>
  );
}

export function TextAreaField({
  label,
  name,
  error,
  className,
  ...props
}: ComponentProps<"textarea"> & {
  label: string;
  name: string;
  error?: string;
}) {
  return (
    <Field label={label} htmlFor={name} error={error} className={className}>
      <textarea
        id={name}
        name={name}
        rows={3}
        className="input resize-y"
        aria-invalid={error ? true : undefined}
        {...props}
      />
    </Field>
  );
}

export function SelectField({
  label,
  name,
  options,
  error,
  className,
  ...props
}: ComponentProps<"select"> & {
  label: string;
  name: string;
  options: Record<string, string>;
  error?: string;
}) {
  return (
    <Field label={label} htmlFor={name} error={error} className={className}>
      <select
        id={name}
        name={name}
        className="input"
        aria-invalid={error ? true : undefined}
        {...props}
      >
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value} className="bg-background">
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

const pill =
  "border-border text-muted cursor-pointer rounded-full border px-2.5 py-1 text-xs transition-colors select-none peer-checked:border-accent peer-checked:bg-accent/20 peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-accent";

/** Uncontrolled weekday checkboxes named `daysOfWeek` (values 0–6). */
export function DaysField({
  defaultValue,
  error,
  name = "daysOfWeek",
}: {
  defaultValue: number[];
  error?: string;
  name?: string;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-sm">Days</legend>
      <div className="flex flex-wrap gap-1.5">
        {WEEKDAYS.map((day, index) => (
          <label key={day}>
            <input
              type="checkbox"
              name={name}
              value={index}
              defaultChecked={defaultValue.includes(index)}
              className="peer sr-only"
            />
            <span className={pill}>{day}</span>
          </label>
        ))}
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </fieldset>
  );
}

/** Email/SMS reminder checkboxes named `channels`. */
export function ChannelsField({ defaultValue }: { defaultValue: string[] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm">Reminders</legend>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(CHANNEL_LABELS).map(([value, text]) => (
          <label key={value}>
            <input
              type="checkbox"
              name="channels"
              value={value}
              defaultChecked={defaultValue.includes(value)}
              className="peer sr-only"
            />
            <span className={pill}>{text}</span>
          </label>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">
        Leave both off for no reminders.
      </p>
    </fieldset>
  );
}

export function CheckboxField({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-4 accent-accent"
      />
      {label}
    </label>
  );
}
