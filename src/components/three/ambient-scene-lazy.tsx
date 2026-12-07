"use client";

import dynamic from "next/dynamic";

// Three.js touches `window` and is heavy, so the ambient background loads only
// in the browser, after the page is interactive. Until then (or without WebGL)
// the plain page background shows; nothing depends on it.
export const AmbientSceneLazy = dynamic(
  () => import("@/components/three/ambient-scene").then((m) => m.AmbientScene),
  { ssr: false },
);
