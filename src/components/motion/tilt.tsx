"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

/**
 * Subtle 3D hover tilt. `quickTo` reuses one tween per axis, so pointer moves
 * just retarget it (no new tweens, no React renders): smooth at 60fps+.
 * Only for real hover devices with motion allowed; touch screens and
 * reduced-motion users get a static card. Children stay clickable: the
 * wrapper only transforms, it never captures events.
 */
export function Tilt({
  children,
  className,
  max = 5,
}: {
  children: ReactNode;
  className?: string;
  /** Maximum tilt in degrees. Keep tall elements low (2-3). */
  max?: number;
}) {
  const el = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const node = el.current;
      if (!node) return;
      const mm = gsap.matchMedia();
      mm.add(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.set(node, { transformPerspective: 1000 });
          const toX = gsap.quickTo(node, "rotationX", {
            duration: 0.5,
            ease: "power3.out",
          });
          const toY = gsap.quickTo(node, "rotationY", {
            duration: 0.5,
            ease: "power3.out",
          });

          const onMove = (e: PointerEvent) => {
            const rect = node.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            toY(px * max * 2);
            toX(-py * max * 2);
          };
          const onLeave = () => {
            toX(0);
            toY(0);
          };

          node.addEventListener("pointermove", onMove);
          node.addEventListener("pointerleave", onLeave);
          return () => {
            node.removeEventListener("pointermove", onMove);
            node.removeEventListener("pointerleave", onLeave);
            gsap.set(node, { clearProps: "transform" });
          };
        },
      );
      return () => mm.revert();
    },
    { scope: el, dependencies: [max] },
  );

  return (
    <div ref={el} className={cn(className)}>
      {children}
    </div>
  );
}
