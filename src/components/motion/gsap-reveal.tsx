"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(useGSAP);

/**
 * Fades and lifts every `[data-reveal]` descendant in, staggered, on mount.
 * globals.css hides those elements up front (only when motion is allowed) to
 * avoid a flash; with reduced motion nothing is hidden and nothing animates.
 */
export function GsapReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-reveal]",
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            delay,
            duration: 0.7,
            ease: "power3.out",
            stagger: 0.07,
            // Keep the inline opacity:1 (the CSS default is 0); drop the
            // transform so it doesn't create stacking contexts afterwards.
            clearProps: "transform",
          },
        );
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
