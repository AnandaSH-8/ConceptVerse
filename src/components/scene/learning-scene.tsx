"use client";

import { Html, OrbitControls, Text } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { MathUtils, Quaternion, Vector3, type Group } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import { TooltipCard } from "@/components/ui/tooltip-card";
import type { LearningLesson } from "@/data/learning-lessons";

type Theme = "dark" | "light";
type Point = [number, number, number];

const sceneColor = (theme: Theme) => theme === "dark" ? "#07111F" : "#F3F6FA";
const accent = (theme: Theme) => theme === "dark" ? "#FF982F" : "#E87918";

function actorPositions(lesson: LearningLesson): Point[] {
  const count = lesson.actors.length;
  if (lesson.visual === "tree") {
    return lesson.actors.map((_, index) => {
      if (index === 0) return [0, 2.9, 0];
      const row = Math.floor((index - 1) / 3);
      const slot = (index - 1) % 3;
      const rowCount = Math.min(3, count - 1 - row * 3);
      return [(slot - (rowCount - 1) / 2) * 4.2, 1.15 - row * 2.05, 0] as Point;
    });
  }
  if (lesson.visual === "compare") {
    const split = Math.ceil(count / 2);
    return lesson.actors.map((_, index) => {
      const side = index < split ? -1 : 1;
      const row = index < split ? index : index - split;
      const rows = side < 0 ? split : count - split;
      return [side * 4.2, (rows - 1 - row) * 1.5 + 0.25, 0] as Point;
    });
  }
  if (lesson.visual === "loop" || lesson.visual === "network") {
    const radiusX = lesson.visual === "network" ? 6.1 : 4.8;
    const radiusY = lesson.visual === "network" ? 3.15 : 2.65;
    return lesson.actors.map((_, index) => {
      const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
      return [Math.cos(angle) * radiusX, 0.3, Math.sin(angle) * radiusY] as Point;
    });
  }
  if (lesson.visual === "layers") {
    return lesson.actors.map((_, index) => [0, (count - 1 - index) * 1.35 + 0.25, 0] as Point);
  }
  if (lesson.visual === "storage") {
    return lesson.actors.map((_, index) => [((count - 1) / 2 - index) * 3.45, 0.35, index % 2 ? -0.4 : 0.4] as Point);
  }
  return lesson.actors.map((_, index) => [((count - 1) / 2 - index) * (13.4 / Math.max(1, count - 1)), 0.3, 0] as Point);
}

function Actor({ lesson, index, position, active, selected, hovered, dimmed, theme, onHover, onLeave, onSelect }: {
  lesson: LearningLesson;
  index: number;
  position: Point;
  active: boolean;
  selected: boolean;
  hovered: boolean;
  dimmed: boolean;
  theme: Theme;
  onHover: () => void;
  onLeave: () => void;
  onSelect: () => void;
}) {
  const group = useRef<Group>(null);
  const actor = lesson.actors[index];
  const isStorage = /database|store|cache|storage|heap|redis|ledger|memory/i.test(`${actor.label} ${actor.role}`) || lesson.visual === "storage";
  const isRound = lesson.visual === "tree" || /queue|message|event|token/i.test(`${actor.label} ${actor.role}`);

  useFrame((state) => {
    if (!group.current) return;
    group.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.15 + index * 0.8) * 0.045;
    const target = active || selected || hovered ? 1.075 : 1;
    group.current.scale.lerp(new Vector3(target, target, target), 0.12);
  });

  return (
    <group ref={group} position={position}>
      <group onPointerOver={(event) => { event.stopPropagation(); onHover(); }} onPointerOut={onLeave} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
        {isStorage ? (
          <mesh castShadow position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.93, 0.93, 1.22, 32]} />
            <meshPhysicalMaterial color={theme === "dark" ? "#263B56" : "#D6E1EE"} emissive={active || selected ? accent(theme) : "#2563EB"} emissiveIntensity={active || selected ? 0.34 : 0.08} metalness={0.36} roughness={0.3} clearcoat={0.2} />
          </mesh>
        ) : isRound ? (
          <mesh castShadow position={[0, 0.52, 0]}>
            <sphereGeometry args={[0.82, 32, 24]} />
            <meshPhysicalMaterial color={theme === "dark" ? "#243852" : "#DCE7F3"} emissive={active || selected ? accent(theme) : "#2563EB"} emissiveIntensity={active || selected ? 0.34 : 0.08} metalness={0.26} roughness={0.28} clearcoat={0.25} />
          </mesh>
        ) : (
          <mesh castShadow position={[0, 0.52, 0]}>
            <boxGeometry args={[1.9, 1.08, 0.82]} />
            <meshPhysicalMaterial color={theme === "dark" ? "#243852" : "#DCE7F3"} emissive={active || selected ? accent(theme) : "#2563EB"} emissiveIntensity={active || selected ? 0.34 : 0.08} metalness={0.32} roughness={0.28} clearcoat={0.25} />
          </mesh>
        )}
        <Html position={[0, 0.52, isStorage || isRound ? 0.86 : 0.44]} center distanceFactor={16} style={{ pointerEvents: "none", opacity: dimmed && !active && !selected ? 0.4 : 1 }}>
          <span className="whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--text)] shadow-lg backdrop-blur-md">
            {actor.label}
          </span>
        </Html>
      </group>
      {(active || selected) && (
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.12, 1.24, 48]} />
          <meshBasicMaterial color={accent(theme)} transparent opacity={0.62} side={2} />
        </mesh>
      )}
      {(hovered || selected) && (
        <Html position={[0, 2.05, 0]} center style={{ pointerEvents: "none" }}>
          <TooltipCard title={actor.role} purpose={actor.label} description={actor.detail} />
        </Html>
      )}
    </group>
  );
}

function Link({ from, to, active, theme }: { from: Point; to: Point; active: boolean; theme: Theme }) {
  const a = useMemo(() => new Vector3(from[0], from[1] + 0.52, from[2]), [from]);
  const b = useMemo(() => new Vector3(to[0], to[1] + 0.52, to[2]), [to]);
  const direction = useMemo(() => b.clone().sub(a), [a, b]);
  const midpoint = useMemo(() => a.clone().add(b).multiplyScalar(0.5), [a, b]);
  const rotation = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize()), [direction]);
  return (
    <mesh position={midpoint} quaternion={rotation}>
      <cylinderGeometry args={[active ? 0.04 : 0.018, active ? 0.04 : 0.018, direction.length(), 8]} />
      <meshStandardMaterial color={active ? accent(theme) : theme === "dark" ? "#28415F" : "#B8C8DC"} emissive={active ? accent(theme) : "#000000"} emissiveIntensity={active ? 0.65 : 0} transparent opacity={active ? 0.9 : 0.52} />
    </mesh>
  );
}

function MovingToken({ from, to, playing, theme, label }: { from: Point; to: Point; playing: boolean; theme: Theme; label: string }) {
  const group = useRef<Group>(null);
  const elapsed = useRef(0);
  useFrame((_, delta) => {
    if (!group.current) return;
    if (playing) elapsed.current += delta;
    const progress = MathUtils.clamp(elapsed.current / 2.8, 0, 1);
    group.current.position.set(
      MathUtils.lerp(from[0], to[0], progress),
      MathUtils.lerp(from[1], to[1], progress) + 0.52 + Math.sin(progress * Math.PI) * 0.78,
      MathUtils.lerp(from[2], to[2], progress) + 0.75,
    );
    group.current.visible = progress < 0.97;
  });
  return (
    <group ref={group}>
      <mesh castShadow>
        <icosahedronGeometry args={[0.34, 1]} />
        <meshPhysicalMaterial color={accent(theme)} emissive={accent(theme)} emissiveIntensity={1.4} metalness={0.15} roughness={0.18} clearcoat={0.65} />
      </mesh>
      <Text position={[0, 0.52, 0]} fontSize={0.16} color={theme === "dark" ? "#F8FAFC" : "#172033"} anchorX="center" anchorY="middle" outlineWidth={0.015} outlineColor={theme === "dark" ? "#07111F" : "#FFFFFF"}>
        {label}
      </Text>
    </group>
  );
}

function SceneContent({ lesson, theme, playing, autoRotate, resetSignal, onStep }: {
  lesson: LearningLesson;
  theme: Theme;
  playing: boolean;
  autoRotate: boolean;
  resetSignal: number;
  onStep: (index: number) => void;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const elapsed = useRef(0);
  const previousStep = useRef(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const positions = useMemo(() => actorPositions(lesson), [lesson]);
  const step = lesson.steps[stepIndex];
  const comparisonSplit = Math.ceil(lesson.actors.length / 2);
  const fromIndex = lesson.visual === "tree" ? 0 : lesson.visual === "compare" ? stepIndex % comparisonSplit : stepIndex % lesson.actors.length;
  const toIndex = lesson.visual === "tree"
    ? 1 + stepIndex % (lesson.actors.length - 1)
    : lesson.visual === "compare"
      ? Math.min(fromIndex + comparisonSplit, lesson.actors.length - 1)
      : (fromIndex + 1) % lesson.actors.length;
  const links: { from: number; to: number }[] = [];
  if (lesson.visual === "tree") {
    for (let index = 1; index < lesson.actors.length; index += 1) links.push({ from: 0, to: index });
  } else if (lesson.visual === "compare") {
    for (let index = 0; index < lesson.actors.length; index += 1) {
      if (index + 1 < comparisonSplit) links.push({ from: index, to: index + 1 });
      else if (index >= comparisonSplit && index + 1 < lesson.actors.length) links.push({ from: index, to: index + 1 });
    }
  } else {
    for (let index = 0; index + 1 < lesson.actors.length; index += 1) links.push({ from: index, to: index + 1 });
    if (lesson.visual === "loop" || lesson.visual === "network") links.push({ from: lesson.actors.length - 1, to: 0 });
  }

  useFrame((_, delta) => {
    if (!playing) return;
    elapsed.current += delta;
    const next = Math.floor(elapsed.current / 3.3) % lesson.steps.length;
    if (next !== previousStep.current) {
      previousStep.current = next;
      setStepIndex(next);
      onStep(next);
    }
  });

  useEffect(() => {
    if (!controls.current) return;
    controls.current.reset();
    controls.current.target.set(0, 0.7, 0);
    controls.current.minDistance = 13;
    controls.current.maxDistance = 30;
    controls.current.minPolarAngle = Math.PI / 4;
    controls.current.maxPolarAngle = Math.PI / 2.1;
    controls.current.enableDamping = true;
    controls.current.update();
  }, [resetSignal, lesson]);

  useEffect(() => {
    if (controls.current) controls.current.autoRotate = autoRotate;
  }, [autoRotate]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
        <planeGeometry args={[20, 12]} />
        <meshStandardMaterial color={theme === "dark" ? "#0D1A2A" : "#E8EEF6"} roughness={0.65} metalness={0.08} />
      </mesh>
      {links.map((link, index) => (
        <Link key={`link-${index}`} from={positions[link.from]} to={positions[link.to]} active={link.from === fromIndex && link.to === toIndex} theme={theme} />
      ))}
      {lesson.visual === "compare" && <Html position={[0, 4.4, 0]} center style={{ pointerEvents: "none" }}>
        <span className="rounded-full border border-[var(--border)] bg-[var(--panel)] px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--text-soft)]">Compare · trace what changes</span>
      </Html>}
      {lesson.actors.map((actor, index) => (
        <Actor
          key={`${lesson.id}-${index}`}
          lesson={lesson}
          index={index}
          position={positions[index]}
          active={index === fromIndex || index === toIndex}
          selected={selected === index}
          hovered={hovered === index}
          dimmed={hovered !== null || selected !== null}
          theme={theme}
          onHover={() => setHovered(index)}
          onLeave={() => setHovered(null)}
          onSelect={() => setSelected((current) => current === index ? null : index)}
        />
      ))}
      {lesson.actors.length > 1 && <MovingToken from={positions[fromIndex]} to={positions[toIndex]} playing={playing} theme={theme} label={step.title.split(" ").slice(0, 2).join(" ")} />}
      <hemisphereLight args={[theme === "dark" ? "#7D9CC2" : "#FFFFFF", theme === "dark" ? "#07111F" : "#CCD8E7", theme === "dark" ? 0.8 : 1.1]} />
      <ambientLight intensity={theme === "dark" ? 0.42 : 0.72} />
      <pointLight position={[-6, 7, 5]} color={accent(theme)} intensity={theme === "dark" ? 8 : 5} />
      <pointLight position={[6, 5, 4]} color="#60A5FA" intensity={theme === "dark" ? 7 : 4} />
      <OrbitControls ref={controls} enablePan enableZoom enableRotate minDistance={13} maxDistance={30} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2.1} />
    </group>
  );
}

export function LearningScene({ lesson, playing, autoRotate, resetSignal, theme }: {
  lesson: LearningLesson;
  playing: boolean;
  autoRotate: boolean;
  resetSignal: number;
  theme: Theme;
}) {
  const [activeStep, setActiveStep] = useState(0);
  return (
    <div className="overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--panel-strong)] shadow-[0_20px_70px_rgba(15,23,42,0.18)]">
      <div className="relative h-[420px] w-full sm:h-[500px]" style={{ backgroundColor: sceneColor(theme) }}>
        <Canvas
          key={`${lesson.id}-${theme}`}
          gl={{ antialias: true, alpha: false }}
          camera={{ position: [0, 5.2, 21], fov: 39 }}
          onCreated={({ gl }) => gl.setClearColor(sceneColor(theme), 1)}
        >
          <SceneContent lesson={lesson} theme={theme} playing={playing} autoRotate={autoRotate} resetSignal={resetSignal} onStep={setActiveStep} />
        </Canvas>
        <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
          <div className="max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--panel)]/90 px-4 py-3 text-center shadow-lg backdrop-blur-md">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--brand)]">Step {activeStep + 1} · {lesson.steps.length}</p>
            <p className="mt-1 text-sm font-semibold text-[var(--text)]">{lesson.steps[activeStep].title}</p>
            <p className="mt-1 text-xs leading-5 text-[var(--text-soft)]">{lesson.steps[activeStep].body}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--text-soft)]">{lesson.visual} view · drag to orbit · scroll to zoom</span>
        <div className="flex gap-1.5" aria-label="Animation progress">
          {lesson.steps.map((item, index) => (
            <span key={item.title} className={`h-1.5 w-5 rounded-full transition-colors ${index === activeStep ? "bg-[var(--brand)]" : "bg-[var(--border)]"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
