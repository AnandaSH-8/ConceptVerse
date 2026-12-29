"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import { MathUtils, type Group } from "three";

import type { NetworkStep } from "@/data/network-steps";
import { NetworkMessage } from "./network-message";
import type { ThemeMode } from "@/hooks/use-theme";
import { SceneControls } from "./scene-controls";
import { Camera, Inspectable, Label, LabelPositions, type Inspection as SceneInspection } from "./scene-interaction";
import { Certificate, Computer, Envelope, Padlock, ServerRack, Stand, TrafficKey } from "./http-models";

const httpObjects = {
  client: {
    label: "Client",
    description: "The browser on your computer sends the request. It reads the status, interprets the returned HTML and draws the page.",
  },
  server: {
    label: "Server",
    description: "A web server listens for connections. It routes the request to a file or an application and builds an HTTP response.",
  },
  tcp: {
    label: "TCP",
    description: "TCP delivers an ordered stream of bytes. It tracks acknowledgments and retransmits missing data. The line represents a logical connection.",
  },
  request: {
    label: "Request",
    description: "GET / asks for the home page. The envelope represents one HTTP message, which can travel in several TCP segments.",
  },
  response: {
    label: "Response",
    description: "The 200 OK status indicates success. The headers describe the content, and the response body carries the page.",
  },
  hello: {
    label: "ClientHello",
    description: "The first TLS message lists options the client can use. In this TLS 1.3 example it also carries a public key share.",
  },
  certificate: {
    label: "Certificate",
    description: "A trusted certificate links a hostname to a public key. The browser also checks the handshake signature to verify control of the private key.",
  },
  keys: {
    label: "Traffic keys",
    description: "The gold keys appear at each end because both sides derive their keys independently from shared secrets and the handshake transcript.",
  },
  tls: {
    label: "TLS",
    description: "Transport Layer Security protects HTTP content against reading and tampering in transit. Network addresses and timing can still be visible.",
  },
};

type ObjectId = keyof typeof httpObjects | "packet";
type Step = ExchangeStep | NetworkStep;
export type ExchangeStep = {
  title: string;
  detail: string;
  object: keyof typeof httpObjects;
  motion?: "send" | "return" | "verify" | "prepare";
  protected?: boolean;
};

export type ExchangeProps = {
  theme?: ThemeMode;
};

const httpSteps: ExchangeStep[] = [
  {
    title: "Create a request",
    detail: "The browser prepares a GET / request for the home page. The orange envelope represents the HTTP message.",
    object: "request",
    motion: "prepare",
  },
  {
    title: "Send the request over TCP",
    detail: "TCP carries the request bytes to the server in order. One HTTP message can span several TCP segments.",
    object: "request",
    motion: "send",
  },
  {
    title: "Process the request",
    detail: "The server reads GET /, finds the home page and prepares a response with the status 200 OK.",
    object: "server",
  },
  {
    title: "Send the response",
    detail: "The green envelope carries the status, headers and page content back over the same TCP connection.",
    object: "response",
    motion: "return",
  },
  {
    title: "Display the page",
    detail: "The browser reads the successful response and draws the page. The connection can carry more requests.",
    object: "client",
  },
];

type Inspection = SceneInspection<ObjectId>;

const secondsPerStep = 5.6;
const endpoint = 4.55;
const travel = 1.98;

function Message({ step, playing, onAdvance, inspection }: {
  step: Step;
  playing: boolean;
  onAdvance: () => void;
  inspection: Inspection;
}) {
  const moving = useRef<Group>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (playing && elapsed.current < secondsPerStep) {
      elapsed.current += Math.min(delta, 0.1);
      if (elapsed.current >= secondsPerStep) onAdvance();
    }

    if (!moving.current || !("object" in step)) return;
    const { object, motion } = step;
    const progress = MathUtils.smoothstep(elapsed.current, 0.4, secondsPerStep - 0.7);
    const direction = motion === "return" ? -1 : 1;
    const inTransit = motion === "send" || motion === "return";
    let x = 0;
    if (inTransit) x = direction * MathUtils.lerp(-travel, travel, progress);
    if (motion === "verify" || motion === "prepare") x = -travel;
    moving.current.position.x = x;
    moving.current.position.y = 0.38 + (inTransit ? Math.sin(progress * Math.PI) * 0.52 : 0);
    const appear = motion === "prepare" || object === "keys" || object === "tls";
    const scale = appear ? 0.85 + 0.15 * MathUtils.smoothstep(elapsed.current, 0, 0.85) : 1;
    moving.current.scale.setScalar(inspection.focus === object ? 1.08 : scale);
    moving.current.rotation.y = inTransit ? Math.sin(progress * Math.PI * 2) * 0.25 : 0;
  });

  if ("model" in step) {
    return (
      <Inspectable id="packet" inspection={inspection}>
        <NetworkMessage step={step} elapsed={elapsed} />
      </Inspectable>
    );
  }

  const { object, motion } = step;
  return (
    <group ref={moving}>
      <Inspectable id={object} inspection={inspection}>
        {object === "certificate" && <Certificate verified={motion === "verify"} />}
        {object === "keys" && [-travel,travel].map(x => (
          <group key={x} position={[x,0,0]}><TrafficKey /></group>
        ))}
        {object === "tls" && <Padlock />}
        {(object === "request" || object === "response" || object === "hello") && (
          <Envelope response={object === "response"} locked={!!step.protected} />
        )}
      </Inspectable>
    </group>
  );
}

function Connection({ step, inspection }: { step: Step; inspection: Inspection }) {
  const focused = inspection.focus === "tcp";
  const dashed = "path" in step && step.path.dashed;
  const open = "path" in step ? step.path.open : step.protected;
  const color = focused ? "#ff922a" : open ? "#20b89a" : "#548feb";
  return (
    <Inspectable id="tcp" inspection={inspection}>
      {dashed ? Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[(i - 5) * 0.52, -0.58, 0]}>
          <boxGeometry args={[0.31, 0.1, 0.1]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )) : (
        <mesh position={[0, -0.58, 0]}>
          <boxGeometry args={[endpoint * 2, 0.1, 0.1]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )}
      <mesh position={[0,-0.58,0]}>
        <boxGeometry args={[5.6,0.45,0.46]} />
        <meshBasicMaterial transparent depthWrite={false} opacity={0} />
      </mesh>
      {[-1,1].map(side => (
        <mesh key={side} position={[side*2.9,-0.58,0]}>
          <sphereGeometry args={[0.15,16,12]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </Inspectable>
  );
}

export function ExchangeScene({
  steps, theme = "dark",
}: ExchangeProps & { steps: Step[] }) {
  const layer = useRef<HTMLDivElement>(null);
  const [isPlaying, setPlaying] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [sequence, setSequence] = useState(0);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState<ObjectId | null>(null);
  const [pinned, setPinned] = useState<ObjectId | null>(null);
  const step = steps[index];
  const focus = pinned ?? hovered;
  const network = "model" in step ? step : null;
  const object = "object" in step ? step.object : "packet";
  const loaded = !network && index === steps.length - 1;
  const secure = "protected" in step && !!step.protected;
  const busy = object === "server" || step.motion === "keep";
  const message = !["tcp", "client", "server"].includes(object);

  function describe(id: ObjectId) {
    if (network) {
      if (id === "client") return network.left;
      if (id === "server") return network.right;
      if (id === "tcp") return network.path;
      return network;
    }
    return httpObjects[id === "packet" ? "request" : id];
  }

  const inspection: Inspection = {
    focus,
    describe,
    hover: setHovered,
    select: id => {
      setPlaying(false);
      setPinned(current => current === id ? null : id);
      setHovered(null);
    },
  };

  function goTo(next: number) {
    setSequence(value => value + 1);
    setIndex(next);
    setHovered(null);
    setPinned(null);
  }

  function highlighted(id: "client" | "server") {
    if (focus) return focus === id;
    if (network) {
      const rightStarts = step.motion === "return" || step.motion === "keep" || step.motion === "close";
      return id === (rightStarts ? "server" : "client");
    }
    return id === "client" ? loaded || step.motion === "prepare" || step.motion === "verify" : busy;
  }

  const caption = describe(object).label;
  const linkLabel = secure
    ? <>TLS <span className="max-[425px]:hidden">over</span><span className="min-[426px]:hidden">/</span> TCP</>
    : describe("tcp").label;
  const columns = steps.length % 4 === 0 ? "grid-cols-4" : "grid-cols-5";
  const direction = step.motion === "return" ? "← " : "";
  const suffix = step.motion === "send" || step.motion === "pair" ? " →" : "";

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--panel)]">
      <div className="relative grid place-items-center px-4 py-4 text-center">
        {/* Reserve space for the longest caption so the camera stays still on step changes. */}
        {steps.map((item, i) => (
          <div key={item.title} className="col-start-1 row-start-1 max-w-2xl" style={{ visibility: i === index && !focus ? "visible" : "hidden" }}>
            <p className="text-sm font-semibold text-[var(--brand)]">Step {i + 1} of {steps.length}</p>
            <h2 className="mt-1 text-xl font-semibold">{item.title}</h2>
            <p className="mt-1 text-base leading-6 text-[var(--text-soft)]">{item.detail}</p>
          </div>
        ))}
        {focus && (
          <div role="tooltip" className="col-start-1 row-start-1 max-w-2xl">
            <p className="font-semibold text-[var(--brand)]">{describe(focus).label}</p>
            <p className="mt-1 leading-6 text-[var(--text)]">{describe(focus).description}</p>
            {pinned && <button type="button" onClick={() => setPinned(null)} className="mt-1 text-sm underline underline-offset-4">Back to step {index + 1}</button>}
          </div>
        )}
      </div>
      <div className="relative isolate h-[260px] sm:h-[360px] xl:h-[400px]">
        <Canvas
          dpr={[1,1.5]}
          camera={{ position: [0,4.8,16], fov: 32 }}
          onPointerMissed={() => setPinned(null)}
        >
          <color attach="background" args={[theme === "dark" ? "#07111f" : "#edf3fb"]} />
          <hemisphereLight args={["#ffffff","#9dbbe5",1.15]} />
          <directionalLight position={[4,7,5]} intensity={2.3} />
          <directionalLight position={[-5,3,-4]} intensity={1.7} color="#aecaff" />
          <Camera rotate={autoRotate} reset={resetSignal} />
          <Connection step={step} inspection={inspection} />
          {(["client","server"] as const).map(id => {
            const client = id === "client";
            const rack = client ? network?.left.rackColor : network?.right.rackColor;
            const dimmed = focus !== null && focus !== id;
            return (
              <group key={id} position={[client ? -endpoint : endpoint,0,0]}>
                <Inspectable id={id} inspection={inspection}>
                  <Stand highlighted={highlighted(id)} dimmed={dimmed}>
                    {client && !rack ? (
                      <Computer loaded={loaded} secure={secure} />
                    ) : (
                      <ServerRack busy={!client && busy} accent={rack} />
                    )}
                  </Stand>
                </Inspectable>
              </group>
            );
          })}
          <Message
            key={sequence}
            step={step}
            playing={isPlaying}
            onAdvance={() => goTo((index + 1) % steps.length)}
            inspection={inspection}
          />
          <LabelPositions layer={layer} />
        </Canvas>
        <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden">
          <Label id="client" text={describe("client").label} x={-endpoint} active={highlighted("client")} inspection={inspection} />
          <Label id="tcp" text={linkLabel} active={object === "tcp"} inspection={inspection} />
          <Label id="server" text={describe("server").label} x={endpoint} active={highlighted("server")} inspection={inspection} />
          {message && (
            <Label id={object} text={direction + caption + suffix} above active inspection={inspection} />
          )}
        </div>
      </div>
      <div className="border-t border-[var(--border)] p-3">
        <SceneControls
          isPlaying={isPlaying}
          autoRotate={autoRotate}
          onTogglePlay={() => { setPinned(null); setHovered(null); setPlaying(value => !value); }}
          onReplay={() => { goTo(0); setPlaying(true); }}
          onResetCamera={() => setResetSignal(value => value + 1)}
          onToggleAutoRotate={() => setAutoRotate(value => !value)}
        />
        <p className="my-3 text-center text-sm leading-5 text-[var(--text-soft)]">Select an object to pause and inspect it. Drag to orbit or scroll to zoom.</p>
        <select
          aria-label="Jump to step"
          value={index}
          onChange={event => goTo(Number(event.target.value))}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--panel-soft)] p-2 sm:hidden"
        >
          {steps.map((item, i) => <option key={item.title} value={i}>{i + 1}. {item.title}</option>)}
        </select>
        <div className={`hidden gap-2 sm:grid ${columns}`} aria-label="Animation steps">
          {steps.map((item,i) => (
            <button
              key={item.title}
              type="button"
              onClick={() => goTo(i)}
              aria-current={i === index ? "step" : undefined}
              className="flex min-w-0 items-center gap-2 rounded-xl border border-transparent bg-[var(--panel-soft)] px-2.5 py-2 text-left text-sm font-medium leading-5 text-[var(--text-soft)] hover:bg-[var(--panel-elevated)] aria-[current=step]:border-[var(--brand)] aria-[current=step]:bg-[var(--brand-soft)] aria-[current=step]:text-[var(--text)]"
            >
              <span className="font-bold text-[var(--brand)]">{i+1}</span>
              <span className="min-w-0 break-words">{item.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EducationScene(props: ExchangeProps) {
  return <ExchangeScene {...props} steps={httpSteps} />;
}
