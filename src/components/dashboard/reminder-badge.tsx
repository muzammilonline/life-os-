import { BellRing } from "lucide-react";

export function ReminderBadge() {
  return (
    <BellRing
      aria-label="Reminder on"
      role="img"
      className="mt-0.5 size-4 shrink-0 text-accent-2 sm:size-3.5"
      strokeWidth={1.5}
    />
  );
}
