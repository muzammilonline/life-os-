import { BellRing } from "lucide-react";

export function ReminderBadge() {
  return (
    <BellRing
      aria-label="Reminder on"
      role="img"
      className="size-3.5 shrink-0 text-accent-2"
      strokeWidth={1.5}
    />
  );
}
