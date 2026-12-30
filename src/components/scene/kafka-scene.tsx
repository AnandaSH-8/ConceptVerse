"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { type RefObject, useMemo, useRef, useState } from "react";
import { MathUtils, type Group } from "three";
import { labs, advance, initial, walkthrough, type Station, type Frame } from "@/data/kafka-simulation";
import type { ThemeMode } from "@/hooks/use-theme";
import { Camera, Inspectable, Label, LabelPositions, type Inspection } from "./scene-interaction";
import { Block, Computer, ServerRack } from "./http-models";
import { SceneControls } from "./scene-controls";
import { architectureLabs } from "@/data/architecture-lessons";

type Point = [number, number];
const layouts: Record<number, Point[]> = {
  2: [
    [-3.4, 0],
    [3.4, 0],
  ],
  3: [
    [-3.65, 1.95],
    [0, -1.95],
    [3.65, 1.95],
  ],
  4: [
    [-3.5, 1.95],
    [3.5, 1.95],
    [-3.5, -1.95],
    [3.5, -1.95],
  ],
};
const amber = "#ff9a35",
  blue = "#64afff",
  mint = "#43daba",
  rose = "#ef6977";
const colors = [amber, blue, mint, "#b098ff"];
// Keep the fan-out targets on one row and the source below them at narrow widths.
const fanOut = new Set(["design-sharding", "design-lb", "design-quorum", "design-pubsub"]);
function Cursor({ position, level }: { position: number; level: number }) {
  const cursor = useRef<Group>(null);
  useFrame((_, dt) => {
    if (cursor.current)
      cursor.current.position.x = MathUtils.damp(cursor.current.position.x, (position - 3) * 0.48, 6, dt);
  });
  return (
    <group ref={cursor} position={[0, 0.65 + level * 0.38, 0.56]}>
      <mesh rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.22, 0.36, 4]} />
        <meshBasicMaterial color={level ? mint : amber} />
      </mesh>
    </group>
  );
}
function Model({
  item,
  active,
  dim,
  groupSize,
  replaced,
  markers,
}: {
  item: Station;
  active: boolean;
  dim: boolean;
  groupSize?: number;
  replaced?: boolean;
  markers?: number[];
}) {
  const { kind, count, tone, slots } = item;
  const color = tone === "down" ? rose : tone === "paused" ? amber : tone === "leader" ? amber : mint;
  const body = useRef<Group>(null);
  useFrame((_, delta) => {
    if (body.current)
      body.current.scale.setScalar(
        MathUtils.damp(body.current.scale.x, dim ? 0.76 : active ? 1.04 : 0.94, 9, delta),
      );
  });
  const size =
    ["seat", "clock", "fleet"].includes(kind) || groupSize ? 0 : Math.min(7, slots?.length ?? count);
  const fleetSize = Math.min(5, count);
  return (
    <group ref={body}>
      <Block
        at={[0, -1.12, 0]}
        size={[3.58, 0.24, 1.96]}
        color={dim ? "#33435a" : "#456180"}
        radius={0.1}
      />
      <Block
        at={[0, -1.1, 1]}
        size={[3.32, 0.08, 0.05]}
        color={dim ? "#46516b" : active ? amber : color}
        lit
      />
      <group scale={tone === "down" ? 0.62 : 1}>
        {markers?.map((p, i) => (
          <Cursor key={i} level={i} position={p} />
        ))}
        {groupSize ? (
          Array.from({ length: groupSize }, (_, i) => (
            <group key={i} position={[(i - (groupSize - 1) / 2) * 1.15, -0.16, 0]} scale={0.31}>
              <Computer secure={i < 3} loaded={i < 3} />
              <Block
                at={[0, -1.6, 0]}
                size={[3.3, 0.4, 1.9]}
                color={i === 3 ? "#7a8798" : replaced && i === 1 ? colors[3] : colors[i]}
                lit
              />
            </group>
          ))
        ) : kind === "car" ? (
          <group rotation={[0, -0.32, 0]}>
            <Block
              at={[0, -0.24, 0]}
              size={[3, 0.72, 1.4]}
              color={item.name === "Driver 1" ? amber : blue}
              radius={0.22}
            />
            <Block at={[-0.13, 0.24, 0]} size={[1.65, 0.72, 1.23]} color="#294966" radius={0.18} />
            <Block at={[-0.13, 0.63, 0]} size={[1.6, 0.13, 1.2]} color="#dbeaff" />
            {[-1, 1].map((x) =>
              [-0.68, 0.68].map((z) => (
                <mesh key={x + "-" + z} position={[x, -0.65, z]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.36, 0.36, 0.22, 24]} />
                  <meshStandardMaterial color="#142437" />
                </mesh>
              )),
            )}
          </group>
        ) : kind === "seat" ? (
          <group rotation={[0, 0.42, 0]}>
            <Block
              at={[0, 0.18, -0.53]}
              size={[1.96, 1.98, 0.52]}
              radius={0.22}
              color={count ? amber : mint}
            />
            <Block
              at={[0, -0.45, 0.12]}
              size={[1.96, 0.54, 1.5]}
              radius={0.18}
              color={count ? amber : mint}
            />
            {[-1, 1].map((x) => (
              <Block key={x} at={[x, -0.51, 0]} size={[0.23, 1.15, 1.37]} color="#506788" />
            ))}
          </group>
        ) : kind === "document" ? (
          <group rotation={[0, -0.25, 0]}>
            <Block at={[0, 0, 0]} size={[1.66, 2, 0.26]} color="#cee7ff" radius={0.1} />
            <Block at={[-0.3, 0.64, 0.15]} size={[0.64, 0.2, 0.06]} color="#138cab" />
            {[0.22, -0.13, -0.48].map((y) => (
              <Block key={y} at={[0, y, 0.15]} size={[1.24, 0.1, 0.05]} color="#395783" />
            ))}
          </group>
        ) : kind === "fleet" ? (
          Array.from({ length: fleetSize }, (_, i) => (
            <group
              key={i}
              scale={count === 1 ? 0.8 : fleetSize > 3 ? 1.45 / fleetSize : 0.46}
              position={[
                (i - (fleetSize - 1) / 2) * Math.min(1.12, 3.58 / fleetSize),
                count === 1 ? 0 : -0.4,
                0,
              ]}
            >
              <ServerRack busy={tone !== "down"} accent={color} />
            </group>
          ))
        ) : kind === "bucket" ? (
          <>
            <mesh>
              <cylinderGeometry args={[1.15, 0.84, 1.8, 32]} />
              <meshStandardMaterial color="#25779e" />
            </mesh>
            <mesh position={[0, 0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.14, 0.09, 8, 32]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </>
        ) : kind === "gate" ? (
          <>
            {[-1, 1].map((x) => (
              <Block key={x} at={[x, 0, 0]} size={[0.4, 2, 0.74]} color="#91aed2" />
            ))}
            <Block at={[0, 1, 0]} size={[2.5, 0.3, 0.78]} color={color} />
            <group position={[-0.86, -0.15, 0.42]} rotation={[0, 0, tone === "down" ? 0 : 1.12]}>
              <Block at={[0.9, 0, 0]} size={[1.8, 0.16, 0.1]} color={color} lit />
            </group>
          </>
        ) : kind === "client" ? (
          <Computer loaded={tone !== "paused"} secure />
        ) : kind === "broker" || kind === "controller" ? (
          <>
            <group scale={0.88}>
              <ServerRack busy={tone !== "down" && tone !== "paused"} accent={color} />
            </group>
            {tone === "leader" && (
              <mesh position={[0, 1.52, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.34, 0.45, 4]} />
                <meshBasicMaterial color={amber} />
              </mesh>
            )}
          </>
        ) : kind === "store" ? (
          [-0.65, 0, 0.65].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <cylinderGeometry args={[1.12, 1.12, 0.59, 32]} />
              <meshStandardMaterial color={y === 0 ? "#266595" : color} />
            </mesh>
          ))
        ) : kind === "clock" ? (
          <>
            <mesh>
              <torusGeometry args={[1, 0.14, 12, 36]} />
              <meshStandardMaterial color={blue} />
            </mesh>
            <group rotation={[0, 0, (-count * Math.PI) / 6]}>
              <Block at={[0, 0.41, 0]} size={[0.15, 0.86, 0.14]} color={amber} />
            </group>
          </>
        ) : (
          <>
            {[-0.57, 0.57].map((z) => (
              <Block key={z} at={[0, -0.68, z]} size={[3.6, 0.22, 0.17]} color="#7796b9" />
            ))}
            {Array.from({ length: 7 }, (_, i) => (
              <Block key={i} at={[(i - 3) * 0.48, -0.86, 0]} size={[0.36, 0.12, 1.24]} color="#293f5a" />
            ))}
          </>
        )}
        {Array.from({ length: size }, (_, i) => {
          const token = slots?.[i] ?? String(count - size + i);
          const track = kind === "log" || kind === "card";
          return token === "-" ? null : (
            <group
              key={token + "-" + i}
              position={[(i - 3) * 0.48, track ? 0.05 : -0.71, track ? 0 : 1.05]}
            >
              <Block
                at={[0, 0, 0]}
                size={track ? [0.4, 1.46, 0.85] : [0.36, 0.29, 0.22]}
                color={token === "×" ? rose : colors[token.charCodeAt(0) % 4]}
              />
              {track && <Block at={[0, 0.36, 0.45]} size={[0.26, 0.1, 0.04]} color="white" lit />}
            </group>
          );
        })}
      </group>
      {dim && (
        <mesh position={[0, 0.1, 1.36]}>
          <boxGeometry args={[3.85, 3.42, 0.02]} />
          <meshBasicMaterial transparent opacity={0.46} color="#101b2e" />
        </mesh>
      )}
    </group>
  );
}
const duration = 5;
function Travel({
  points,
  frame,
  running,
  clockRef,
  finish,
}: {
  points: Point[];
  frame: Frame;
  running: boolean;
  clockRef: RefObject<number>;
  finish?: () => void;
}) {
  const packet = useRef<Group>(null);
  useFrame((_, dt) => {
    const group = packet.current;
    if (!group) return;
    if (running && clockRef.current < duration) {
      clockRef.current = Math.min(duration, clockRef.current + Math.min(0.12, dt));
      if (clockRef.current === duration) finish?.();
    }
    const route = frame.route;
    const t = Math.min(1, clockRef.current / (finish ? 3.3 : 1.15));
    group.visible = route.length > 0 && t < 1;
    if (!group.visible) return;
    const p = t * Math.max(1, route.length - 1);
    const i = Math.floor(p);
    const [x, y] = points[route[i]],
      [u, v] = points[route[i + 1] ?? route[i]];
    const f = MathUtils.smoothstep(p - i, 0, 1);
    group.position.set(
      MathUtils.lerp(x, u, f),
      MathUtils.lerp(y, v, f) + 0.45 * Math.sin(f * Math.PI),
      1.55,
    );
    group.scale.setScalar(0.65 * Math.sin(Math.PI * t) ** 0.32);
  });
  return (
    <group ref={packet}>
      <Block at={[0, 0, 0]} size={[0.98, 0.87, 0.45]} color={amber} />
      <Block at={[0, 0.12, 0.25]} size={[0.63, 0.12, 0.04]} color="#ffebc0" lit />
    </group>
  );
}
const button =
  "rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-semibold hover:border-[var(--brand)] disabled:opacity-40 aria-pressed:border-[var(--brand)] aria-pressed:bg-[var(--brand-soft)] aria-pressed:text-[var(--brand)]";
export default function LabScene({ id, theme }: { id: string; theme: ThemeMode }) {
  const lab = labs.find((l) => l.id === id) ?? architectureLabs.find((l) => l.id === id)!;
  const frames = useMemo(() => walkthrough(lab), [lab]);
  const [index, setIndex] = useState(1);
  const [trial, setTrial] = useState(() => initial(lab));
  const [experiment, setExperiment] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [done, setDone] = useState(false);
  const [rotate, setRotate] = useState(false);
  const [reset, setReset] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const guideClock = useRef(0),
    trialClock = useRef(0);
  const frame = experiment ? trial : frames[index];
  const items = lab.view(frame.state);
  const parallel = id === "kafka-partitions" || id === "kafka-keys";
  const assignment = id === "kafka-assignment";
  const positions =
    id === "kafka-offsets"
      ? [frame.state.next, frame.state.saved]
      : id === "kafka-replay"
        ? [frame.state.next, frame.state.stock]
        : null;
  const pipeline =
    id === "kafka-connect" || id === "kafka-producers" || (!!lab.controls && items.length === 4);
  const points: Point[] = fanOut.has(id)
    ? [
        [0, -1.95],
        [-4.3, 1.95],
        [0, 1.95],
        [4.3, 1.95],
      ]
    : id === "design-hashing"
      ? [
          [-4.2, 1.95],
          [4.2, 1.95],
          [4.2, -1.95],
          [-4.2, -1.95],
        ]
      : id === "aws-sns"
        ? [
            [0, 1.95],
            [-3.5, -1.95],
            [3.5, -1.95],
          ]
        : id === "aws-regions"
          ? [
              [0, 1.95],
              [-3.5, -1.95],
              [3.5, -1.95],
            ]
          : pipeline
            ? [
                [-3.5, 1.95],
                [3.5, 1.95],
                [3.5, -1.95],
                [-3.5, -1.95],
              ]
            : assignment
              ? [
                  [-3.9, 1.95],
                  [0, 1.95],
                  [3.9, 1.95],
                  [0, -1.95],
                ]
              : parallel
                ? [
                    [0, 2.75],
                    [0, 0],
                    [0, -2.75],
                  ]
                : layouts[items.length];
  const links = lab.links?.(frame.state) ?? items.slice(1).map((_, i) => [i, i + 1]);
  const focus = pin ?? hover;
  const inspection: Inspection<number> = {
    focus,
    describe: (i) => ({ label: items[i].name, description: items[i].info }),
    hover: setHover,
    select: (i) => {
      setPin(pin === i ? null : i);
      if (!experiment) setPlaying(false);
    },
  };
  function clear() {
    setPin(null);
    setHover(null);
  }
  function jump(next: number) {
    clear();
    guideClock.current = 0;
    setDone(false);
    setIndex(next);
  }
  function replay() {
    jump(1);
    setPlaying(true);
  }
  function finish() {
    if (index === frames.length - 1) {
      setPlaying(false);
      setDone(true);
    } else jump(index + 1);
  }
  return (
    <div className="p-1 sm:p-2">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex gap-1">
          {["Learn", "Experiment"].map((label, i) => (
            <button
              key={label}
              className={button}
              aria-pressed={experiment === !!i}
              onClick={() => {
                clear();
                setExperiment(!!i);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-sm text-[var(--text-soft)]">
          {experiment
            ? "Local simulation"
            : done
              ? "Guide complete"
              : "Step " + index + " of " + (frames.length - 1)}
        </span>
      </div>
      <div className="relative isolate h-[354px] overflow-hidden rounded-2xl sm:h-[410px]">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 3, 16], fov: 32 }} onPointerMissed={clear}>
          <color attach="background" args={[theme === "dark" ? "#07111f" : "#e5eef9"]} />
          <hemisphereLight args={["#ffffff", "#9dbbe5", 1.4]} />
          <directionalLight position={[4, 7, 5]} intensity={2.3} />
          <directionalLight position={[-5, 3, -4]} intensity={1.7} color="#aecaff" />
          <Camera rotate={rotate} reset={reset} aspect={1.49} maxZoom={items.length === 2 ? 1.14 : 0.8} />
          {id === "design-hashing" && frame.state.mode !== 2 && (
            <group position={[0, 0, -0.52]}>
              <mesh>
                <torusGeometry args={[2.4, 0.05, 8, 80]} />
                <meshBasicMaterial color="#52759d" />
              </mesh>
              {Array.from({ length: 12 }, (_, i) => {
                const angle = (i * Math.PI) / 6;
                const virtual = frame.state.mode === 1;
                const c = frame.state.add && (virtual ? i === 0 || i === 6 : i >= 6 && i <= 8);
                const a = virtual ? i % 6 < 3 : i < 6;
                return (
                  <mesh key={i} position={[2.4 * Math.sin(angle), 2.4 * Math.cos(angle), 0.1]}>
                    <sphereGeometry args={[0.2, 12, 8]} />
                    <meshBasicMaterial color={c ? amber : a ? mint : blue} />
                  </mesh>
                );
              })}
            </group>
          )}
          {links.map(([a, b]) => {
            const [x, y] = points[a],
              [base, v] = points[b];
            const owner = assignment ? a % frame.state.members : 0;
            const u = assignment ? base + (owner - (frame.state.members - 1) / 2) * 0.95 : base;
            const active = frame.route.some(
              (n, i) => (n === a && frame.route[i + 1] === b) || (n === b && frame.route[i + 1] === a),
            );
            return (
              <group
                key={a + "-" + b}
                position={[(x + u) / 2, (y + v) / 2, -0.42]}
                rotation={[0, 0, Math.atan2(v - y, u - x)]}
              >
                <Block
                  at={[0, 0, 0]}
                  size={[Math.hypot(x - u, y - v), 0.09, 0.09]}
                  color={
                    assignment
                      ? colors[frame.state.replaced && owner === 1 ? 3 : owner]
                      : active
                        ? amber
                        : "#52759d"
                  }
                  lit
                  radius={0}
                />
              </group>
            );
          })}
          {items.map((item, i) => (
            <group key={i} position={[...points[i], 0]} scale={parallel || fanOut.has(id) ? 0.76 : 0.83}>
              <Inspectable id={i} inspection={inspection}>
                <Model
                  replaced={!!frame.state.replaced}
                  groupSize={assignment && i === 3 ? frame.state.members : undefined}
                  markers={positions && item.kind === "log" ? positions : undefined}
                  item={item}
                  active={focus === null ? frame.route.includes(i) : focus === i}
                  dim={focus !== null && focus !== i}
                />
              </Inspectable>
            </group>
          ))}
          <Travel
            points={points}
            frame={frame}
            running={experiment || playing}
            clockRef={experiment ? trialClock : guideClock}
            finish={experiment ? undefined : finish}
          />
          <LabelPositions layer={layer} />
        </Canvas>
        <div ref={layer} className="pointer-events-none absolute inset-0">
          {items.map((item, i) => {
            const [x, y] = points[i],
              above = y > 0;
            return (
              <Label
                key={i}
                id={i}
                x={parallel ? -3.9 : x}
                y={parallel ? y + 0.97 : y + (above ? 1.45 : -1.48)}
                above={!parallel && above}
                compact
                inspection={inspection}
                active={frame.route.includes(i)}
                text={
                  <>
                    <span className="block">{item.name}</span>
                    <span className="block text-[var(--text-soft)]">{item.value}</span>
                  </>
                }
              />
            );
          })}
        </div>
      </div>
      <div className="py-3 text-center min-h-24" aria-live="polite">
        {focus !== null ? (
          <div role="tooltip">
            <strong className="text-[var(--brand)]">
              {items[focus].name} · {items[focus].value}
            </strong>
            <p>{items[focus].info}</p>
            {pin !== null && (
              <button onClick={clear} className="underline">
                Close details
              </button>
            )}
          </div>
        ) : (
          <>
            <strong className="text-[var(--brand)]">{frame.action}</strong>
            <p className="mx-auto max-w-2xl text-[var(--text-soft)]">{frame.caption}</p>
          </>
        )}
      </div>
      {experiment ? (
        <div className="mb-4 flex flex-wrap justify-center gap-2" aria-label="Experiment actions">
          {lab.controls ? (
            <div className="w-full space-y-3 rounded-2xl bg-[var(--panel-soft)] p-3 sm:p-4">
              <p className="text-sm leading-6 text-[var(--text-soft)]">{lab.challenge}</p>
              {lab.controls.map(({ key, label, choices }) => (
                <div
                  role="group"
                  aria-label={label}
                  key={key}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span className="w-full text-sm font-semibold sm:w-36">{label}</span>
                  {choices.map((choice, i) => (
                    <button
                      key={choice}
                      className={button}
                      aria-pressed={frame.state[key] === i}
                      onClick={() => {
                        clear();
                        trialClock.current = 0;
                        setTrial(advance(lab, trial, label + " · " + choice));
                      }}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            Object.entries(lab.actions(frame.state)).map(([name, update]) => (
              <button
                key={name}
                disabled={!update}
                className={button}
                onClick={() => {
                  clear();
                  trialClock.current = 0;
                  setTrial(advance(lab, trial, name));
                }}
              >
                {name}
              </button>
            ))
          )}
          <button
            className={button + " text-[var(--brand)]"}
            onClick={() => {
              clear();
              trialClock.current = 0;
              setTrial(initial(lab));
            }}
          >
            Reset experiment
          </button>
        </div>
      ) : (
        <div className="mb-3 flex justify-center gap-1">
          {frames.slice(1).map((step, i) => (
            <button
              key={i}
              className="h-7 flex-1 max-w-20"
              title={step.action}
              aria-label={"Step " + (i + 1) + " · " + step.action}
              aria-current={i + 1 === index ? "step" : undefined}
              onClick={() => jump(i + 1)}
            >
              <span
                className={
                  "block h-1.5 rounded-full " + (i < index ? "bg-[var(--brand)]" : "bg-[var(--border)]")
                }
              />
            </button>
          ))}
        </div>
      )}
      <SceneControls
        cameraOnly={experiment}
        isPlaying={playing}
        autoRotate={rotate}
        onTogglePlay={() => {
          clear();
          if (done) replay();
          else setPlaying(!playing);
        }}
        onReplay={replay}
        onResetCamera={() => setReset((v) => v + 1)}
        onToggleAutoRotate={() => setRotate(!rotate)}
      />
      <p className="mt-2 text-center text-sm text-[var(--text-soft)]">
        Select a model to inspect it. Drag to orbit.{" "}
        {lab.controls
          ? id === "design-hashing" && frame.state.mode !== 2
            ? "Ring keys belong to A (mint), B (blue) or C (orange)."
            : "The moving marker follows the steps. Counts and timing are illustrative."
          : positions
            ? "Orange marks the next read. Mint marks " +
              (id === "kafka-offsets" ? "the commit." : "inventory.")
            : "Tracks show up to seven records."}
      </p>
    </div>
  );
}
