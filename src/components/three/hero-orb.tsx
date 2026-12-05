"use client";

import { MeshDistortMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MathUtils, type Mesh } from "three";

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

function Orb({ animate }: { animate: boolean }) {
  const mesh = useRef<Mesh>(null);

  useFrame((state, delta) => {
    const m = mesh.current;
    if (!m || !animate) return;
    // Slow spin, plus an eased tilt toward the pointer while hovering.
    m.rotation.y += delta * 0.25;
    m.rotation.x = MathUtils.damp(
      m.rotation.x,
      -state.pointer.y * 0.5,
      4,
      delta,
    );
    m.position.x = MathUtils.damp(
      m.position.x,
      state.pointer.x * 0.25,
      4,
      delta,
    );
  });

  return (
    <mesh ref={mesh} scale={1.15}>
      <icosahedronGeometry args={[1, 24]} />
      <MeshDistortMaterial
        color="#8b7cf6"
        emissive="#2a1f6b"
        roughness={0.25}
        metalness={0.35}
        distort={0.32}
        speed={animate ? 1.4 : 0}
      />
    </mesh>
  );
}

/**
 * Decorative, interactive 3D accent. Renders continuously only while on
 * screen and motion is allowed; otherwise it draws a single static frame.
 */
export function HeroOrb() {
  const wrapper = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const reducedMotion = usePrefersReducedMotion();
  const animate = visible && !reducedMotion;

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
        camera={{ position: [0, 0, 3.4], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 4, 5]} intensity={1.6} />
        <pointLight position={[-4, -2, 2]} intensity={25} color="#38bdf8" />
        <Orb animate={animate} />
      </Canvas>
    </div>
  );
}
