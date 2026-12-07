"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useEffect, useRef, type ReactNode } from "react";

import {
  DASHBOARD_VIEWS,
  setDashboardView,
  useDashboardView,
  type DashboardView,
} from "@/lib/dashboard-view";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, Flip);

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Filter tabs above the bento grid. Purely presentational: it shows/hides the
 * grid's slots (each slot lists its views in `data-views`) and never touches
 * data. GSAP Flip records the layout, applies the change, then animates every
 * card from its old box to its new one; cards leaving fade out, arriving ones
 * fade in. The ambient 3D background picks up the active view and re-tints.
 */
export function ViewFilter({ children }: { children: ReactNode }) {
  const view = useDashboardView();
  const grid = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const lastFlip = useRef<gsap.core.Timeline | null>(null);

  // The store outlives this component, so start each mount from "all".
  useEffect(() => setDashboardView("all"), []);

  // Slide the active-tab pill under the selected button.
  useGSAP(
    () => {
      const active = tabs.current?.querySelector<HTMLElement>(
        `[data-view="${view}"]`,
      );
      if (!active) return;
      gsap.to("[data-pill]", {
        x: active.offsetLeft,
        width: active.offsetWidth,
        duration: reducedMotion() ? 0 : 0.45,
        ease: "power3.out",
      });
    },
    { scope: tabs, dependencies: [view] },
  );

  function select(next: DashboardView) {
    const el = grid.current;
    if (!el || next === view) return;
    setDashboardView(next);

    // A quick second click: stop the running transition where it is.
    lastFlip.current?.kill();
    const slots = gsap.utils.toArray<HTMLElement>(el.children);
    const state = Flip.getState(slots, { props: "opacity" });

    let visible = 0;
    for (const slot of slots) {
      const show =
        next === "all" || (slot.dataset.views ?? "").split(" ").includes(next);
      slot.style.display = show ? "" : "none";
      if (show) visible++;
    }
    el.dataset.filtered = String(next !== "all");
    el.dataset.solo = String(visible === 1);

    if (reducedMotion()) return;
    lastFlip.current = Flip.from(state, {
      duration: 0.55,
      ease: "power3.inOut",
      absolute: true,
      prune: true,
      onEnter: (entering) =>
        gsap.fromTo(
          entering,
          { opacity: 0, scale: 0.94, y: 12 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.45,
            delay: 0.15,
            ease: "power3.out",
            clearProps: "transform",
          },
        ),
      onLeave: (leaving) =>
        gsap.to(leaving, {
          opacity: 0,
          scale: 0.94,
          duration: 0.25,
          ease: "power2.in",
        }),
    });
  }

  return (
    <div className="space-y-4">
      <div
        ref={tabs}
        role="group"
        aria-label="Filter dashboard"
        className="relative flex w-full gap-1 overflow-x-auto glass rounded-full p-1 sm:w-fit"
      >
        <span
          data-pill
          aria-hidden
          className="absolute top-1 bottom-1 left-0 w-0 rounded-full bg-accent shadow-sm"
        />
        {DASHBOARD_VIEWS.map((option) => {
          const active = option.id === view;
          return (
            <button
              key={option.id}
              type="button"
              data-view={option.id}
              aria-pressed={active}
              onClick={() => select(option.id)}
              className={cn(
                "relative z-10 min-h-10 flex-1 rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-9 sm:flex-none sm:text-sm",
                active ? "text-on-accent" : "text-muted hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div ref={grid} className="bento" data-filtered="false" data-solo="false">
        {children}
      </div>
    </div>
  );
}
