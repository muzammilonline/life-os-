"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MathUtils, type Group } from "three";

import { useTheme } from "@/lib/use-theme";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mql = window.matchMedia(reducedMotionQuery);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => true,
  );
}

/**
 * One routine track: a thin ring with a satellite that travels around it.
 * Food, medicines and appointments each get one, at their own pace.
 */
const ORBITS = [
  { radius: 0.62, tilt: [0.25, 0, 0.1], speed: 0.9, color: "#059669" }, // food
  { radius: 0.9, tilt: [-0.35, 0, -0.25], speed: 0.55, color: "#4f46e5" }, // medicines
  { radius: 1.18, tilt: [0.5, 0, 0.35], speed: 0.32, color: "#0ea5e9" }, // appointments
] as const;

const TICKS = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
const DIAL_RADIUS = 1.45;

function Orbit({
  radius,
  tilt,
  speed,
  color,
  index,
  animate,
}: (typeof ORBITS)[number] & { index: number; animate: boolean }) {
  const spinner = useRef<Group>(null);

  useFrame((_, delta) => {
    if (spinner.current && animate) spinner.current.rotation.z += delta * speed;
  });

  return (
    <group rotation={[Math.PI / 2 + tilt[0], tilt[1], tilt[2]]}>
      <mesh>
        <torusGeometry args={[radius, 0.012, 8, 96]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      {/* Start satellites at different angles so the static frame looks balanced. */}
      <group ref={spinner} rotation={[0, 0, index * 2.1]}>
        <mesh position={[radius, 0, 0]}>
          <sphereGeometry args={[0.075, 20, 20]} />
          <meshStandardMaterial color={color} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function RoutineOrbit({ animate, dark }: { animate: boolean; dark: boolean }) {
  const root = useRef<Group>(null);
  const dial = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!animate) return;
    // The clock dial turns slowly; the whole system eases toward the pointer.
    if (dial.current) dial.current.rotation.z -= delta * 0.08;
    const r = root.current;
    if (!r) return;
    r.rotation.x = MathUtils.damp(
      r.rotation.x,
      0.35 - state.pointer.y * 0.25,
      4,
      delta,
    );
    r.rotation.y = MathUtils.damp(
      r.rotation.y,
      state.pointer.x * 0.4,
      4,
      delta,
    );
  });

  return (
    <group ref={root} rotation={[0.35, 0, 0]}>
      {/* Core: "today" */}
      <mesh>
        <sphereGeometry args={[0.24, 32, 32]} />
        <meshStandardMaterial color="#4f46e5" roughness={0.2} metalness={0.1} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.34, 32, 32]} />
        <meshStandardMaterial
          color="#c7d2fe"
          transparent
          opacity={0.35}
          roughness={0.1}
          depthWrite={false}
        />
      </mesh>

      {ORBITS.map((orbit, i) => (
        <Orbit key={orbit.color} {...orbit} index={i} animate={animate} />
      ))}

      {/* Clock dial: 12 hour ticks lying flat around the system */}
      <group ref={dial} rotation={[Math.PI / 2, 0, 0]}>
        {TICKS.map((angle, i) => (
          <mesh
            key={angle}
            position={[
              Math.cos(angle) * DIAL_RADIUS,
              Math.sin(angle) * DIAL_RADIUS,
              0,
            ]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[i % 3 === 0 ? 0.16 : 0.08, 0.022, 0.022]} />
            <meshStandardMaterial
              color={
                i % 3 === 0
                  ? dark
                    ? "#cbd5e1"
                    : "#334155"
                  : dark
                    ? "#64748b"
                    : "#94a3b8"
              }
              roughness={0.5}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Decorative 3D "Life OS" motif: a clock dial with three routine orbits around
 * a core. Renders continuously only while on screen and motion is allowed;
 * otherwise it draws a single static frame.
 */
export function HeroOrb() {
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const reducedMotion = usePrefersReducedMotion();
  const animate = visible && !reducedMotion;
  // Ticks need lighter colours to stay visible on the dark background.
  const dark = useTheme() === "dark";

  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry?.isIntersecting ?? false),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapper} aria-hidden className="absolute inset-0">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={animate ? "always" : "demand"}
        camera={{ position: [0, 0, 4.4], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <hemisphereLight args={["#ffffff", "#e2e8f0", 1.4]} />
        <directionalLight position={[3, 4, 5]} intensity={1.8} />
        <RoutineOrbit animate={animate} dark={dark} />
      </Canvas>
    </div>
  );
}
