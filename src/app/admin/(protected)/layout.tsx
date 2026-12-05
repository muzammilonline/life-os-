import { ExternalLink, LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { logout } from "@/app/admin/actions";
import { AdminNav, AdminNavLinks } from "@/components/admin/admin-nav";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { requireOwner } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false },
};

async function SignedInAs() {
  const { email } = await requireOwner();
  return (
    <p className="truncate px-3 text-xs text-muted" title={email}>
      {email}
    </p>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-strong" />
      <div className="h-64 animate-pulse glass" />
    </div>
  );
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:py-10">
      <aside className="h-fit space-y-4 glass p-3 lg:sticky lg:top-6">
        <div className="flex items-start justify-between gap-2 pt-2 pr-1 pl-3">
          <div>
            <p className="eyebrow">Life OS</p>
            <p className="text-sm font-semibold">Admin</p>
          </div>
          <ThemeToggle />
        </div>
        <Suspense fallback={<AdminNavLinks pathname={null} />}>
          <AdminNav />
        </Suspense>
        <div className="space-y-2 border-t border-border pt-3">
          <Suspense fallback={<div className="h-4" />}>
            <SignedInAs />
          </Suspense>
          <div className="flex flex-wrap gap-2 px-1">
            <Link href="/" className="btn btn-ghost btn-sm">
              <ExternalLink
                aria-hidden
                className="size-3.5"
                strokeWidth={1.5}
              />
              View site
            </Link>
            <form action={logout}>
              <button type="submit" className="btn btn-ghost btn-sm">
                <LogOut aria-hidden className="size-3.5" strokeWidth={1.5} />
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      {/* Pages read the session (and searchParams), so they stream in here. */}
      <div className="min-w-0">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </div>
    </div>
  );
}
