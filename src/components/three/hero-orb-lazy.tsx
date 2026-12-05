"use client";

import dynamic from "next/dynamic";

// Three.js touches `window` and is heavy, so it's loaded only in the browser,
// after the page is interactive. The panel's gradient shows until then (and
// permanently if WebGL is unavailable).
export const HeroOrbLazy = dynamic(
  () => import("@/components/three/hero-orb").then((m) => m.HeroOrb),
  { ssr: false },
);
