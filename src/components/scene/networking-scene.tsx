"use client";

import { Html, OrbitControls, Text } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { MathUtils, Vector3, type Group } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import { TooltipCard } from "@/components/ui/tooltip-card";
import type { NetworkingConceptId } from "@/data/networking-lessons";

type SceneTheme = "dark" | "light";
type ActorKind = "client" | "server" | "resolver" | "root" | "tld" | "authority";
type Actor = { id: string; label: string; kind: ActorKind; x: number; purpose: string; description: string };
type Message = { from: string; to: string; label: string; tone?: "orange" | "blue" | "green"; lost?: boolean; offset?: number };
type Stage = { label: string; description: string; messages: Message[]; activeActors?: string[] };

const BACKGROUNDS: Record<SceneTheme, string> = { dark: "#050A14", light: "#F5F7FA" };
const ACCENTS: Record<SceneTheme, { path: string; pathGlow: string; text: string; soft: string }> = {
  dark: { path: "#18314F", pathGlow: "#FF8A1F", text: "#E2E8F0", soft: "#94A3B8" },
  light: { path: "#C7D5E6", pathGlow: "#F97316", text: "#1E293B", soft: "#64748B" },
};

const ACTORS: Record<NetworkingConceptId, Actor[]> = {
  tcp: [
    { id: "client", label: "CLIENT", kind: "client", x: -6.5, purpose: "Opens a TCP connection and sends application data.", description: "The application asks TCP to connect, then writes bytes to the ordered stream." },
    { id: "server", label: "SERVER", kind: "server", x: 6.5, purpose: "Accepts the connection and acknowledges received bytes.", description: "The server tracks connection state, reassembles bytes in order, and acknowledges what arrived." },
  ],
  udp: [
    { id: "client", label: "SENDER", kind: "client", x: -6.5, purpose: "Sends each datagram independently.", description: "The application can send a UDP message without opening a transport connection first." },
    { id: "server", label: "RECEIVER", kind: "server", x: 6.5, purpose: "Receives datagrams that make it through.", description: "UDP does not promise delivery or ordering. The receiving application decides what to do with each datagram." },
  ],
  dns: [
    { id: "client", label: "DEVICE", kind: "client", x: -7.5, purpose: "Needs an address for a domain name.", description: "The browser or operating system asks a recursive resolver for a DNS record." },
    { id: "resolver", label: "RECURSIVE RESOLVER", kind: "resolver", x: -3.7, purpose: "Follows referrals and returns the final answer.", description: "If the answer is not cached, the resolver queries the DNS hierarchy on the device's behalf." },
    { id: "root", label: "ROOT", kind: "root", x: 0, purpose: "Points toward the right top-level domain servers.", description: "Root servers guide the resolver to servers responsible for a top-level domain such as .com." },
    { id: "tld", label: "TLD", kind: "tld", x: 3.7, purpose: "Points toward the domain's name servers.", description: "A top-level domain server refers the resolver to the domain's authoritative name servers." },
    { id: "authority", label: "AUTHORITATIVE", kind: "authority", x: 7.5, purpose: "Provides records for the domain.", description: "The authoritative name server returns the requested record, for example an IP address." },
  ],
  websocket: [
    { id: "client", label: "BROWSER", kind: "client", x: -6.5, purpose: "Requests a persistent WebSocket channel.", description: "The browser begins with an HTTP opening handshake and can send messages after the protocol switch." },
    { id: "server", label: "SERVER", kind: "server", x: 6.5, purpose: "Accepts the upgrade and sends live messages.", description: "After accepting the handshake, the server and client can send frames independently over the open connection." },
  ],
};

const STAGES: Record<NetworkingConceptId, Stage[]> = {
  tcp: [
    { label: "SYN", description: "Client asks to open a TCP connection and shares its starting sequence number.", messages: [{ from: "client", to: "server", label: "SYN", tone: "orange" }], activeActors: ["client"] },
    { label: "SYN-ACK", description: "Server acknowledges the request and shares its own starting sequence number.", messages: [{ from: "server", to: "client", label: "SYN-ACK", tone: "blue" }], activeActors: ["server"] },
    { label: "ACK: connected", description: "Client acknowledges the server. The three-way handshake is complete.", messages: [{ from: "client", to: "server", label: "ACK", tone: "green" }], activeActors: ["client", "server"] },
    { label: "Numbered data", description: "Application bytes travel in segments with sequence numbers so the receiver can restore their order.", messages: [{ from: "client", to: "server", label: "SEQ 1–3", tone: "orange" }, { from: "client", to: "server", label: "SEQ 4–6", tone: "orange", offset: 0.28 }] },
    { label: "Acknowledgment", description: "The server confirms the next byte it expects. This acknowledgment covers the bytes received so far.", messages: [{ from: "server", to: "client", label: "ACK 7", tone: "green" }], activeActors: ["server"] },
    { label: "A segment is lost", description: "The receiver has not seen the expected bytes yet. TCP detects the gap rather than passing later bytes as if complete.", messages: [{ from: "client", to: "server", label: "SEQ 7–9", tone: "orange", lost: true }] },
    { label: "Missing bytes resent", description: "The sender retransmits unacknowledged bytes. The receiver can now continue the ordered stream.", messages: [{ from: "client", to: "server", label: "RETRY 7–9", tone: "orange" }, { from: "server", to: "client", label: "ACK 10", tone: "green", offset: 0.32 }] },
    { label: "Connection closes", description: "After the application is done, the endpoints close the connection directions through TCP's shutdown exchange.", messages: [{ from: "client", to: "server", label: "FIN", tone: "blue" }, { from: "server", to: "client", label: "ACK", tone: "green", offset: 0.3 }] },
  ],
  udp: [
    { label: "Ready to send", description: "There is no transport handshake. The application can send as soon as it has a datagram.", messages: [], activeActors: ["client"] },
    { label: "Datagrams sent", description: "Each message is a separate datagram with its own boundaries and destination port.", messages: [{ from: "client", to: "server", label: "MSG 1", tone: "orange" }, { from: "client", to: "server", label: "MSG 2", tone: "blue", offset: 0.18 }, { from: "client", to: "server", label: "MSG 3", tone: "green", offset: 0.36 }] },
    { label: "Arrival order can change", description: "Datagram 2 can arrive before datagram 1. UDP does not reorder them into a stream.", messages: [{ from: "client", to: "server", label: "MSG 2", tone: "blue" }, { from: "client", to: "server", label: "MSG 1", tone: "orange", offset: 0.42 }] },
    { label: "A datagram may disappear", description: "The network can lose a datagram. UDP sends no acknowledgment and does not retry it.", messages: [{ from: "client", to: "server", label: "MSG 3", tone: "orange", lost: true }] },
    { label: "Application decides", description: "The receiver uses what arrived. If recovery matters, the application must add its own rules.", messages: [{ from: "server", to: "client", label: "RECEIVED 1, 2", tone: "green" }], activeActors: ["server"] },
  ],
  dns: [
    { label: "Ask the resolver", description: "The device asks its recursive resolver for the address record for example.com.", messages: [{ from: "client", to: "resolver", label: "example.com?", tone: "orange" }], activeActors: ["client", "resolver"] },
    { label: "Ask the root", description: "With no cached result, the resolver asks a root server where .com is handled.", messages: [{ from: "resolver", to: "root", label: "WHERE .COM?", tone: "orange" }], activeActors: ["resolver", "root"] },
    { label: "Root referral", description: "The root server points the resolver to the .com top-level domain servers.", messages: [{ from: "root", to: "resolver", label: "TLD REFERRAL", tone: "blue" }], activeActors: ["root", "resolver"] },
    { label: "Ask the TLD", description: "The resolver asks the .com servers which name servers are authoritative for example.com.", messages: [{ from: "resolver", to: "tld", label: "WHO HAS IT?", tone: "orange" }], activeActors: ["resolver", "tld"] },
    { label: "TLD referral", description: "The TLD server returns the domain's authoritative name server information.", messages: [{ from: "tld", to: "resolver", label: "NS REFERRAL", tone: "blue" }], activeActors: ["tld", "resolver"] },
    { label: "Ask the authority", description: "The resolver asks the authoritative server for the requested address record.", messages: [{ from: "resolver", to: "authority", label: "A / AAAA?", tone: "orange" }], activeActors: ["resolver", "authority"] },
    { label: "Address answer", description: "The authoritative server returns an address record. The resolver can cache it for its TTL.", messages: [{ from: "authority", to: "resolver", label: "93.184.216.34", tone: "green" }], activeActors: ["authority", "resolver"] },
    { label: "Return the answer", description: "The resolver sends the address to the device. The device can now connect to that destination.", messages: [{ from: "resolver", to: "client", label: "IP ADDRESS", tone: "green" }], activeActors: ["resolver", "client"] },
  ],
  websocket: [
    { label: "HTTP upgrade request", description: "The browser sends an HTTP request asking to switch protocols to WebSocket.", messages: [{ from: "client", to: "server", label: "UPGRADE", tone: "orange" }], activeActors: ["client"] },
    { label: "HTTP 101 accepted", description: "The server agrees to switch protocols. The opening HTTP handshake is complete.", messages: [{ from: "server", to: "client", label: "101 SWITCH", tone: "green" }], activeActors: ["server"] },
    { label: "Client sends a frame", description: "The connection remains open, so the browser can send a WebSocket message without a new HTTP request.", messages: [{ from: "client", to: "server", label: "CHAT FRAME", tone: "orange" }], activeActors: ["client", "server"] },
    { label: "Server sends a frame", description: "The server can also send a message whenever new information is available. Either side can initiate.", messages: [{ from: "server", to: "client", label: "LIVE UPDATE", tone: "blue" }], activeActors: ["client", "server"] },
    { label: "Close the channel", description: "When live communication is finished, either endpoint can send a close frame.", messages: [{ from: "client", to: "server", label: "CLOSE", tone: "green" }], activeActors: ["client", "server"] },
  ],
};

function ActorModel({ actor, active, dimmed, theme, onHover, onLeave, onSelect, selected, hovered }: {
  actor: Actor;
  active: boolean;
  dimmed: boolean;
  theme: SceneTheme;
  onHover: () => void;
  onLeave: () => void;
  onSelect: () => void;
  selected: boolean;
  hovered: boolean;
}) {
  const groupRef = useRef<Group>(null);
  const scale = active || selected ? 1.08 : 1;
  const mainColor = actor.kind === "client" ? "#324158" : actor.kind === "server" ? "#253750" : "#263B58";
  const accent = selected || active ? "#FF8A1F" : actor.kind === "root" || actor.kind === "tld" || actor.kind === "authority" ? "#60A5FA" : "#38BDF8";
  const labelColor = ACCENTS[theme].text;

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.scale.lerp(new Vector3(scale, scale, scale), 0.12);
    groupRef.current.position.y = 0.08 + Math.sin(state.clock.elapsedTime * 1.5 + actor.x) * 0.035;
  });

  return (
    <group ref={groupRef} position={[actor.x, 0.08, 0]}>
      <group
        onPointerOver={(event) => { event.stopPropagation(); onHover(); }}
        onPointerOut={onLeave}
        onClick={(event) => { event.stopPropagation(); onSelect(); }}
      >
        {actor.kind === "client" ? (
          <>
            <mesh castShadow position={[0, 1.12, 0]}>
              <boxGeometry args={[1.65, 1.05, 0.2]} />
              <meshPhysicalMaterial color={mainColor} emissive={accent} emissiveIntensity={active || selected ? 0.38 : 0.12} metalness={0.4} roughness={0.22} clearcoat={0.35} />
            </mesh>
            <mesh position={[0, 1.12, 0.12]}>
              <boxGeometry args={[1.39, 0.8, 0.025]} />
              <meshStandardMaterial color={theme === "dark" ? "#101D31" : "#D7EAF5"} emissive="#38BDF8" emissiveIntensity={0.55} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <boxGeometry args={[0.18, 0.35, 0.16]} />
              <meshStandardMaterial color={mainColor} metalness={0.45} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[0.85, 0.12, 0.45]} />
              <meshStandardMaterial color={mainColor} metalness={0.5} roughness={0.25} />
            </mesh>
          </>
        ) : actor.kind === "server" ? (
          <>
            <mesh castShadow position={[0, 0.9, 0]}>
              <boxGeometry args={[1.55, 1.75, 0.8]} />
              <meshPhysicalMaterial color={mainColor} emissive={accent} emissiveIntensity={active || selected ? 0.32 : 0.12} metalness={0.58} roughness={0.24} clearcoat={0.3} />
            </mesh>
            {[-0.56, 0, 0.56].map((y) => (
              <group key={y}>
                <mesh position={[0, 0.92 + y, 0.42]}>
                  <boxGeometry args={[1.18, 0.26, 0.025]} />
                  <meshStandardMaterial color={theme === "dark" ? "#111E30" : "#E2E8F0"} />
                </mesh>
                <mesh position={[-0.43, 0.92 + y, 0.45]}>
                  <sphereGeometry args={[0.055, 12, 12]} />
                  <meshStandardMaterial color={active ? "#FF8A1F" : "#34D399"} emissive={active ? "#FF8A1F" : "#34D399"} emissiveIntensity={1.6} />
                </mesh>
              </group>
            ))}
          </>
        ) : (
          <group>
            {[0, 1, 2].map((index) => (
              <mesh key={index} castShadow position={[0, 0.44 + index * 0.5, 0]}>
                <boxGeometry args={[1.4, 0.42, 0.72]} />
                <meshPhysicalMaterial color={mainColor} emissive={accent} emissiveIntensity={active || selected ? 0.42 : 0.12} metalness={0.4} roughness={0.28} clearcoat={0.26} />
              </mesh>
            ))}
            <mesh position={[0, 1.52, 0.39]}>
              <sphereGeometry args={[0.11, 16, 16]} />
              <meshStandardMaterial color={active || selected ? "#FF8A1F" : "#60A5FA"} emissive={active || selected ? "#FF8A1F" : "#60A5FA"} emissiveIntensity={1.8} />
            </mesh>
          </group>
        )}
      </group>

      {(active || selected) && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.15, 1.3, 48]} />
          <meshBasicMaterial color="#FF8A1F" transparent opacity={0.55} side={2} />
        </mesh>
      )}
      <Html position={[0, 2.35, 0]} center style={{ pointerEvents: "none", opacity: dimmed && !active && !selected ? 0.42 : 1 }}>
        <span className="whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-2 py-1 text-[8px] font-bold tracking-[0.14em] shadow-[0_4px_12px_rgba(15,23,42,0.16)] backdrop-blur-sm" style={{ color: active || selected ? "#FF8A1F" : labelColor }}>
          {actor.label}
        </span>
      </Html>
      {(hovered || selected) && (
        <Html position={[0, 3.35, 0]} center style={{ pointerEvents: "none" }}>
          <TooltipCard title={actor.label} purpose={actor.purpose} description={actor.description} />
        </Html>
      )}
    </group>
  );
}

function MessagePackage({ label, tone, lost, offset, fromX, toX, duration, isPlaying, theme }: {
  label: string;
  tone: Message["tone"];
  lost?: boolean;
  offset: number;
  fromX: number;
  toX: number;
  duration: number;
  isPlaying: boolean;
  theme: SceneTheme;
}) {
  const groupRef = useRef<Group>(null);
  const elapsedRef = useRef(0);
  const color = tone === "green" ? "#34D399" : tone === "blue" ? "#60A5FA" : "#FF8A1F";

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (isPlaying) elapsedRef.current += delta;
    const localProgress = MathUtils.clamp((elapsedRef.current / duration - offset) / Math.max(0.5, 1 - offset), 0, 1);
    const x = MathUtils.lerp(fromX, toX, localProgress);
    const y = 1.2 + Math.sin(localProgress * Math.PI) * 0.62 + Math.sin(localProgress * Math.PI * 2) * 0.08;
    groupRef.current.position.set(x, y, 0.55);
    groupRef.current.visible = !(lost && localProgress > 0.54);
  });

  return (
    <group ref={groupRef}>
      <mesh castShadow>
        <boxGeometry args={[1.05, 0.55, 0.42]} />
        <meshPhysicalMaterial color={theme === "dark" ? "#202D42" : "#FFFFFF"} emissive={color} emissiveIntensity={0.48} metalness={0.18} roughness={0.2} clearcoat={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.22]}>
        <boxGeometry args={[0.84, 0.37, 0.025]} />
        <meshStandardMaterial color={theme === "dark" ? "#111827" : "#EFF6FF"} emissive={color} emissiveIntensity={0.2} />
      </mesh>
      <Text position={[0, 0, 0.245]} fontSize={0.12} color={color} anchorX="center" anchorY="middle" maxWidth={0.8}>
        {label}
      </Text>
      {tone === "orange" && (
        <mesh position={[0.42, 0.13, 0.25]}>
          <torusGeometry args={[0.07, 0.018, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#FF8A1F" emissive="#FF8A1F" emissiveIntensity={0.9} />
        </mesh>
      )}
    </group>
  );
}

function SceneContent({ concept, theme, isPlaying, autoRotate, resetSignal, onStepChange }: {
  concept: NetworkingConceptId;
  theme: SceneTheme;
  isPlaying: boolean;
  autoRotate: boolean;
  resetSignal: number;
  onStepChange: (step: number) => void;
}) {
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const elapsedRef = useRef(0);
  const lastStepRef = useRef(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [hoveredActor, setHoveredActor] = useState<string | null>(null);
  const [selectedActor, setSelectedActor] = useState<string | null>(null);
  const actors = ACTORS[concept];
  const stages = STAGES[concept];
  const palette = ACCENTS[theme];
  const phaseDurations = concept === "dns" ? 2.45 : concept === "tcp" ? 2.35 : 2.5;
  const step = stages[stepIndex];

  useFrame((_, delta) => {
    if (isPlaying) elapsedRef.current += delta;
    const nextIndex = Math.floor(elapsedRef.current / phaseDurations) % stages.length;
    if (nextIndex !== lastStepRef.current) {
      lastStepRef.current = nextIndex;
      setStepIndex(nextIndex);
      onStepChange(nextIndex);
    }
  });

  useEffect(() => {
    if (!orbitRef.current) return;
    orbitRef.current.reset();
    orbitRef.current.target.set(0, 0.9, 0);
    orbitRef.current.minDistance = 17;
    orbitRef.current.maxDistance = 36;
    orbitRef.current.minPolarAngle = Math.PI / 3.1;
    orbitRef.current.maxPolarAngle = Math.PI / 2.05;
    orbitRef.current.enableDamping = true;
    orbitRef.current.update();
  }, [resetSignal]);

  useEffect(() => {
    if (orbitRef.current) orbitRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  const actorX = new Map(actors.map((actor) => [actor.id, actor.x]));
  const isDimmed = Boolean(hoveredActor || selectedActor);

  return (
    <group>
      <group position={[0, -0.9, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 5.4]} />
          <meshStandardMaterial color={theme === "dark" ? "#101B2B" : "#E7EEF6"} roughness={0.6} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[15.2, 1.45]} />
          <meshStandardMaterial color={palette.path} emissive={palette.pathGlow} emissiveIntensity={stepIndex > 0 ? 0.16 : 0.08} roughness={0.38} metalness={0.16} />
        </mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14.4, 0.065]} />
          <meshStandardMaterial color={palette.pathGlow} emissive={palette.pathGlow} emissiveIntensity={0.85} transparent opacity={0.48} />
        </mesh>
        {[...Array(11)].map((_, index) => (
          <mesh key={index} position={[(index - 5) * 1.25, 0.055, 0]}>
            <boxGeometry args={[0.34, 0.025, 0.08]} />
            <meshStandardMaterial color={theme === "dark" ? "#31435D" : "#AFC1D8"} emissive={palette.pathGlow} emissiveIntensity={0.15} />
          </mesh>
        ))}
      </group>

      <Html position={[0, -0.25, 0]} center style={{ pointerEvents: "none" }}>
        <span className="rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.2em] text-[var(--text-soft)] shadow-sm">
          {concept === "tcp" ? "ORDERED CONNECTION" : concept === "udp" ? "INDEPENDENT DATAGRAMS" : concept === "dns" ? "NAME LOOKUP" : "PERSISTENT CHANNEL"}
        </span>
      </Html>

      {actors.map((actor) => (
        <ActorModel
          key={actor.id}
          actor={actor}
          active={Boolean(step.activeActors?.includes(actor.id) || step.messages.some((message) => message.from === actor.id || message.to === actor.id))}
          dimmed={isDimmed && hoveredActor !== actor.id && selectedActor !== actor.id}
          theme={theme}
          selected={selectedActor === actor.id}
          hovered={hoveredActor === actor.id}
          onHover={() => setHoveredActor(actor.id)}
          onLeave={() => setHoveredActor(null)}
          onSelect={() => setSelectedActor((current) => current === actor.id ? null : actor.id)}
        />
      ))}

      {step.messages.map((message, index) => {
        const fromX = actorX.get(message.from) ?? 0;
        const toX = actorX.get(message.to) ?? 0;
        return (
          <MessagePackage
            key={`${stepIndex}-${message.label}-${index}`}
            label={message.label}
            tone={message.tone}
            lost={message.lost}
            offset={message.offset ?? 0}
            fromX={fromX + Math.sign(toX - fromX) * 1.2}
            toX={toX - Math.sign(toX - fromX) * 1.2}
            duration={phaseDurations}
            isPlaying={isPlaying}
            theme={theme}
          />
        );
      })}

      {stepIndex === stages.length - 1 && concept === "websocket" && (
        <Html position={[0, 3.1, 0]} center style={{ pointerEvents: "none" }}>
          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-400">Channel closed cleanly</span>
        </Html>
      )}
      {stepIndex === stages.length - 1 && concept === "dns" && (
        <Html position={[0, 3.1, 0]} center style={{ pointerEvents: "none" }}>
          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-400">example.com → 93.184.216.34</span>
        </Html>
      )}

      <hemisphereLight args={[theme === "dark" ? "#55749F" : "#F8FAFC", theme === "dark" ? "#08111D" : "#DDE6F0", theme === "dark" ? 0.78 : 1.1]} />
      <ambientLight intensity={theme === "dark" ? 0.42 : 0.58} />
      <pointLight position={[-5, 5, 5]} color="#FF8A1F" intensity={theme === "dark" ? 10 : 6} />
      <pointLight position={[5, 5, 4]} color="#60A5FA" intensity={theme === "dark" ? 9 : 6} />

      <OrbitControls ref={orbitRef} enablePan enableZoom enableRotate minDistance={17} maxDistance={36} minPolarAngle={Math.PI / 3.1} maxPolarAngle={Math.PI / 2.05} />
    </group>
  );
}

export function NetworkingScene({ concept, isPlaying, autoRotate, resetSignal, theme }: {
  concept: NetworkingConceptId;
  isPlaying: boolean;
  autoRotate: boolean;
  resetSignal: number;
  theme: SceneTheme;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const timeline = STAGES[concept];

  return (
    <div className="w-full overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--panel-strong)] shadow-[0_20px_70px_rgba(15,23,42,0.18)]">
      <div className="h-[500px] w-full sm:h-[560px]" style={{ backgroundColor: BACKGROUNDS[theme] }}>
        <Canvas
          key={`${concept}-${theme}`}
          gl={{ antialias: true, alpha: false }}
          camera={{ position: [0, 5.6, 27], fov: 38 }}
          onCreated={({ gl }) => gl.setClearColor(BACKGROUNDS[theme], 1)}
        >
          <SceneContent
            concept={concept}
            theme={theme}
            isPlaying={isPlaying}
            autoRotate={autoRotate}
            resetSignal={resetSignal}
            onStepChange={setActiveStep}
          />
        </Canvas>
      </div>
      <div className="border-t border-[var(--border)] bg-[var(--panel)] px-3 py-2">
        <div className="mb-2 flex items-center justify-between gap-3 text-[9px] uppercase tracking-[0.2em] text-[var(--text-soft)]">
          <span>Animation timeline</span>
          <span className="text-[var(--text)]">{activeStep + 1} / {timeline.length}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {timeline.map((stage, index) => (
            <div
              key={stage.label}
              className={`min-h-[44px] rounded-lg border px-2 py-1.5 text-[10px] transition ${index === activeStep ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]" : "border-transparent bg-[var(--panel-soft)] text-[var(--text-soft)]"}`}
              title={stage.description}
            >
              <p className="font-semibold leading-tight">{index + 1}. {stage.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
