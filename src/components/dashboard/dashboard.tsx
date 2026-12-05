import { Lock, Settings2 } from "lucide-react";
import Link from "next/link";

import { GsapReveal } from "@/components/motion/gsap-reveal";
import { sampleDashboard } from "@/data/sample-dashboard";
import { getDashboardData } from "@/db/queries";
import { isOwner } from "@/lib/session";

import { BentoGrid } from "./bento-grid";

/** Real data for the owner; a sample preview for everyone else. */
export async function Dashboard() {
  const owner = await isOwner();
  const data = owner ? await getDashboardData() : sampleDashboard;

  return (
    <GsapReveal className="space-y-4" delay={0.15}>
      {owner ? (
        <div data-reveal className="flex justify-end">
          <Link href="/admin" className="btn btn-ghost btn-sm">
            <Settings2 aria-hidden className="size-3.5" strokeWidth={1.5} />
            Manage
          </Link>
        </div>
      ) : (
        <div
          data-reveal
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-accent/20 bg-indigo-50 px-4 py-3 text-[15px] shadow-sm sm:text-sm dark:bg-indigo-950/40"
        >
          <Lock
            aria-hidden
            className="size-4 shrink-0 text-accent"
            strokeWidth={1.75}
          />
          <p className="min-w-[12rem] flex-1 text-foreground/80">
            You&apos;re viewing a preview with sample data. The real Life OS is
            private.
          </p>
          <Link href="/admin/login" className="btn btn-primary btn-sm">
            Sign in
          </Link>
        </div>
      )}
      <BentoGrid data={data} live={owner} />
    </GsapReveal>
  );
}
