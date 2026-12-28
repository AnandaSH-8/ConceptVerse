"use client";

import { Html, OrbitControls, RoundedBox } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { MathUtils, Quaternion, Vector3, type Group } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import { FitView } from "./fit-view";
import type { LearningLesson } from "@/data/learning-lessons";

type Theme = "dark" | "light";
type Point = [number, number, number];

const sceneColor = (theme: Theme) => theme === "dark" ? "#07111F" : "#F3F6FA";
const accent = (theme: Theme) => theme === "dark" ? "#FF982F" : "#E87918";

function actorPositions(lesson: LearningLesson, compact: boolean): Point[] {
  const count = lesson.actors.length;
  const layout = lesson.visual;
  const spread = (i: number, n: number) => (i - (n - 1) / 2) * Math.min(4.8, 12 / (n - 1));
  if (layout === "loop") return lesson.actors.map((_,i) => {
    const angle = i * 2 * Math.PI / count;
    return [Math.sin(angle) * (compact ? 3 : 4.9), Math.cos(angle) * 2.12, -Math.cos(angle) * 0.6];
  });
  if (lesson.id === "browser-dom") return [[0,2.65,0],[0,0.85,0],[2.6,-1,0],[2.6,-2.8,0],[-2.6,-1,0]];
  if (layout === "layers") return lesson.actors.map((_, i) => [0, (count - 1) * 1.05 - i * 2.1, 0]);
  if (layout === "tree" || layout === "fork" || layout === "merge") {
    const sign = layout === "merge" ? -1 : 1;
    return lesson.actors.map((_, i) => {
      const row = sign === 1 ? i : count - 1 - i;
      if (row < 2 && layout === "tree") return [0, (2.5 - row * 2.4), 0];
      if (row === 0) return [0, 2 * sign, 0];
      const start = layout === "tree" ? 2 : 1;
      return [spread(row - start, count - start), (start === 2 ? -2.3 : -1.6) * sign, 0];
    });
  }
  if (layout === "network" || layout === "compare" || compact) {
    const split = Math.ceil(count / 2);
    return lesson.actors.map((_, i) => {
      const top = i < split;
      const slot = top ? i : layout === "compare" ? i - split : count - 1 - i;
      const n = top ? split : count - split;
      return [n === 1 ? 0 : spread(slot, n), top ? 1.65 : -1.65, top ? -0.65 : 0.65];
    });
  }
  return lesson.actors.map((_, i) => [spread(i, count), 0, 0]);
}

function Actor({ lesson, step, index, position, active, selected, hovered, dimmed, theme, onHover, onLeave, onSelect }: {
  lesson: LearningLesson;
  index: number;
  step: number;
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
  const storage = lesson.visual !== "layers" && /database|store|cache|storage|heap|redis|ledger|memory|volume|disk|bucket|\brows\b|table/i.test(actor.label);
  const screen = /browser|client|screen|^page$|interface|web app|viewport|display|ui$|address bar/i.test(actor.label);
  const stack = /queue|broker|server|service|worker|instance|gateway|node [ab]|replica|pool/i.test(actor.label);
  const firstRow = useRef<Group>(null);
  const secondRow = useRef<Group>(null);
  const keyedList = lesson.id === "react-reconciliation" && index !== 2;
  const container = /container|pod [ab]|old [ab]|new [ab]/i.test(actor.label);
  const queue = /queue|buffer|broker/.test(actor.label.toLowerCase());
  const hot = selected || hovered || active;
  const color = dimmed ? (theme === "dark" ? "#18253b" : "#cdd6e1") : hot ? (theme === "dark" ? "#ba5518" : "#f59848") : theme === "dark" ? "#36577e" : "#80a9d0";
  const glow = hot ? accent(theme) : "#4592f7";
  const surface = <meshStandardMaterial color={color} emissive={glow} emissiveIntensity={dimmed ? 0 : hot ? 0.36 : 0.1} roughness={0.45} />;
  useFrame((_, delta) => {
    if (!group.current) return;
    const swapped = (index === 1 && step >= 1) || (index === 3 && step === 3);
    if (firstRow.current && secondRow.current) {
      firstRow.current.position.y = MathUtils.damp(firstRow.current.position.y, swapped ? 0.18 : 0.88, 5, delta);
      secondRow.current.position.y = 1.06 - firstRow.current.position.y;
      firstRow.current.position.z = 0.65 * Math.sin(Math.PI * (firstRow.current.position.y - 0.18) / 0.7);
    }
    const removed = (lesson.id === "k8s-rollouts" && ((index === 0 && step >= 1) || (index === 1 && step >= 3) || (index === 3 && step < 2))) ||
      (lesson.id === "docker-volumes" && ((index === 0 && step > 0) || (index === 1 && step < 2))) ||
      (lesson.id === "design-lb" && index === 2 && step >= 3) ||
      (lesson.id === "k8s-deployments" && index === 3 && step === 3);
    const target = removed ? 0.45 : dimmed ? 0.88 : hot ? 1.08 : 1;
    const reflow = lesson.id === "browser-layout-reflow" && index === 3 && step >= 2;
    group.current.scale.x = MathUtils.damp(group.current.scale.x, target * (reflow ? 0.65 : 1), 5, delta);
    group.current.scale.y = MathUtils.damp(group.current.scale.y, target * (reflow ? 1.45 : 1), 5, delta);
    group.current.scale.z = MathUtils.damp(group.current.scale.z, target, 5, delta);

  });

  return (
    <group ref={group} position={position}>
      <group onPointerOver={(event) => { event.stopPropagation(); onHover(); }} onPointerOut={onLeave} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
        {keyedList ? [0,1].map(i => (
          <group key={i} ref={i ? secondRow : firstRow} position={[0,i ? 0.18 : 0.88,0]}>
            <RoundedBox args={[2.15,0.58,0.54]} radius={0.1}>
              <meshStandardMaterial color={dimmed ? color : i ? "#199588" : "#535ecc"} />
            </RoundedBox>
            <Html center position={[0,0,0.28]} zIndexRange={[5,1]} style={{pointerEvents:"none"}}>
              <span className="text-xs font-bold text-white">{i ? "B" : "A"}</span>
            </Html>
          </group>
        )) : queue ? [0,1,2].map(i => (
          <RoundedBox key={i} args={[0.55,0.9,0.8]} radius={0.08} position={[(i-1)*0.73,0.5,0]}>{surface}</RoundedBox>
        )) : container ? (
          <group position={[0,0.52,0]}>
            <RoundedBox args={[2,1.16,1.12]} radius={0.08}>{surface}</RoundedBox>
            {[-2,-1,0,1,2].map(i => <mesh key={i} position={[i*0.35,0,0.58]}>
              <boxGeometry args={[0.09,0.98,0.06]} />{surface}
            </mesh>)}
          </group>
        ) : storage ? [0,1,2].map(i => (
          <mesh key={i} position={[0, 0.12 + i * 0.42, 0]}>
            <cylinderGeometry args={[0.91, 0.91, 0.37, 32]} />{surface}
          </mesh>
        )) : screen ? (
          <>
            <RoundedBox args={[2.2, 1.38, 0.24]} radius={0.1} position={[0,0.56,0]}>{surface}</RoundedBox>
            <mesh position={[0,0.56,0.13]}><planeGeometry args={[1.94,1.1]} /><meshBasicMaterial color={dimmed ? color : "#172e49"} /></mesh>
            <mesh position={[0,1,0.15]}><planeGeometry args={[1.93,0.15]} /><meshBasicMaterial color={dimmed ? color : glow} /></mesh>
          </>
        ) : stack ? [0,1,2].map(i => (
          <group key={i} position={[0,0.12 + i * 0.44,0]}>
            <RoundedBox args={[2,0.39,1.14]} radius={0.06}>{surface}</RoundedBox>
            <mesh position={[0.81,0,0.58]}><sphereGeometry args={[0.055]} /><meshBasicMaterial color={dimmed ? color : "#50eac3"}/></mesh>
          </group>
        )) : (
          <RoundedBox args={lesson.visual === "layers" ? [4,0.85,1.8] : [2.2,1.24,0.94]} radius={0.14} position={[0,0.52,0]}>
            {surface}
          </RoundedBox>
        )}
        <Html center position={[0,lesson.visual === "layers" || lesson.id === "browser-dom" ? 0.52 : -0.47,0.96]} zIndexRange={[5,1]} style={{pointerEvents:"none", opacity:dimmed ? 0.52 : 1}}>
          <span data-actor={index} className="block w-max max-w-[26vw] rounded-lg border bg-[var(--panel-strong)] px-1 sm:px-2 py-1 text-center text-xs font-semibold leading-tight break-words text-[var(--text)] sm:text-sm" style={{borderColor: hot && !dimmed ? glow : "var(--border)"}}>
            {lesson.id === "k8s-deployments" && index === 3 && step === 4 ? "Pod C" : actor.label}
          </span>
        </Html>
      </group>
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

function MovingToken({ from, to, playing, theme }: { from: Point; to: Point; playing: boolean; theme: Theme }) {
  const group = useRef<Group>(null);
  const elapsed = useRef(0);
  useFrame((_, delta) => {
    if (!group.current) return;
    if (playing) elapsed.current += delta;
    const progress = MathUtils.clamp(elapsed.current / 3.5, 0, 1);
    group.current.position.set(
      MathUtils.lerp(from[0], to[0], progress),
      MathUtils.lerp(from[1], to[1], progress) + 0.52 + Math.sin(progress * Math.PI) * 0.78,
      MathUtils.lerp(from[2], to[2], progress) + 1.1,
    );
    group.current.visible = progress < 0.97;
  });
  return (
    <group ref={group}>
      <mesh castShadow>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshPhysicalMaterial color={accent(theme)} emissive={accent(theme)} emissiveIntensity={1.4} metalness={0.15} roughness={0.18} clearcoat={0.65} />
      </mesh>

    </group>
  );
}

function SceneContent({ lesson, theme, playing, autoRotate, resetSignal, onInspect, onStep }: {
  lesson: LearningLesson;
  theme: Theme;
  playing: boolean;
  autoRotate: boolean;
  resetSignal: number;
  onInspect: (index: number | null) => void;
  onStep: (index: number) => void;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const elapsed = useRef(0);
  const previousStep = useRef(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const aspect = useThree(state => state.size.width / state.size.height);
  const compact = aspect < 1.65;
  const maxZoom = lesson.visual === "layers" ? 1.05 : compact ? 1.15 : lesson.visual === "tree" || lesson.visual === "loop" ? 1.2 : 1.37;
  const fit = lesson.id === "browser-dom" ? 0.98 : compact ? lesson.actors.length > 4 ? 1.4 : 0.9 : 1.6;
  const positions = useMemo(() => actorPositions(lesson, compact), [lesson, compact]);
  const [fromIndex, toIndex] = lesson.cues[stepIndex];
  const focus = hovered ?? selected;
  useEffect(() => onInspect(focus), [focus, onInspect]);
  const links = useMemo(() => {
    const pairs = new Map<string, {from: number; to: number}>();
    for (const [from,to] of lesson.cues) {
      if (from !== to) pairs.set([from,to].sort().join("-"), {from,to});
    }
    if (lesson.id === "db-index") pairs.set("0-1", {from: 0, to: 1});
    if (lesson.id === "react-reconciliation") pairs.set("1-2", {from: 1, to: 2});
    if (lesson.id === "browser-dom") pairs.set("1-4", {from: 1, to: 4});
    return [...pairs.values()];
  }, [lesson]);

  useFrame((_, delta) => {
    if (!playing) return;
    elapsed.current += delta;
    const next = Math.floor(elapsed.current / 4.6) % lesson.steps.length;
    if (next !== previousStep.current) {
      previousStep.current = next;
      setStepIndex(next);
      onStep(next);
    }
  });

  useEffect(() => {
    if (!controls.current) return;
    controls.current.reset();
    controls.current.target.set(0, 0.55, 0);
    controls.current.minDistance = 7;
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
      <FitView aspect={fit} maxZoom={maxZoom} />
      {links.map((link, index) => (
        <Link key={`link-${index}`} from={positions[link.from]} to={positions[link.to]} active={(link.from === fromIndex && link.to === toIndex) || (link.to === fromIndex && link.from === toIndex)} theme={theme} />
      ))}

      {lesson.actors.map((actor, index) => (
        <Actor
          key={`${lesson.id}-${index}`}
          lesson={lesson}
          index={index}
          step={stepIndex}
          position={positions[index]}
          active={index === fromIndex || index === toIndex}
          selected={selected === index}
          hovered={hovered === index}
          dimmed={focus !== null && focus !== index}
          theme={theme}
          onHover={() => setHovered(index)}
          onLeave={() => setHovered(null)}
          onSelect={() => setSelected((current) => current === index ? null : index)}
        />
      ))}
      {lesson.id !== "react-reconciliation" && fromIndex !== toIndex && <MovingToken key={stepIndex} from={positions[fromIndex]} to={positions[toIndex]} playing={playing} theme={theme} />}
      <directionalLight position={[3,6,6]} intensity={2} />
      <hemisphereLight args={[theme === "dark" ? "#7D9CC2" : "#FFFFFF", theme === "dark" ? "#07111F" : "#CCD8E7", theme === "dark" ? 0.8 : 1.1]} />
      <ambientLight intensity={theme === "dark" ? 0.42 : 0.72} />
      <pointLight position={[-6, 7, 5]} color={accent(theme)} intensity={theme === "dark" ? 8 : 5} />
      <pointLight position={[6, 5, 4]} color="#60A5FA" intensity={theme === "dark" ? 7 : 4} />
      <OrbitControls ref={controls} enablePan enableZoom enableRotate minDistance={7} maxDistance={30} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2.1} />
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
  const [inspected, setInspected] = useState<number | null>(null);
  const actor = inspected === null ? null : lesson.actors[inspected];
  const cue = lesson.cues[activeStep];
  return (
    <div className="overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--panel-strong)] shadow-[0_20px_70px_rgba(15,23,42,0.18)]">
      <div className="grid min-h-32 place-items-center px-4 py-4 text-center">
        {actor && (
          <div className="col-start-1 row-start-1 max-w-2xl" role="tooltip">
            <p className="text-sm font-semibold text-[var(--brand)]">{actor.role}</p>
            <p className="mt-1 text-lg font-semibold">{actor.label}</p>
            <p className="mt-1 leading-6 text-[var(--text-soft)]">{actor.detail}</p>
          </div>
        )}
        <div className={`col-start-1 row-start-1 ${actor ? "invisible" : ""}`}>
          <p className="text-sm font-semibold text-[var(--brand)]">Step {activeStep + 1} / {lesson.steps.length} · {cue[2]}</p>
          <h2 className="mt-1 text-lg font-semibold">{lesson.steps[activeStep].title}</h2>
          <p className="mx-auto mt-1 max-w-2xl text-base leading-6 text-[var(--text-soft)]">{lesson.steps[activeStep].body}</p>
        </div>
      </div>
      <div className="relative isolate h-[310px] w-full sm:h-[370px]" style={{ backgroundColor: sceneColor(theme) }}>
        <Canvas dpr={[1,1.5]} camera={{ position: [0, 4, 17], fov: 36 }}>
          <color attach="background" args={[sceneColor(theme)]} />
          <SceneContent lesson={lesson} theme={theme} playing={playing} autoRotate={autoRotate} resetSignal={resetSignal} onStep={setActiveStep} onInspect={setInspected} />
        </Canvas>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--panel)] px-4 py-3">
        <span className="text-sm text-[var(--text-soft)]">Drag to orbit · Scroll to zoom · Select to inspect</span>
        <div className="flex gap-1.5" aria-label="Animation progress">
          {lesson.steps.map((item, index) => (
            <span key={item.title} className={`h-1.5 w-5 rounded-full transition-colors ${index === activeStep ? "bg-[var(--brand)]" : "bg-[var(--border)]"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
