"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import {
  Color,
  MathUtils,
  type Group,
  type HemisphereLight,
  type MeshStandardMaterial,
  type PointsMaterial,
} from "three";

import { useDashboardView, type DashboardView } from "@/lib/dashboard-view";
import { DEFAULT_TIME_ZONE } from "@/lib/time";
import { useTheme } from "@/lib/use-theme";

// ---------------------------------------------------------------------------
// Palette: the accent follows the active dashboard tab; the light follows the
// time of day in the owner's timezone. Light/dark variants match globals.css.
// ---------------------------------------------------------------------------
const VIEW_ACCENT: Record<DashboardView, { light: string; dark: string }> = {
  all: { light: "#4f46e5", dark: "#818cf8" }, // indigo
  today: { light: "#059669", dark: "#34d399" }, // emerald
  schedule: { light: "#0284c7", dark: "#38bdf8" }, // sky
  trips: { light: "#d97706", dark: "#fbbf24" }, // amber
};

type DayPhase = "dawn" | "day" | "dusk" | "night";

const PHASE_LIGHT: Record<DayPhase, { sky: string; intensity: number }> = {
  dawn: { sky: "#fde68a", intensity: 1.2 },
  day: { sky: "#ffffff", intensity: 1.4 },
  dusk: { sky: "#fbcfe8", intensity: 1.1 },
  night: { sky: "#c7d2fe", intensity: 0.9 },
};

function currentPhase(): DayPhase {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: DEFAULT_TIME_ZONE,
    }).format(new Date()),
  );
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}

/** Re-checks every 10 minutes; cheap and keeps long-open tabs in sync. */
function useDayPhase(): DayPhase {
  const [phase, setPhase] = useState<DayPhase>(currentPhase);
  useEffect(() => {
    const id = window.setInterval(() => setPhase(currentPhase()), 600_000);
    return () => window.clearInterval(id);
  }, []);
  return phase;
}

// ---------------------------------------------------------------------------
// Environment hooks: reduced motion, tab visibility, pointer position.
// ---------------------------------------------------------------------------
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

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function useTabHidden() {
  return useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  );
}

/**
 * The canvas ignores pointer events (it sits behind the UI), so the pointer is
 * read from window. Stored in a ref: moving the mouse never re-renders React.
 */
function useWindowPointer() {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return pointer;
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/** Evenly spread points on a unit sphere (Fibonacci lattice). */
function fibonacciSphere(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    positions.set([Math.cos(theta) * r, y, Math.sin(theta) * r], i * 3);
  }
  return positions;
}

/** Orbits: a "daily cycle" ring near the equator, two tilted "travel" rings. */
const RINGS = [
  { radius: 1.32, tilt: [0.18, 0, 0.08], speed: 0.45, accent: true },
  { radius: 1.58, tilt: [-0.5, 0, 0.42], speed: 0.28, accent: false },
  { radius: 1.86, tilt: [0.72, 0, -0.3], speed: 0.18, accent: false },
] as const;

type SceneProps = {
  accent: string;
  dark: boolean;
  phase: DayPhase;
  animate: boolean;
  pointer: RefObject<{ x: number; y: number }>;
};

function Globe({ accent, dark, phase, animate, pointer }: SceneProps) {
  const root = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const rings = useRef<(Group | null)[]>([]);
  const dots = useRef<PointsMaterial>(null);
  const accentMats = useRef<(MeshStandardMaterial | null)[]>([]);
  const hemi = useRef<HemisphereLight>(null);
  const { viewport, invalidate } = useThree();

  const isNarrow = viewport.aspect < 1;
  const points = useMemo(
    () => fibonacciSphere(isNarrow ? 520 : 900),
    [isNarrow],
  );

  const target = useMemo(() => new Color(accent), [accent]);
  const skyTarget = useMemo(() => new Color(PHASE_LIGHT[phase].sky), [phase]);

  // With reduced motion there is no render loop to ease colours, so apply
  // them at once and draw a single frame.
  useEffect(() => {
    if (animate) return;
    dots.current?.color.copy(target);
    accentMats.current.forEach((m) => m?.color.copy(target));
    hemi.current?.color.copy(skyTarget);
    invalidate();
  }, [animate, target, skyTarget, invalidate]);

  useFrame((_, delta) => {
    if (!animate) return;
    const ease = 1 - Math.exp(-2.5 * delta);
    dots.current?.color.lerp(target, ease);
    accentMats.current.forEach((m) => m?.color.lerp(target, ease));
    hemi.current?.color.lerp(skyTarget, ease);

    if (spin.current) spin.current.rotation.y += delta * 0.06;
    rings.current.forEach((ring, i) => {
      if (ring) ring.rotation.z += delta * RINGS[i]!.speed;
    });

    // Parallax: ease the whole system toward the cursor.
    const r = root.current;
    const p = pointer.current;
    if (r && p) {
      r.rotation.x = MathUtils.damp(r.rotation.x, 0.25 - p.y * 0.22, 3, delta);
      r.rotation.y = MathUtils.damp(r.rotation.y, p.x * 0.35, 3, delta);
    }
  });

  // Desktop: sit to the right, behind the dashboard. Phones: centred, higher.
  const size = Math.min(viewport.width, viewport.height);
  const scale = isNarrow ? viewport.width * 0.3 : size * 0.28;
  const position: [number, number, number] = isNarrow
    ? [0, viewport.height * 0.18, 0]
    : [viewport.width * 0.2, -viewport.height * 0.02, 0];

  const neutral = dark ? "#334155" : "#cbd5e1";

  return (
    <>
      <hemisphereLight
        ref={hemi}
        args={[PHASE_LIGHT[phase].sky, dark ? "#0b1020" : "#e2e8f0"]}
        intensity={PHASE_LIGHT[phase].intensity}
      />
      <directionalLight position={[4, 5, 6]} intensity={dark ? 0.8 : 1.2} />

      <group
        ref={root}
        position={position}
        scale={scale}
        rotation={[0.25, 0, 0]}
      >
        <group ref={spin}>
          {/* Dotted globe */}
          <points>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[points, 3]}
              />
            </bufferGeometry>
            <pointsMaterial
              ref={dots}
              color={accent}
              size={0.022}
              sizeAttenuation
              transparent
              opacity={dark ? 0.75 : 0.6}
              depthWrite={false}
            />
          </points>
          {/* Faint low-poly wireframe shell */}
          <mesh>
            <icosahedronGeometry args={[1.002, 2]} />
            <meshBasicMaterial
              color={dark ? "#94a3b8" : "#64748b"}
              wireframe
              transparent
              opacity={dark ? 0.1 : 0.08}
              depthWrite={false}
            />
          </mesh>
        </group>

        {RINGS.map((ring, i) => (
          <group
            key={ring.radius}
            rotation={[Math.PI / 2 + ring.tilt[0], ring.tilt[1], ring.tilt[2]]}
          >
            <mesh>
              <torusGeometry args={[ring.radius, 0.006, 6, 128]} />
              <meshStandardMaterial
                ref={(m) => {
                  if (ring.accent) accentMats.current[i] = m;
                }}
                color={ring.accent ? accent : neutral}
                roughness={0.5}
                transparent
                opacity={ring.accent ? 0.9 : 0.7}
              />
            </mesh>
            {/* Satellite: a day's routine / a trip in flight */}
            <group
              ref={(g) => {
                rings.current[i] = g;
              }}
              rotation={[0, 0, i * 2.2]}
            >
              <mesh position={[ring.radius, 0, 0]}>
                <sphereGeometry args={[0.045, 16, 16]} />
                <meshStandardMaterial
                  ref={(m) => {
                    accentMats.current[RINGS.length + i] = m;
                  }}
                  color={accent}
                  roughness={0.3}
                />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </>
  );
}

/**
 * Fixed, full-screen ambient background: one WebGL context for the whole page.
 * - `pointer-events-none` and `-z-10`: never blocks or covers the UI.
 * - Pauses completely while the tab is hidden; draws one static frame when the
 *   user prefers reduced motion. R3F disposes the renderer, geometries and
 *   materials when it unmounts; the listeners above clean themselves up.
 */
export function AmbientScene() {
  const theme = useTheme();
  const view = useDashboardView();
  const phase = useDayPhase();
  const reducedMotion = usePrefersReducedMotion();
  const hidden = useTabHidden();
  const pointer = useWindowPointer();

  const dark = theme === "dark";
  const accent = VIEW_ACCENT[view][dark ? "dark" : "light"];
  const animate = !reducedMotion && !hidden;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 motion-safe:animate-[ambient-in_1.2s_ease-out_both]"
    >
      <Canvas
        dpr={[1, 1.5]}
        frameloop={hidden ? "never" : animate ? "always" : "demand"}
        camera={{ position: [0, 0, 6], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <Globe
          accent={accent}
          dark={dark}
          phase={phase}
          animate={animate}
          pointer={pointer}
        />
      </Canvas>
    </div>
  );
}
