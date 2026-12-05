import type { MaterialIconName } from "@/components/ui/material-icon";

// Shared by the admin nav (client) and the overview page (server), so it lives
// outside any "use client" module.
export const ADMIN_SECTIONS: {
  href: string;
  label: string;
  icon: MaterialIconName;
}[] = [
  { href: "/admin/food", label: "Food routine", icon: "restaurant" },
  { href: "/admin/medicines", label: "Medicines", icon: "medication" },
  { href: "/admin/appointments/job", label: "Job appointments", icon: "work" },
  {
    href: "/admin/appointments/personal",
    label: "Personal appointments",
    icon: "event",
  },
  { href: "/admin/vacations", label: "Vacations", icon: "flight" },
  { href: "/admin/todos", label: "Todos", icon: "checklist" },
];
