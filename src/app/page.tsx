import { Suspense } from "react";

import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { GsapReveal } from "@/components/motion/gsap-reveal";
import { ProfilePanel } from "@/components/profile/profile-panel";

export default function HomePage() {
  return (
    <section className="mx-auto grid w-full max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] lg:py-10">
      <aside className="lg:sticky lg:top-10 lg:self-start">
        <GsapReveal>
          <ProfilePanel />
        </GsapReveal>
      </aside>

      <div className="min-w-0">
        <header className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">
              Life OS
            </h2>
          </div>
        </header>
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </div>
    </section>
  );
}
