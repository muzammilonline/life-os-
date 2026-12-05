"use client";

import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ADMIN_SECTIONS } from "@/components/admin/sections";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

const linkClass =
  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-surface-strong";

/** The links; `pathname` null renders them without an active state. */
export function AdminNavLinks({ pathname }: { pathname: string | null }) {
  const overviewActive = pathname === "/admin";
  return (
    <nav
      aria-label="Admin sections"
      className="flex gap-1 overflow-x-auto lg:flex-col"
    >
      <Link
        href="/admin"
        aria-current={overviewActive ? "page" : undefined}
        className={cn(
          linkClass,
          overviewActive && "bg-surface-strong text-accent",
        )}
      >
        <LayoutDashboard
          aria-hidden
          className="size-4.5 shrink-0"
          strokeWidth={1.5}
        />
        Overview
      </Link>
      {ADMIN_SECTIONS.map((section) => {
        const active = pathname?.startsWith(section.href) ?? false;
        return (
          <Link
            key={section.href}
            href={section.href}
            aria-current={active ? "page" : undefined}
            className={cn(linkClass, active && "bg-surface-strong text-accent")}
          >
            <MaterialIcon name={section.icon} className="text-lg" />
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Highlights the current section. Render inside <Suspense> (reads the URL). */
export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />;
}
