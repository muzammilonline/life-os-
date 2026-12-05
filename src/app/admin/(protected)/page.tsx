import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ADMIN_SECTIONS } from "@/components/admin/sections";
import { MaterialIcon } from "@/components/ui/material-icon";
import { getAdminCounts } from "@/db/admin-queries";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const counts = await getAdminCounts();
  const stats: Record<string, { value: number; label: string }> = {
    "/admin/food": { value: counts.food, label: "active meals" },
    "/admin/medicines": { value: counts.medicines, label: "active medicines" },
    "/admin/appointments/job": { value: counts.job, label: "upcoming" },
    "/admin/appointments/personal": {
      value: counts.personal,
      label: "upcoming",
    },
    "/admin/vacations": { value: counts.vacations, label: "planned trips" },
    "/admin/todos": { value: counts.todos, label: "open todos" },
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted">
          Manage everything shown on your Life OS dashboard.
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {ADMIN_SECTIONS.map((section) => {
          const stat = stats[section.href];
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                className="group flex items-center gap-4 glass p-5 transition-colors hover:border-border-strong"
              >
                <span className="grid size-11 place-items-center rounded-xl border border-border bg-surface-strong text-2xl text-accent">
                  <MaterialIcon name={section.icon} />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{section.label}</p>
                  <p className="text-xs text-muted">
                    <span className="text-lg font-semibold text-foreground">
                      {stat?.value ?? 0}
                    </span>{" "}
                    {stat?.label}
                  </p>
                </div>
                <ArrowRight
                  aria-hidden
                  className="size-4 text-muted transition-colors group-hover:text-accent"
                  strokeWidth={1.5}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
