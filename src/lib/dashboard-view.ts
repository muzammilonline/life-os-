"use client";

// The active dashboard filter tab, shared between the tabs (ViewFilter) and
// the ambient 3D background, which tints itself to match. Client-only and not
// persisted: a page load always starts on "all".
import { useSyncExternalStore } from "react";

export const DASHBOARD_VIEWS = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "schedule", label: "Schedule" },
  { id: "trips", label: "Trips" },
] as const;

export type DashboardView = (typeof DASHBOARD_VIEWS)[number]["id"];

let current: DashboardView = "all";
const listeners = new Set<() => void>();

export function setDashboardView(view: DashboardView) {
  if (view === current) return;
  current = view;
  listeners.forEach((notify) => notify());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function useDashboardView(): DashboardView {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => "all",
  );
}
