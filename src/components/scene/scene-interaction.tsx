"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { FitView } from "./fit-view";

export type Inspection<Id extends string | number> = {
  focus: Id | null;
  describe: (id: Id) => { label: string; description: string };
  hover: (id: Id | null) => void;
  select: (id: Id) => void;
};

export function Inspectable<Id extends string | number>({ id, inspection, children }: {
  id: Id;
  inspection: Inspection<Id>;
  children: ReactNode;
}) {
  return (
    <group
      onPointerOver={event => { event.stopPropagation(); inspection.hover(id); }}
      onPointerOut={() => inspection.hover(null)}
      onClick={event => {
        event.stopPropagation();
        if (event.delta < 5) inspection.select(id);
      }}
    >
      {children}
    </group>
  );
}

// Keep labels in the page's focus order and outside the canvas pointer handlers.
// Project the anchor points each frame so labels follow the camera at a fixed font size.
export function LabelPositions({ layer }: { layer: RefObject<HTMLDivElement | null> }) {
  const point = useRef(new Vector3());
  useFrame(({ camera, size }) => {
    const labels = layer.current;
    if (!labels) return;
    camera.updateMatrixWorld();
    for (const node of labels.children) {
      const label = node as HTMLElement;
      const above = label.dataset.above === "true";
      const x = Number(label.dataset.x);
      const y = label.dataset.y !== undefined ? Number(label.dataset.y) : above ? 1.85 : x ? -1.98 : -1.1;
      const p = point.current.set(x, y, 0).project(camera);
      const left = (1 + p.x) * size.width / 2;
      const narrowLink = label.dataset.y === undefined && x === 0 && size.width < 390;
      const offset = above ? -30 : narrowLink ? 52 : 30;
      const top = (1 - p.y) * size.height / 2 + offset;
      const position = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0) translate(-50%,-50%)`;
      if (label.style.transform !== position) label.style.setProperty("transform", position);
    }
  });
  return null;
}

export function Label<Id extends string | number>({ id, text, compact, x = 0, y, above = false, active, inspection }: {
  id: Id;
  text: ReactNode;
  compact?: boolean;
  x?: number;
  y?: number;
  above?: boolean;
  active: boolean;
  inspection: Inspection<Id>;
}) {
  const focused = inspection.focus === id;
  return (
    <button
      type="button"
      data-x={x}
      data-y={y}
      data-above={above}
      aria-label={`Inspect ${inspection.describe(id).label}`}
      onPointerEnter={event => { if (event.pointerType === "mouse") inspection.hover(id); }}
      onPointerLeave={() => inspection.hover(null)}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) inspection.hover(id); }}
      onBlur={() => inspection.hover(null)}
      onClick={() => inspection.select(id)}
      className="pointer-events-auto absolute top-0 left-0 whitespace-nowrap rounded-lg border bg-[var(--panel-strong)] px-2 py-1.5 text-sm font-semibold shadow-sm sm:px-3 sm:text-base"
      style={{
        ...(compact ? { padding: "4px 6px", fontSize: "clamp(12px, 2vw, 15px)", lineHeight: 1.25 } : {}),
        borderColor: focused || active ? "var(--brand)" : "var(--border)",
        color: focused ? "var(--brand)" : "var(--text)",
      }}
    >
      {text}
    </button>
  );
}

export function Camera({ rotate, reset, aspect = 1.56, maxZoom = 1.42 }: { rotate: boolean; reset: number; aspect?: number; maxZoom?: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => { controls.current?.reset(); }, [reset]);

  // Reverse the orbit before the two endpoints line up in projection.
  useFrame(() => {
    const orbit = controls.current;
    if (!orbit || !rotate) return;
    const angle = orbit.getAzimuthalAngle();
    if (angle > 0.42) orbit.autoRotateSpeed = 0.52;
    if (angle < -0.42) orbit.autoRotateSpeed = -0.52;
  });

  return (
    <>
      <FitView aspect={aspect} maxZoom={maxZoom} />
      <OrbitControls
        ref={controls}
        autoRotate={rotate}
        autoRotateSpeed={0.52}
        minDistance={8}
        maxDistance={26}
        minPolarAngle={0.85}
        maxPolarAngle={Math.PI / 2}
        minAzimuthAngle={-0.72}
        maxAzimuthAngle={0.72}
        enableDamping
        enableZoom
        enableRotate
        enablePan
      />
    </>
  );
}
