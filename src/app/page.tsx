import { Suspense } from "react";

import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { GsapReveal } from "@/components/motion/gsap-reveal";
import { ProfilePanel } from "@/components/profile/profile-panel";
import { AmbientSceneLazy } from "@/components/three/ambient-scene-lazy";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function HomePage() {
  return (
    <>
      {/* One fixed WebGL background for the page (behind everything, ignores the pointer). */}
      <AmbientSceneLazy />
      <section className="mx-auto grid w-full max-w-[1600px] gap-6 px-3.5 py-5 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] lg:gap-8 lg:py-10">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <GsapReveal>
            <ProfilePanel />
          </GsapReveal>
        </aside>

        <div className="min-w-0">
          <header className="mb-4 flex items-end justify-between gap-4 px-0.5">
            <div>
              <p className="eyebrow">Dashboard</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                Life OS
              </h2>
            </div>
            {/* Pinned top-right on phones/tablets, where the profile comes first. */}
            <ThemeToggle className="max-lg:fixed max-lg:top-3 max-lg:right-3 max-lg:z-50 max-lg:shadow-md" />
          </header>
          <Suspense fallback={<DashboardSkeleton />}>
            <Dashboard />
          </Suspense>
        </div>
      </section>
    </>
  );
}
