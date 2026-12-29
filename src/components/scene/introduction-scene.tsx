"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import type { ThemeMode } from "@/hooks/use-theme";
import { Block, Computer, Envelope, Padlock, ServerRack, Stand } from "./http-models";
import { Camera, Inspectable, Label, LabelPositions, type Inspection } from "./scene-interaction";
import { SceneControls } from "./scene-controls";

import { components, phases, steps, type Id, type Step } from "@/data/application-flow";

type Position = [number, number];
const positions: Record<number, Position[]> = {
  2: [[-3.7, 0], [3.7, 0]],
  3: [[-4.45, 0], [0, 0], [4.45, 0]],
  4: [[-3.6, 2.15], [3.6, 2.15], [3.6, -2.15], [-3.6, -2.15]],
};

function Machine({ id, active, loaded }: { id: Id; active: boolean; loaded: boolean }) {
  if (id === "browser") return <Computer loaded={loaded} secure={loaded} />;
  if (id === "auth") return <group scale={1.7}><Padlock /></group>;
  if (id === "edge") {
    return (
      <group>
        {[0, 1, 2, 3].map(row => (
          <group key={row} position={[0, row * 0.57 - 0.78, 0]}>
            {(row % 2 ? [-0.95, 0, 0.95] : [-1.17, -0.48, 0.48, 1.17]).map(x => (
              <Block key={x} at={[x, 0, 0]} size={[Math.abs(x) > 1 ? 0.42 : 0.9, 0.52, 0.84]} color="#cf673e" />
            ))}
          </group>
        ))}
      </group>
    );
  }
  if (id === "queue" || id === "pool") {
    return (
      <group>
        <Block at={[0,-0.75,0]} size={[2.95,0.5,1.7]} color="#425e87" />
        {[-1,0,1].map(i => (
          <group key={i} position={[i * 0.88,0.24,0]}>
            {id === "queue" ? (
              <group scale={0.9} rotation={[0,Math.PI / 2.8,0]}><Envelope response={false} locked={false} /></group>
            ) : (
              <mesh>
                <cylinderGeometry args={[0.34,0.34,1.48,24]} />
                <meshStandardMaterial color={i === 0 && active ? "#ffa53f" : "#5cd6d2"} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    );
  }
  if (id === "search" || id === "dns") {
    return (
      <group>
        {[-1,0,1].map(i => (
          <Block key={i} at={[i*0.14,0.1+i*0.14,-i*0.32]} size={[1.7,2.1,0.2]} color={i === -1 ? "#d4e6ff" : "#5088ce"} />
        ))}
        {[0,1,2].map(i => <Block key={i} at={[-0.2,0.56-i*0.38,0.45]} size={[1.15,0.12,0.06]} color="#345380" />)}
        <mesh position={[0.55,-0.04,0.68]}>
          <torusGeometry args={[0.51,0.095,12,32]} />
          <meshBasicMaterial color="#ff972b" />
        </mesh>
        <group position={[1.12,-0.61,0.68]} rotation={[0,0,-Math.PI/4]}>
          <Block at={[0,0,0]} size={[0.8,0.18,0.17]} color="#ff972b" lit />
        </group>
      </group>
    );
  }
  if (id === "db" || id === "cache") {
    return (
      <group>
        {[-0.62, 0.19, 1].map(y => (
          <group key={y} position={[0, y, 0]}>
            <mesh>
              <cylinderGeometry args={[1.2, 1.2, 0.78, 48]} />
              <meshStandardMaterial color={id === "db" ? "#278fa5" : "#bb4559"} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[1.21, 1.21, 0.1, 48]} />
              <meshStandardMaterial color={id === "db" ? "#85e3df" : "#ffb8a3"} />
            </mesh>
            <Block at={[0, 0, 1.2]} size={[0.45, 0.09, 0.05]} color="#b2fff3" lit />
          </group>
        ))}
      </group>
    );
  }
  if (id === "gateway") {
    return (
      <group>
        {[-1, 1].map(side => (
          <Block key={side} at={[side * 1.05, 0, 0]} size={[0.52, 2.2, 1]} color="#86a5ce" />
        ))}
        <Block at={[0, 1.13, 0]} size={[2.64, 0.55, 1]} color="#415f88" />
        <Block at={[0, 1.13, 0.52]} size={[1.4, 0.11, 0.04]} color="#4ae6ba" lit />
        <Block at={[0, 0, 0]} size={[1.55, 2.15, 0.15]} color="#175487" />
      </group>
    );
  }
  if (id === "balancer") {
    return (
      <group>
        <Block at={[0, 0, 0]} size={[2.75, 2.15, 1.4]} color="#304c79" radius={0.22} />
        <Block at={[0, 0.42, 0.72]} size={[0.12, 0.64, 0.08]} color="white" lit />
        {[-1, 1].map(side => (
          <group key={side} position={[0.41 * side, -0.18, 0.72]} rotation={[0, 0, side * 0.95]}>
            <Block at={[0, 0, 0]} size={[0.12, 1.1, 0.08]} color="white" lit />
            <mesh position={[0,-0.52,0]}>
              <sphereGeometry args={[0.2,16,12]} />
              <meshBasicMaterial color={side < 0 ? "#ffa43b" : "#6dafff"} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  return <ServerRack busy={active} />;
}

function Motion({ playing, elapsedRef, step, onSaved, onFinish }: {
  playing: boolean;
  elapsedRef: RefObject<number>;
  step: Step;
  onSaved: () => void;
  onFinish: () => void;
}) {
  const packet = useRef<Group>(null);
  const points = positions[step.nodes.length];
  const route = step.path.map(id => points[step.nodes.indexOf(id)]);
  const duration = Math.max(5.5, 2 * route.length - 1);

  useFrame((_, delta) => {
    const group = packet.current;
    if (!group) return;
    const before = elapsedRef.current;
    if (playing && before < duration) {
      elapsedRef.current += Math.min(delta, 0.1);
      if (step.confirmsSave && before < duration - 1 && elapsedRef.current >= duration - 1) onSaved();
      if (elapsedRef.current >= duration) {
        onFinish();
        return;
      }
    }
    const time = elapsedRef.current;
    if (step.action) {
      const [x, y] = route[0];
      group.position.set(x, y, 0);
      group.rotation.y = 0.22;
      const t = MathUtils.smoothstep(time, 0.2, 3.4);
      group.scale.setScalar(0.89);
      if (step.action === "type") {
        group.children[0].scale.x = Math.max(0.01, t);
      } else if (step.action === "render") {
        // Reveal the editor one row at a time.
        group.children.forEach((row, i) => { row.visible = t < (i + 1) / 5; });
      } else {
        const press = Math.sin(MathUtils.smoothstep(time, 1, 2) * Math.PI);
        group.children[0].scale.setScalar(1 - 0.25 * press);
        group.children[1].visible = time >= 1.6;
      }
      return;
    }
    const parts = route.length - 1;
    const progress = MathUtils.clamp((time - 0.35) / (duration - 1.35), 0, 1) * parts;
    const segment = Math.max(0, Math.min(Math.floor(progress), parts - 1));
    const [x,y] = route[segment];
    const [u,v] = route[segment + 1] ?? route[segment];
    const t = MathUtils.smoothstep(progress - segment, 0, 1);
    group.position.set(MathUtils.lerp(x,u,t), MathUtils.lerp(y,v,t) + 0.62, 1.5);
    const scale = 0.74;
    group.scale.setScalar(scale * (1 - MathUtils.smoothstep(time, duration - 1, duration - 0.65)));
  });

  return (
    <group ref={packet} key={step.title}>
      {step.action === "type" ? (
        <group position={[-0.38,1.13,0.29]}>
          <Block at={[0.7,0,0]} size={[1.4,0.09,0.04]} color="#29486e" lit />
        </group>
      ) : step.action === "render" ? (
        [0,1,2,3,4].map(i => (
          <Block key={i} at={[0,0.77-i*0.25,0.32]} size={[2.8,0.26,0.02]} radius={0} color="#112543" lit />
        ))
      ) : step.action === "save" ? (
        <>
          <group position={[-0.76,0.3,0.35]}>
            <Block at={[0,0,0]} size={[1,0.75,0.1]} color="#ff952b" lit />
          </group>
          <Block at={[-0.76,0.3,0.44]} size={[0.95,0.7,0.08]} color="#ffc65a" lit />
        </>
      ) : step.phase === 2 ? (
        <Block at={[0,0,0]} size={[1.12,0.84,0.5]} color="#a48aff" />
      ) : (
        <Envelope response={!!step.reply} locked={step.nodes.includes("edge") || (step.phase === 1 && step.nodes.includes("browser"))} />
      )}
    </group>
  );
}

function Walkthrough({ theme }: { theme: ThemeMode }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [rotate, setRotate] = useState(false);
  const [reset, setReset] = useState(0);
  const [hover, setHover] = useState<Id | null>(null);
  const [pin, setPin] = useState<Id | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef(0);
  const viewer = useRef<HTMLDivElement>(null);
  const step = steps[index];
  const nodes = step.nodes;
  const points = positions[nodes.length];
  const large = nodes.length === 4;
  const focus = pin ?? hover;
  const last = index === steps.length - 1;
  const [saved, setSaved] = useState(false);
  const [done, setDone] = useState(false);

  function jump(next: number) {
    setSaved(false);
    setDone(false);
    elapsedRef.current = 0;
    setHover(null);
    setPin(null);
    setIndex(next);
  }

  function choose(next: number) {
    jump(next);
    viewer.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }

  const inspection: Inspection<Id> = {
    focus,
    describe: id => components[id],
    hover: setHover,
    select: id => {
      setPlaying(false);
      setHover(null);
      setPin(value => value === id ? null : id);
    },
  };

  return (
    <section aria-label="Application walkthrough">
      <div ref={viewer} className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--panel)]">
      <div className="grid min-h-36 place-items-center px-4 py-4 text-center">
        {steps.map((item, i) => (
          <div key={item.title} className="col-start-1 row-start-1 max-w-2xl" style={{ visibility: index === i && !focus ? "visible" : "hidden" }}>
            <p className="text-sm font-semibold text-[var(--brand)]">{phases[item.phase]} · Step {i+1} of {steps.length}</p>
            <h2 className="mt-1 text-xl font-semibold">{item.title}</h2>
            <p className="mt-1 leading-6 text-[var(--text-soft)]">{item.detail}</p>
          </div>
        ))}
        {focus && <div role="tooltip" className="col-start-1 row-start-1 max-w-2xl">
          <p className="font-semibold text-[var(--brand)]">{components[focus].label}</p>
          <p className="mt-1 leading-6">{components[focus].description}</p>
          {pin && <button className="mt-2 underline" onClick={() => setPin(null)}>Back to step {index+1}</button>}
        </div>}
      </div>
      <div className="relative isolate h-[330px] sm:h-[420px]">
        <Canvas dpr={[1,1.5]} camera={{ position: [0, 3, 16], fov: 32 }} onPointerMissed={() => setPin(null)}>
          <color attach="background" args={[theme === "dark" ? "#07111f" : "#edf3fb"]} />
          <hemisphereLight args={["#ffffff","#9dbbe5",1.15]} />
          <directionalLight position={[4,7,5]} intensity={2.3} />
          <directionalLight position={[-5,3,-4]} intensity={1.7} color="#aecaff" />
          <Camera rotate={rotate} reset={reset} aspect={1.57} maxZoom={large ? 0.81 : 1.35} />
          <group>
            {nodes.slice(1).map((to, j) => {
              const from = nodes[j];
              const [x,y] = points[j];
              const [u,v] = points[j+1];
              const active = step.path.some((id, i) => {
                const next = step.path[i + 1];
                return (id === from && next === to) || (id === to && next === from);
              });
              return (
                <group key={from + to} position={[(x+u)/2,(y+v)/2,-0.1]} rotation={[0,0,Math.atan2(v-y,u-x)]}>
                  <mesh>
                    <boxGeometry args={[Math.hypot(u-x,v-y) - 1.85,0.1,0.1]} />
                    <meshBasicMaterial color={active ? step.reply ? "#15bf9c" : "#ff922a" : "#577398"} />
                  </mesh>
                </group>
              );
            })}
            {nodes.map((id,j) => {
              const [x,y] = points[j];
              return (
                <group key={id} position={[x,y,0]} scale={0.86}>
                  <Inspectable id={id} inspection={inspection}>
                    <Stand highlighted={focus ? focus === id : step.path.includes(id)} dimmed={!!focus && focus !== id}>
                      <Machine id={id} active={step.path.includes(id)} loaded={index >= 4} />
                    </Stand>
                  </Inspectable>
                </group>
              );
            })}
          </group>
          <Motion
            playing={playing}
            elapsedRef={elapsedRef}
            step={step}
            onSaved={() => setSaved(true)}
            onFinish={() => {
              if (last) {
                setPlaying(false);
                setDone(true);
              } else jump(index + 1);
            }}
          />
          <LabelPositions layer={layer} />
        </Canvas>
        <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden">
          {nodes.map((id,j) => {
            const [x,y] = points[j];
            const above = y > 0 || (nodes.length === 3 && j === 1);
            return (
              <Label
                key={id}
                id={id}
                text={id === "browser" && saved ? "Saved ✓" : components[id].label}
                x={x}
                y={y + (above ? 1.6 : -1.7)}
                above={above}
                active={step.path.includes(id)}
                inspection={inspection}
              />
            );
          })}
        </div>
      </div>
      <div className="space-y-3 border-t border-[var(--border)] p-3">
        <p className="text-center text-sm leading-5 text-[var(--text-soft)]">Select a model to inspect it. Drag to orbit or scroll to zoom.</p>
        {done && <p role="status" className="text-center font-semibold text-[var(--brand)]">Search updated · <a href="#chapters" className="underline underline-offset-4">Choose your next lesson ↓</a></p>}
        <SceneControls
          isPlaying={playing}
          autoRotate={rotate}
          onTogglePlay={() => {
            if (done) jump(0);
            setPin(null);
            setHover(null);
            setPlaying(!playing);
          }}
          onReplay={() => { jump(0); setPlaying(true); }}
          onResetCamera={() => setReset(value => value + 1)}
          onToggleAutoRotate={() => setRotate(value => !value)}
        />
        <div className="flex flex-wrap justify-center gap-2">
          {phases.map((name, phase) => (
            <button key={name} type="button" aria-pressed={step.phase === phase}
              onClick={() => jump(steps.findIndex(item => item.phase === phase))}
              className="rounded-full px-3 py-2 text-sm font-semibold text-[var(--text-soft)] aria-pressed:bg-[var(--brand-soft)] aria-pressed:text-[var(--brand)]">
              {name}
            </button>
          ))}
        </div>
      </div>
      </div>
      <div className="mt-8">
        <h2 className="text-2xl font-semibold">Follow the request</h2>
        <p className="mt-2 leading-6 text-[var(--text-soft)]">Select any step to revisit it in the animation. This example follows a signed-in visitor.</p>
        {phases.map((name, phase) => (
          <section key={name} className="mt-6">
            <h3 className="mb-3 text-lg font-semibold">{name}</h3>
            <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {steps.map((item, i) => item.phase === phase && (
                <li key={item.title} value={i + 1}>
                  <button type="button" aria-current={index === i ? "step" : undefined}
                    onClick={() => choose(i)}
                    className="flex h-full w-full flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 text-left hover:border-[var(--brand)] aria-[current=step]:border-[var(--brand)] aria-[current=step]:bg-[var(--brand-soft)]">
                    <span className="flex items-start gap-2 font-semibold">
                      <span className="min-w-6 text-[var(--brand)]">{String(i+1).padStart(2,"0")}</span>
                      {item.title}
                    </span>
                    <span className="leading-6 text-[var(--text-soft)]">{item.explanation}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </section>
  );
}

export default Walkthrough;
