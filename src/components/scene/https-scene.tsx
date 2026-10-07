"use client";

import { Html, OrbitControls, Text } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MathUtils, Vector3, type Group, type Mesh } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import { TooltipCard } from "@/components/ui/tooltip-card";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

type SceneTheme = "dark" | "light";
type HoveredObject =
  | "client"
  | "server"
  | "certificate"
  | "sessionkey"
  | "request"
  | "response"
  | "tcp"
  | null;

/** 10 animation phases (index 0–9) */
type AnimationPhase = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

// ─────────────────────────────────────────────
// Timeline
// ─────────────────────────────────────────────

const TIMELINE_STEPS = [
  { label: "TCP Connected",        description: "Client establishes a TCP connection with the Server." },
  { label: "Client Hello",         description: "Client sends a hello message to start the TLS handshake." },
  { label: "Certificate Sent",     description: "Server responds with its TLS Certificate to prove identity." },
  { label: "Cert Verified",        description: "Client verifies the certificate against a trusted authority." },
  { label: "Session Key",          description: "A shared symmetric session key is created and exchanged." },
  { label: "Lane Secured",         description: "The transport lane is encrypted — the shield activates." },
  { label: "HTTPS Request",        description: "The encrypted HTTPS request travels via TCP to the Server." },
  { label: "Server Decrypts",      description: "Server decrypts the request using the session key and processes it." },
  { label: "Encrypted Response",   description: "Server encrypts the response and TCP delivers it back." },
  { label: "Secure Complete",      description: "Client decrypts the response — secure communication established!" },
] as const;

const PHASE_DURATIONS: readonly number[] = [
  1.2, // 0 TCP established
  1.0, // 1 Client Hello
  1.4, // 2 Certificate sent
  1.4, // 3 Certificate verified
  1.8, // 4 Session key exchange
  1.0, // 5 Lane secured
  1.6, // 6 HTTPS Request travels
  1.4, // 7 Server decrypts + processes
  1.6, // 8 Encrypted response returns
  1.2, // 9 Client decrypts + complete
];

const LOOP_DURATION = PHASE_DURATIONS.reduce((s, d) => s + d, 0);

function getPhaseInfo(elapsed: number) {
  const time = elapsed % LOOP_DURATION;
  let acc = 0;
  for (let i = 0; i < PHASE_DURATIONS.length; i++) {
    const d = PHASE_DURATIONS[i];
    if (time < acc + d) {
      return { phase: i as AnimationPhase, progress: (time - acc) / d };
    }
    acc += d;
  }
  return { phase: 0 as AnimationPhase, progress: 0 };
}

// ─────────────────────────────────────────────
// Palette
// ─────────────────────────────────────────────

type Palette = {
  background: string;
  floor: { base: string; accent: string };
  lane: { base: string; secure: string; glow: string; accent: string };
  client: { body: string; panel: string; screen: string; accent: string; detail: string };
  server: { body: string; panel: string; screen: string; led: string; ledAccent: string };
  tcp: { body: string; cabin: string; glow: string; wheel: string };
  cert: { body: string; seal: string; text: string };
  key: { body: string; glow: string };
  pkg: { body: string; panel: string; lock: string };
  shield: { ring: string; fill: string };
  lighting: { hemiSky: string; hemiGround: string; dir: string; ambient: number; pointA: string; pointB: string };
};

const PALETTE: Record<SceneTheme, Palette> = {
  dark: {
    background: "#050A14",
    floor: { base: "#122138", accent: "#1F3A63" },
    lane: { base: "#163A66", secure: "#1a3a6e", glow: "#FF8A1F", accent: "#4F8CFF" },
    client: { body: "#263449", panel: "#3A4A60", screen: "#7DD3FC", accent: "#FF8A1F", detail: "#AFC8E9" },
    server: { body: "#263449", panel: "#3A4A60", screen: "#7DD3FC", led: "#FF8A1F", ledAccent: "#34D399" },
    tcp: { body: "#4F8CFF", cabin: "#1E40AF", glow: "#60a5fa", wheel: "#CBD5E1" },
    cert: { body: "#1e2d45", seal: "#f59e0b", text: "#fde68a" },
    key: { body: "#f59e0b", glow: "#fde68a" },
    pkg: { body: "#3b82f6", panel: "#bfdbfe", lock: "#FF8A1F" },
    shield: { ring: "#3b82f6", fill: "#1d4ed8" },
    lighting: { hemiSky: "#3A5B8F", hemiGround: "#07141F", dir: "#F6E9D7", ambient: 0.7, pointA: "#FF8A1F", pointB: "#60a5fa" },
  },
  light: {
    background: "#F5F7FA",
    floor: { base: "#DDE6F0", accent: "#B9C9DE" },
    lane: { base: "#B7C8E3", secure: "#c7d8f0", glow: "#FF8A1F", accent: "#2563EB" },
    client: { body: "#E8EDF2", panel: "#5B7FA6", screen: "#38BDF8", accent: "#FF8A1F", detail: "#64748B" },
    server: { body: "#2D3F55", panel: "#3D5470", screen: "#38BDF8", led: "#FBBF24", ledAccent: "#34D399" },
    tcp: { body: "#2563EB", cabin: "#1D4ED8", glow: "#60a5fa", wheel: "#334155" },
    cert: { body: "#e0e9f8", seal: "#d97706", text: "#92400e" },
    key: { body: "#d97706", glow: "#fbbf24" },
    pkg: { body: "#2563eb", panel: "#dbeafe", lock: "#FF8A1F" },
    shield: { ring: "#2563eb", fill: "#1e40af" },
    lighting: { hemiSky: "#F7F9FC", hemiGround: "#E7EDF7", dir: "#FFFFFF", ambient: 1.0, pointA: "#FF8A1F", pointB: "#2563EB" },
  },
};

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

// ─────────────────────────────────────────────
// SceneLabel
// ─────────────────────────────────────────────

function SceneLabel({
  text,
  position,
  active,
  visible = true,
  color,
}: {
  text: string;
  position: [number, number, number];
  active?: boolean;
  visible?: boolean;
  color?: string;
}) {
  if (!visible) return null;
  return (
    <Html
      position={position}
      center
      style={{ pointerEvents: "none", opacity: active ? 1 : 0.36, transition: "opacity 200ms ease" }}
    >
      <span
        className="rounded-full border border-[var(--border)] bg-[var(--panel-soft)] px-1.5 py-0.5 text-[7.5px] font-semibold uppercase tracking-[0.2em] shadow-[0_4px_10px_rgba(15,23,42,0.1)] backdrop-blur-sm"
        style={{ color: color ?? "var(--text)" }}
      >
        {text}
      </span>
    </Html>
  );
}

// ─────────────────────────────────────────────
// HoverCard wrapper
// ─────────────────────────────────────────────

function HoverCard({
  title,
  purpose,
  description,
  position,
  icon,
  children,
  hovered,
  onHover,
  onLeave,
  tooltipY = 3,
}: {
  title: string;
  purpose: string;
  description: string;
  position: [number, number, number];
  icon?: ReactNode;
  children: ReactNode;
  hovered: boolean;
  onHover: () => void;
  onLeave: () => void;
  tooltipY?: number;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      const target = hovered ? 1.06 : 1;
      groupRef.current.scale.lerp(new Vector3(target, target, target), 0.08);
    }
  });

  return (
    <group position={position} ref={groupRef}>
      <group onPointerOver={(e) => { e.stopPropagation(); onHover(); }} onPointerOut={onLeave}>
        {children}
      </group>

      {hovered && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[1.6, 48]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.8} transparent opacity={0.18} roughness={1} />
        </mesh>
      )}

      {hovered && (
        <Html position={[0, tooltipY, 0]} center style={{ pointerEvents: "none" }}>
          <TooltipCard title={title} purpose={purpose} description={description} icon={icon} />
        </Html>
      )}
    </group>
  );
}

// ─────────────────────────────────────────────
// 3D Objects
// ─────────────────────────────────────────────

function ClientComputer({ highlighted, dimmed, theme }: { highlighted: boolean; dimmed: boolean; theme: SceneTheme }) {
  const p = PALETTE[theme].client;
  const ref = useRef<Group>(null);
  const powerLight = useRef<Mesh>(null);
  const intensity = highlighted ? 1.2 : dimmed ? 0.5 : 0.85;

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.y = 0.15 + Math.sin(state.clock.elapsedTime * 1.4) * 0.035;
    if (powerLight.current && "emissiveIntensity" in powerLight.current.material) {
      (powerLight.current.material as { emissiveIntensity: number }).emissiveIntensity =
        highlighted ? 3.2 : 2 + Math.sin(state.clock.elapsedTime * 3) * 0.3;
    }
  });

  return (
    <group ref={ref} scale={[1.1, 1.1, 1.1]}>
      {/* Monitor body */}
      <mesh castShadow receiveShadow position={[0, 1.08, 0]}>
        <boxGeometry args={[2.2, 1.25, 0.24]} />
        <meshPhysicalMaterial color={p.body} emissive={p.panel} emissiveIntensity={intensity * 0.55} metalness={0.45} roughness={0.24} clearcoat={0.18} clearcoatRoughness={0.35} />
      </mesh>
      {/* Screen */}
      <mesh castShadow receiveShadow position={[0, 1.08, 0.14]}>
        <boxGeometry args={[1.9, 0.95, 0.05]} />
        <meshStandardMaterial color={p.panel} emissive={p.screen} emissiveIntensity={highlighted ? 1.4 : 0.95} metalness={0.1} roughness={0.2} />
      </mesh>
      {/* Base stand */}
      <mesh castShadow receiveShadow position={[0, -0.22, 0]}>
        <boxGeometry args={[1.7, 0.16, 0.8]} />
        <meshPhysicalMaterial color={p.body} metalness={0.35} roughness={0.25} clearcoat={0.12} clearcoatRoughness={0.45} />
      </mesh>
      {/* Neck */}
      <mesh castShadow receiveShadow position={[0, -0.58, 0]}>
        <boxGeometry args={[0.55, 0.72, 0.28]} />
        <meshPhysicalMaterial color={p.panel} metalness={0.7} roughness={0.28} clearcoat={0.14} clearcoatRoughness={0.42} />
      </mesh>
      {/* Power light */}
      <mesh ref={powerLight} position={[0.9, 1.61, 0.2]}>
        <sphereGeometry args={[0.12, 28, 28]} />
        <meshStandardMaterial color={p.accent} emissive={p.accent} emissiveIntensity={2.6} />
      </mesh>
      {/* Detail strips */}
      <mesh position={[-0.75, 1.05, 0.16]} rotation={[0, 0, 0.18]}>
        <boxGeometry args={[0.36, 0.22, 0.02]} />
        <meshStandardMaterial color={p.detail} metalness={0.2} roughness={0.4} />
      </mesh>
      <mesh position={[0.75, 1.05, 0.16]} rotation={[0, 0, -0.18]}>
        <boxGeometry args={[0.36, 0.22, 0.02]} />
        <meshStandardMaterial color={p.detail} metalness={0.2} roughness={0.4} />
      </mesh>
      {/* Highlight ring */}
      {highlighted && (
        <mesh position={[0, 1.08, -0.65]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.15, 0.08, 12, 80]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.8} transparent opacity={0.78} />
        </mesh>
      )}
    </group>
  );
}

function ServerComputer({ highlighted, dimmed, theme, showLock }: { highlighted: boolean; dimmed: boolean; theme: SceneTheme; showLock?: boolean }) {
  const p = PALETTE[theme].server;
  const ref = useRef<Group>(null);
  const ledRefs = useRef<Mesh[]>([]);
  const intensity = highlighted ? 1.3 : dimmed ? 0.35 : 0.85;

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.y = 0.08 + Math.sin(state.clock.elapsedTime * 1.8) * 0.03;
    const cycle = ((state.clock.elapsedTime * 0.8) % 12 + 12) % 12;
    const glow = cycle > 4 && cycle < 8 ? 2.4 : 1 + Math.sin(state.clock.elapsedTime * 7) * 0.25;
    ledRefs.current.forEach((m) => {
      if (m && "emissiveIntensity" in m.material) {
        (m.material as { emissiveIntensity: number }).emissiveIntensity = highlighted ? 3.2 : glow * intensity;
      }
    });
  });

  return (
    <group ref={ref} scale={[1.05, 1.05, 1.05]}>
      {/* Rack body */}
      <mesh castShadow receiveShadow position={[0, 1.15, 0]}>
        <boxGeometry args={[2.8, 1.7, 0.78]} />
        <meshPhysicalMaterial color={p.body} emissive={p.panel} emissiveIntensity={intensity * 0.7} metalness={0.68} roughness={0.2} clearcoat={0.12} clearcoatRoughness={0.3} />
      </mesh>
      {/* Base */}
      <mesh castShadow receiveShadow position={[0, 0.05, 0]}>
        <boxGeometry args={[2.8, 0.4, 0.86]} />
        <meshPhysicalMaterial color={p.panel} metalness={0.62} roughness={0.24} clearcoat={0.14} clearcoatRoughness={0.35} />
      </mesh>
      {/* LEDs row 1 */}
      {[-0.95, -0.28, 0.4].map((x, i) => (
        <mesh key={x} ref={(n) => { if (n) ledRefs.current[i] = n; }} position={[x, 1.15, 0.42]}>
          <boxGeometry args={[0.5, 0.16, 0.04]} />
          <meshStandardMaterial color={p.led} emissive={p.led} emissiveIntensity={1.7 * intensity} />
        </mesh>
      ))}
      {/* LEDs row 2 */}
      {[-0.95, -0.28, 0.4].map((x, i) => (
        <mesh key={`${x}-lo`} ref={(n) => { if (n) ledRefs.current[i + 3] = n; }} position={[x, 0.75, 0.42]}>
          <boxGeometry args={[0.5, 0.16, 0.04]} />
          <meshStandardMaterial color={p.ledAccent} emissive={p.ledAccent} emissiveIntensity={1.5 * intensity} />
        </mesh>
      ))}
      {/* Screen bar */}
      <mesh position={[0, 1.1, 0.46]}>
        <boxGeometry args={[1.4, 0.16, 0.1]} />
        <meshStandardMaterial color={p.screen} emissive={p.screen} emissiveIntensity={highlighted ? 1.4 : 0.8} roughness={0.24} />
      </mesh>
      {/* Lock badge overlay when processing encrypted */}
      {showLock && (
        <group position={[0, 1.45, 0.48]}>
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[0.38, 0.28, 0.06]} />
            <meshStandardMaterial color="#3b82f6" emissive="#60a5fa" emissiveIntensity={2.2} transparent opacity={0.92} roughness={0.1} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <torusGeometry args={[0.11, 0.035, 10, 24, Math.PI]} />
            <meshStandardMaterial color="#60a5fa" emissive="#60a5fa" emissiveIntensity={2.2} transparent opacity={0.92} roughness={0.1} metalness={0.5} />
          </mesh>
        </group>
      )}
      {highlighted && (
        <mesh position={[0, 1.15, -0.7]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.2, 0.1, 12, 80]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.8} transparent opacity={0.75} />
        </mesh>
      )}
    </group>
  );
}

/** TCP vehicle — can carry a normal or encrypted package */
function TcpVehicle({ highlighted, dimmed, theme, cargoType }: { highlighted: boolean; dimmed: boolean; theme: SceneTheme; cargoType: "none" | "request" | "response" }) {
  const p = PALETTE[theme].tcp;
  const intensity = highlighted ? 1.7 : dimmed ? 0.35 : 1;
  const cargoColor = cargoType !== "none" ? PALETTE[theme].pkg.body : null;
  const cargoLock = cargoType !== "none" ? PALETTE[theme].pkg.lock : null;

  return (
    <group scale={highlighted ? 1.25 : 1.15} rotation={[0.12, 0.32, 0]}>
      {/* Chassis */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.65, 1.05]} />
        <meshPhysicalMaterial color={p.body} emissive={p.cabin} emissiveIntensity={0.22 * intensity} metalness={0.68} roughness={0.18} clearcoat={0.3} clearcoatRoughness={0.25} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0.2, 0.45, 0]}>
        <boxGeometry args={[1.2, 0.4, 0.76]} />
        <meshPhysicalMaterial color={p.cabin} emissive={p.cabin} emissiveIntensity={highlighted ? 1.2 : 0.6} metalness={0.15} roughness={0.2} clearcoat={0.22} clearcoatRoughness={0.28} />
      </mesh>
      {/* Encrypted cargo */}
      {cargoColor && (
        <>
          <mesh position={[0, 0.58, 0]}>
            <boxGeometry args={[0.72, 0.48, 0.62]} />
            <meshPhysicalMaterial color={cargoColor} emissive={cargoLock!} emissiveIntensity={0.55 * intensity} metalness={0.18} roughness={0.16} clearcoat={0.18} clearcoatRoughness={0.3} />
          </mesh>
          {/* Lock indicator on cargo */}
          <mesh position={[0, 0.65, 0.35]}>
            <sphereGeometry args={[0.11, 16, 16]} />
            <meshStandardMaterial color={cargoLock!} emissive={cargoLock!} emissiveIntensity={2.2} />
          </mesh>
        </>
      )}
      {/* Front glow strip */}
      <mesh position={[0, 0.05, -0.55]}>
        <boxGeometry args={[1.9, 0.08, 0.16]} />
        <meshStandardMaterial color={p.glow} emissive={p.glow} emissiveIntensity={highlighted ? 1.75 : 1.1} metalness={0.96} roughness={0.12} />
      </mesh>
      {/* Rear strip */}
      <mesh position={[0, 0.15, 0.6]}>
        <boxGeometry args={[1.8, 0.18, 0.2]} />
        <meshStandardMaterial color={p.glow} emissive={p.glow} emissiveIntensity={highlighted ? 1.45 : 0.85} roughness={0.16} />
      </mesh>
      {/* Wheels */}
      {[-1.05, 1.05].map((x) => (
        <group key={x}>
          <mesh position={[x, -0.35, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.22, 24]} />
            <meshPhysicalMaterial color={p.wheel} metalness={0.7} roughness={0.16} clearcoat={0.1} />
          </mesh>
          <mesh position={[x, -0.35, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.22, 24]} />
            <meshPhysicalMaterial color={p.wheel} metalness={0.7} roughness={0.16} clearcoat={0.1} />
          </mesh>
        </group>
      ))}
      {highlighted && (
        <mesh position={[0, 0, -0.75]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.25, 0.08, 14, 80]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.8} transparent opacity={0.72} />
        </mesh>
      )}
    </group>
  );
}

/** TLS Certificate — a glowing card with golden seal */
function TlsCertificate({ highlighted, dimmed, theme }: { highlighted: boolean; dimmed: boolean; theme: SceneTheme }) {
  const p = PALETTE[theme].cert;
  const ref = useRef<Group>(null);
  const sealRef = useRef<Mesh>(null);
  const opacity = dimmed ? 0.4 : 1;

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.18;
    ref.current.position.y = 0 + Math.sin(state.clock.elapsedTime * 1.6) * 0.06;
    if (sealRef.current && "emissiveIntensity" in sealRef.current.material) {
      (sealRef.current.material as { emissiveIntensity: number }).emissiveIntensity =
        highlighted ? 3.8 : 1.4 + Math.sin(state.clock.elapsedTime * 4) * 0.4;
    }
  });

  return (
    <group ref={ref}>
      {/* Card body */}
      <mesh castShadow>
        <boxGeometry args={[1.55, 1.1, 0.08]} />
        <meshPhysicalMaterial color={p.body} emissive={p.body} emissiveIntensity={0.15} metalness={0.12} roughness={0.28} clearcoat={0.2} transparent opacity={opacity} />
      </mesh>
      {/* Card face panel */}
      <mesh position={[0, 0.06, 0.05]}>
        <boxGeometry args={[1.28, 0.82, 0.02]} />
        <meshStandardMaterial color={p.seal} emissive={p.seal} emissiveIntensity={0.15} transparent opacity={opacity * 0.45} />
      </mesh>
      {/* Golden seal */}
      <mesh ref={sealRef} position={[-0.36, -0.2, 0.06]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.06, 32]} />
        <meshStandardMaterial color={p.seal} emissive={p.seal} emissiveIntensity={1.4} metalness={0.8} roughness={0.08} />
      </mesh>
      {/* Seal ring */}
      <mesh position={[-0.36, -0.2, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.26, 0.028, 12, 48]} />
        <meshStandardMaterial color={p.seal} emissive={p.seal} emissiveIntensity={2.2} metalness={0.9} roughness={0.06} />
      </mesh>
      {/* Text lines */}
      <Text position={[0.1, 0.22, 0.07]} fontSize={0.1} color={p.text} anchorX="center" anchorY="middle">
        TLS CERTIFICATE
      </Text>
      <Text position={[0.1, 0.06, 0.07]} fontSize={0.068} color={p.text} anchorX="center" anchorY="middle">
        SHA-256 · RSA-2048
      </Text>
      <Text position={[0.1, -0.08, 0.07]} fontSize={0.06} color={p.text} anchorX="center" anchorY="middle">
        Issuer: Trusted CA
      </Text>
      {/* Highlight ring */}
      {highlighted && (
        <mesh position={[0, 0, -0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.5, 0.07, 12, 80]} />
          <meshStandardMaterial color={p.seal} emissive={p.seal} emissiveIntensity={2.0} transparent opacity={0.72} />
        </mesh>
      )}
    </group>
  );
}

/** Session Key — a glowing golden key shape */
function SessionKey({ highlighted, dimmed, theme }: { highlighted: boolean; dimmed: boolean; theme: SceneTheme }) {
  const p = PALETTE[theme].key;
  const ref = useRef<Group>(null);
  const opacity = dimmed ? 0.35 : 1;

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.z = state.clock.elapsedTime * 1.4;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 2.2) * 0.07;
  });

  return (
    <group ref={ref}>
      {/* Key bow (circular head) */}
      <mesh position={[0, 0.3, 0]}>
        <torusGeometry args={[0.28, 0.075, 14, 48]} />
        <meshStandardMaterial color={p.body} emissive={p.glow} emissiveIntensity={highlighted ? 3.2 : 2.0} metalness={0.85} roughness={0.08} transparent opacity={opacity} />
      </mesh>
      {/* Key shank */}
      <mesh position={[0, -0.08, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.09, 0.72, 0.09]} />
        <meshStandardMaterial color={p.body} emissive={p.glow} emissiveIntensity={highlighted ? 2.8 : 1.6} metalness={0.85} roughness={0.1} transparent opacity={opacity} />
      </mesh>
      {/* Teeth */}
      <mesh position={[0.12, -0.22, 0]}>
        <boxGeometry args={[0.16, 0.09, 0.09]} />
        <meshStandardMaterial color={p.body} emissive={p.glow} emissiveIntensity={1.8} metalness={0.85} roughness={0.1} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.12, -0.38, 0]}>
        <boxGeometry args={[0.12, 0.09, 0.09]} />
        <meshStandardMaterial color={p.body} emissive={p.glow} emissiveIntensity={1.8} metalness={0.85} roughness={0.1} transparent opacity={opacity} />
      </mesh>
      {/* Glow aura */}
      <mesh>
        <sphereGeometry args={[0.5, 24, 24]} />
        <meshStandardMaterial color={p.glow} transparent opacity={0.07 * (dimmed ? 0.3 : 1)} roughness={1} />
      </mesh>
    </group>
  );
}

/** Encrypted HTTP Package */
function EncryptedPackage({ highlighted, dimmed, theme, variant }: { highlighted: boolean; dimmed: boolean; theme: SceneTheme; variant: "request" | "response" }) {
  const p = PALETTE[theme].pkg;
  const glow = highlighted ? 2.2 : dimmed ? 0.28 : 1.2;
  const label = variant === "request" ? "HTTPS" : "RESP";

  return (
    <group rotation={[0.22, 0.22, -0.12]} scale={highlighted ? 1.25 : 1.15}>
      {/* Main box */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.45, 1.1, 0.9]} />
        <meshPhysicalMaterial color={p.body} emissive={p.body} emissiveIntensity={glow * 0.5} metalness={0.35} roughness={0.16} clearcoat={0.2} clearcoatRoughness={0.3} />
      </mesh>
      {/* Face panel */}
      <mesh position={[0, 0.12, 0.48]}>
        <boxGeometry args={[1.18, 0.76, 0.03]} />
        <meshPhysicalMaterial color={p.panel} emissive={p.panel} emissiveIntensity={0.38} metalness={0.05} roughness={0.14} clearcoat={0.1} />
      </mesh>
      {/* Lock icon sphere */}
      <mesh position={[0, 0.2, 0.56]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial color={p.lock} emissive={p.lock} emissiveIntensity={glow * 0.9} />
      </mesh>
      {/* Label */}
      <Text position={[0, -0.04, 0.56]} fontSize={0.12} color="#0f172a" anchorX="center" anchorY="middle">
        {label}
      </Text>
      <Text position={[0, -0.22, 0.56]} fontSize={0.08} color="#0f172a" anchorX="center" anchorY="middle">
        Encrypted
      </Text>
      {/* Highlight ring */}
      {highlighted && (
        <mesh position={[0, 0, -0.56]}>
          <boxGeometry args={[1.7, 1.4, 0.1]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.35} transparent opacity={0.22} />
        </mesh>
      )}
    </group>
  );
}

/** Encryption Shield — surrounds the transport lane when active */
function EncryptionShield({ visible, theme }: { visible: boolean; theme: SceneTheme }) {
  const p = PALETTE[theme].shield;
  const ref = useRef<Group>(null);
  const opacity = useRef(0);

  useFrame((_, delta) => {
    if (!ref.current) return;
    opacity.current = MathUtils.lerp(opacity.current, visible ? 1 : 0, delta * 3);
    ref.current.visible = opacity.current > 0.01;
    const meshes = ref.current.children;
    meshes.forEach((child) => {
      const mesh = child as Mesh;
      if (mesh.material && "opacity" in mesh.material) {
        (mesh.material as { opacity: number }).opacity =
          mesh.userData.baseOpacity * opacity.current;
      }
    });
  });

  return (
    <group ref={ref}>
      {/* Top ring */}
      <mesh position={[0, 1.15, 0]} rotation={[0, 0, 0]} userData={{ baseOpacity: 0.55 }}>
        <torusGeometry args={[6.2, 0.055, 14, 120]} />
        <meshStandardMaterial color={p.ring} emissive={p.ring} emissiveIntensity={1.8} transparent opacity={0.55} />
      </mesh>
      {/* Bottom ring */}
      <mesh position={[0, 0.35, 0]} rotation={[0, 0, 0]} userData={{ baseOpacity: 0.4 }}>
        <torusGeometry args={[6.2, 0.038, 14, 120]} />
        <meshStandardMaterial color={p.ring} emissive={p.ring} emissiveIntensity={1.4} transparent opacity={0.4} />
      </mesh>
      {/* Side pillars */}
      {[-5.8, 5.8].map((x) => (
        <mesh key={x} position={[x, 0.8, 0]} userData={{ baseOpacity: 0.38 }}>
          <cylinderGeometry args={[0.055, 0.055, 1.1, 16]} />
          <meshStandardMaterial color={p.ring} emissive={p.ring} emissiveIntensity={1.6} transparent opacity={0.38} />
        </mesh>
      ))}
      {/* Floor glow strip */}
      <mesh position={[0, -1.08, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ baseOpacity: 0.22 }}>
        <planeGeometry args={[12, 2.6]} />
        <meshStandardMaterial color={p.fill} emissive={p.ring} emissiveIntensity={0.6} transparent opacity={0.22} side={2} />
      </mesh>
    </group>
  );
}

/** Small "handshake packet" flying between client and server for hello messages */
function HandshakePacket({ position, color }: { position: [number, number, number]; color: string }) {
  const ref = useRef<Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x = state.clock.elapsedTime * 2.2;
      ref.current.rotation.z = state.clock.elapsedTime * 1.4;
    }
  });
  return (
    <mesh ref={ref} position={position}>
      <octahedronGeometry args={[0.22, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.0} transparent opacity={0.9} />
    </mesh>
  );
}

// ─────────────────────────────────────────────
// Scene Content
// ─────────────────────────────────────────────

function SceneContent({
  isPlaying,
  autoRotate,
  theme,
  resetSignal,
  onStepChange,
}: {
  isPlaying: boolean;
  autoRotate: boolean;
  theme: SceneTheme;
  resetSignal: number;
  onStepChange?: (step: number) => void;
}) {
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const vehicleRef = useRef<Group>(null);
  const requestRef = useRef<Group>(null);
  const responseRef = useRef<Group>(null);
  const certRef = useRef<Group>(null);
  const keyLeftRef = useRef<Group>(null);
  const keyRightRef = useRef<Group>(null);
  const helloRef = useRef<Group>(null);

  const [hoveredObject, setHoveredObject] = useState<HoveredObject>(null);
  const [animPhase, setAnimPhase] = useState<AnimationPhase>(0);
  const lastPhaseRef = useRef<AnimationPhase>(0);
  const lastStepRef = useRef(0);

  const clientX = -5.2;
  const serverX = 5.2;
  const midX = 0;

  const palette = PALETTE[theme];

  // ── main animation loop ──────────────────────────────
  useFrame((state) => {
    if (!isPlaying) return;

    const { phase, progress } = getPhaseInfo(state.clock.elapsedTime);

    if (phase !== lastPhaseRef.current) {
      lastPhaseRef.current = phase;
      setAnimPhase(phase);
      if (phase !== lastStepRef.current) {
        lastStepRef.current = phase;
        onStepChange?.(phase);
      }
    }

    const eased = easeInOut(progress);

    // ─ Vehicle ─
    const vehicleY = 1.05 + Math.sin(state.clock.elapsedTime * 2.8) * 0.04;
    let vehicleX = clientX + 0.8;
    let vehicleRotY = 0.08;
    let vehicleVisible = false;
    // ─ Request ─
    let reqVisible = false;
    let reqX = clientX + 1.6;

    // ─ Response ─
    let resVisible = false;
    let resX = serverX - 1.6;

    // ─ Certificate ─
    let certVisible = false;
    let certX = midX;
    let certY = 1.5;

    // ─ Key left / right ─
    let keyLVisible = false;
    let keyRVisible = false;
    let keyLX = midX;
    let keyRX = midX;

    // ─ Hello packet ─
    let helloVisible = false;
    let helloX = midX;

    switch (phase) {
      case 0: // TCP established — idle at client side
        reqVisible = true;
        reqX = clientX + 1.8;
        break;

      case 1: // Client Hello — small packet goes right from client
        helloVisible = true;
        helloX = MathUtils.lerp(clientX + 2, serverX - 2, eased);
        reqVisible = true;
        reqX = clientX + 1.8;
        break;

      case 2: // Server Hello + Certificate — cert floats from server toward center
        certVisible = true;
        certX = MathUtils.lerp(serverX - 1.5, midX, eased);
        certY = 2.0;
        helloVisible = true;
        helloX = serverX - 1.8;
        reqVisible = true;
        reqX = clientX + 1.8;
        break;

      case 3: // Certificate verification — cert stays center, pulses
        certVisible = true;
        certX = midX;
        certY = 2.0 + Math.sin(lastPhaseRef.current) * 0.05;
        reqVisible = true;
        reqX = clientX + 1.8;
        break;

      case 4: // Session key exchange — two keys fly out from center
        keyLVisible = true;
        keyRVisible = true;
        keyLX = MathUtils.lerp(midX, clientX + 1.5, eased);
        keyRX = MathUtils.lerp(midX, serverX - 1.5, eased);
        certVisible = eased < 0.6; // cert fades out
        certX = midX;
        certY = 2.0;
        reqVisible = true;
        reqX = clientX + 1.8;
        break;

      case 5: // Lane secured
        reqVisible = true;
        reqX = clientX + 1.8;
        break;

      case 6: // HTTPS Request travels — vehicle goes client → server
        vehicleVisible = true;
        vehicleX = MathUtils.lerp(clientX + 0.8, serverX - 1.6, eased);
        vehicleRotY = 0.08;
        reqVisible = true;
        reqX = vehicleX;
        break;

      case 7: // Server decrypts + processes
        vehicleVisible = true;
        vehicleX = serverX - 1.6;
        vehicleRotY = -0.08;
        reqVisible = false;
        resVisible = true;
        resX = serverX - 1.8;
        break;

      case 8: // Encrypted response returns — vehicle goes server → client
        vehicleVisible = true;
        vehicleX = MathUtils.lerp(serverX - 1.6, clientX + 0.8, eased);
        vehicleRotY = -0.08;
        resVisible = true;
        resX = vehicleX;
        break;

      case 9: // Client decrypts, secure complete
        resVisible = true;
        resX = clientX + 1.8;
        break;

      default:
        break;
    }

    // Apply to refs
    if (vehicleRef.current) {
      vehicleRef.current.visible = vehicleVisible;
      vehicleRef.current.position.set(vehicleX, vehicleY, 0.28);
      vehicleRef.current.rotation.y = MathUtils.lerp(vehicleRef.current.rotation.y, vehicleRotY, 0.1);
    }

    if (requestRef.current) {
      requestRef.current.visible = reqVisible;
      if (reqVisible) requestRef.current.position.set(reqX, 1.2, 0.5);
    }

    if (responseRef.current) {
      responseRef.current.visible = resVisible;
      if (resVisible) responseRef.current.position.set(resX, 1.2, 0.5);
    }

    if (certRef.current) {
      certRef.current.visible = certVisible;
      if (certVisible) certRef.current.position.set(certX, certY, 0.5);
    }

    if (keyLeftRef.current) {
      keyLeftRef.current.visible = keyLVisible;
      if (keyLVisible) keyLeftRef.current.position.set(keyLX, 1.6, 0.3);
    }

    if (keyRightRef.current) {
      keyRightRef.current.visible = keyRVisible;
      if (keyRVisible) keyRightRef.current.position.set(keyRX, 1.6, 0.3);
    }

    if (helloRef.current) {
      helloRef.current.visible = helloVisible;
      if (helloVisible) helloRef.current.position.set(helloX, 1.5, 0.3);
    }
  });

  // Reset orbit on replay
  useEffect(() => {
    if (orbitRef.current) {
      orbitRef.current.reset();
      orbitRef.current.target.set(0, 1.1, 0);
      orbitRef.current.update();
      orbitRef.current.minDistance = 10;
      orbitRef.current.maxDistance = 28;
      orbitRef.current.minPolarAngle = Math.PI / 3.6;
      orbitRef.current.maxPolarAngle = Math.PI / 1.9;
      orbitRef.current.maxAzimuthAngle = Math.PI / 3;
      orbitRef.current.minAzimuthAngle = -Math.PI / 3;
      orbitRef.current.enableDamping = true;
    }
  }, [resetSignal]);

  useEffect(() => {
    if (!orbitRef.current) return;
    orbitRef.current.autoRotate = autoRotate;
    orbitRef.current.autoRotateSpeed = 0.7;
  }, [autoRotate]);

  const isDimmed = Boolean(hoveredObject);
  const encryptedPhases: AnimationPhase[] = [5, 6, 7, 8, 9];
  const isEncrypted = encryptedPhases.includes(animPhase);
  const clientHighlighted = hoveredObject === "client" || (!hoveredObject && (animPhase === 0 || animPhase === 9));
  const serverHighlighted = hoveredObject === "server" || (!hoveredObject && (animPhase === 7 || animPhase === 8));
  const certHighlighted = hoveredObject === "certificate" || (!hoveredObject && (animPhase === 2 || animPhase === 3));
  const keyHighlighted = hoveredObject === "sessionkey" || (!hoveredObject && animPhase === 4);
  const tcpHighlighted = hoveredObject === "tcp" || (!hoveredObject && (animPhase === 6 || animPhase === 8));
  const reqHighlighted = hoveredObject === "request" || (!hoveredObject && (animPhase === 6 || animPhase === 9));
  const responseHighlighted = hoveredObject === "response" || (!hoveredObject && (animPhase === 8 || animPhase === 9));

  const laneLength = Math.abs(serverX - clientX) + 1.2;

  // Lane base color blends to secure blue on encrypted phases
  const laneBaseColor = isEncrypted ? palette.lane.secure : palette.lane.base;
  const laneAccentColor = isEncrypted ? palette.shield.ring : palette.lane.accent;

  return (
    <group>
      {/* ── Floor + Lane ── */}
      <group position={[0, -1.1, 0]}>
        {/* Floor base */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[laneLength * 1.08, 6]} />
          <meshStandardMaterial color={palette.floor.base} roughness={0.48} metalness={0.22} emissive={palette.floor.accent} emissiveIntensity={0.04} />
        </mesh>
        {/* Lane surface */}
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[laneLength * 0.96, 2.4]} />
          <meshStandardMaterial color={laneBaseColor} emissive={laneBaseColor} emissiveIntensity={isEncrypted ? 0.22 : 0.16} roughness={0.28} metalness={0.15} transparent opacity={0.95} />
        </mesh>
        {/* Center glow strip */}
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[laneLength * 0.72, 0.18]} />
          <meshStandardMaterial color={isEncrypted ? laneAccentColor : palette.lane.glow} emissive={isEncrypted ? laneAccentColor : palette.lane.glow} emissiveIntensity={isEncrypted ? 0.9 : 0.68} transparent opacity={0.28} />
        </mesh>
        {/* Side rails */}
        {[1.12, -1.12].map((z) => (
          <mesh key={z} position={[0, 0.025, z]}>
            <boxGeometry args={[laneLength * 0.92, 0.04, 0.06]} />
            <meshStandardMaterial color={laneAccentColor} emissive={laneAccentColor} emissiveIntensity={isEncrypted ? 0.55 : 0.25} transparent opacity={0.6} roughness={0.35} metalness={0.2} />
          </mesh>
        ))}
        {/* Dashes */}
        {[...Array(9)].map((_, i) => (
          <mesh key={i} position={[(i - 4) * 1.3, 0.03, 0]}>
            <boxGeometry args={[0.5, 0.02, 0.06]} />
            <meshStandardMaterial color={laneBaseColor} emissive={isEncrypted ? laneAccentColor : palette.lane.glow} emissiveIntensity={isEncrypted ? 0.55 : 0.35} transparent opacity={0.7} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* ── Encryption Shield ── */}
      <EncryptionShield visible={isEncrypted} theme={theme} />
      <SceneLabel
        text="SECURE CONNECTION ESTABLISHED"
        position={[0, 3.05, 0]}
        active={animPhase === 9}
        visible={animPhase === 9}
        color="#60a5fa"
      />

      {/* ── Client ── */}
      <group position={[clientX, 0.15, 0]}>
        <HoverCard
          title="Client"
          purpose="Starts secure HTTPS communication."
          description="The browser or application initiates the connection and performs the TLS handshake before sending any data."
          position={[0, 0, 0]}
          icon={<span>◉</span>}
          hovered={hoveredObject === "client"}
          onHover={() => setHoveredObject("client")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={3.2}
        >
          <ClientComputer highlighted={clientHighlighted} dimmed={isDimmed && hoveredObject !== "client"} theme={theme} />
        </HoverCard>
        <SceneLabel text="CLIENT" position={[0, 1.65, 0]} active={hoveredObject === "client" || clientHighlighted} color={isEncrypted ? "#60a5fa" : undefined} />
      </group>

      {/* ── Server ── */}
      <group position={[serverX, 0.15, 0]}>
        <HoverCard
          title="Server"
          purpose="Decrypts, processes, and encrypts responses."
          description="The server proves its identity via a TLS Certificate, then decrypts incoming requests and encrypts its responses using the shared session key."
          position={[0, 0, 0]}
          icon={<span>◌</span>}
          hovered={hoveredObject === "server"}
          onHover={() => setHoveredObject("server")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={3.6}
        >
          <ServerComputer highlighted={serverHighlighted} dimmed={isDimmed && hoveredObject !== "server"} theme={theme} showLock={animPhase === 7 || animPhase === 8} />
        </HoverCard>
        <SceneLabel text="SERVER" position={[0, 1.9, 0]} active={hoveredObject === "server" || serverHighlighted} color={isEncrypted ? "#60a5fa" : undefined} />
      </group>

      {/* ── TCP Vehicle ── */}
      <group ref={vehicleRef}>
        <HoverCard
          title="TCP"
          purpose="Reliable transport protocol."
          description="TCP guarantees ordered, error-checked delivery of every packet — including the encrypted HTTPS payload — between client and server."
          position={[0, 0, 0]}
          icon={<span>⇄</span>}
          hovered={hoveredObject === "tcp"}
          onHover={() => setHoveredObject("tcp")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={2.8}
        >
          <TcpVehicle
            highlighted={tcpHighlighted}
            dimmed={isDimmed && hoveredObject !== "tcp"}
            theme={theme}
            cargoType={animPhase === 6 ? "request" : animPhase === 8 ? "response" : "none"}
          />
        </HoverCard>
        <SceneLabel
          text="TCP"
          position={[0, 1.5, 0]}
          active={hoveredObject === "tcp" || tcpHighlighted}
          color={isEncrypted ? "#60a5fa" : undefined}
        />
      </group>

      {/* ── HTTPS Request Package ── */}
      <group ref={requestRef}>
        <HoverCard
          title="HTTPS Request"
          purpose="Encrypted version of an HTTP request."
          description="The HTTP request (method, headers, body) is encrypted using the session key before being handed to TCP for transport."
          position={[0, 0, 0]}
          icon={<span>⬢</span>}
          hovered={hoveredObject === "request"}
          onHover={() => setHoveredObject("request")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={2.4}
        >
          <EncryptedPackage highlighted={reqHighlighted} dimmed={isDimmed && hoveredObject !== "request"} theme={theme} variant="request" />
        </HoverCard>
        <SceneLabel text="HTTPS REQUEST" position={[0, 1.38, 0]} active={hoveredObject === "request" || reqHighlighted} color="#60a5fa" />
      </group>

      {/* ── HTTPS Response Package ── */}
      <group ref={responseRef}>
        <HoverCard
          title="HTTPS Response"
          purpose="Encrypted server response."
          description="The server's HTTP response is encrypted with the session key and delivered back to the client via TCP."
          position={[0, 0, 0]}
          icon={<span>⬡</span>}
          hovered={hoveredObject === "response"}
          onHover={() => setHoveredObject("response")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={2.4}
        >
          <EncryptedPackage highlighted={responseHighlighted} dimmed={isDimmed && hoveredObject !== "response"} theme={theme} variant="response" />
        </HoverCard>
        <SceneLabel text="HTTPS RESPONSE" position={[0, 1.38, 0]} active={hoveredObject === "response" || responseHighlighted} color="#60a5fa" />
      </group>

      {/* ── TLS Certificate ── */}
      <group ref={certRef}>
        <HoverCard
          title="TLS Certificate"
          purpose="Proves the server's identity."
          description="The Certificate is issued by a trusted Certificate Authority (CA). The client verifies it to ensure it's talking to the genuine server — preventing man-in-the-middle attacks."
          position={[0, 0, 0]}
          icon={<span>🔏</span>}
          hovered={hoveredObject === "certificate"}
          onHover={() => setHoveredObject("certificate")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={2.6}
        >
          <TlsCertificate highlighted={certHighlighted} dimmed={isDimmed && hoveredObject !== "certificate"} theme={theme} />
        </HoverCard>
        <SceneLabel text="TLS CERTIFICATE" position={[0, 1.32, 0]} active={hoveredObject === "certificate" || certHighlighted} color="#f59e0b" />
      </group>

      {/* ── Session Key (left — to client) ── */}
      <group ref={keyLeftRef}>
        <HoverCard
          title="Session Key"
          purpose="Shared secret used to encrypt communication."
          description="A symmetric session key is generated during the TLS handshake. Both sides receive a copy and use it to encrypt/decrypt all subsequent data — fast and secure."
          position={[0, 0, 0]}
          icon={<span>🗝</span>}
          hovered={hoveredObject === "sessionkey"}
          onHover={() => setHoveredObject("sessionkey")}
          onLeave={() => setHoveredObject(null)}
          tooltipY={2.4}
        >
          <SessionKey highlighted={keyHighlighted} dimmed={isDimmed && hoveredObject !== "sessionkey"} theme={theme} />
        </HoverCard>
        <SceneLabel text="SESSION KEY" position={[0, 1.25, 0]} active={hoveredObject === "sessionkey" || keyHighlighted} color="#f59e0b" />
      </group>

      {/* ── Session Key (right — to server) ── */}
      <group ref={keyRightRef}>
        <SessionKey highlighted={keyHighlighted} dimmed={isDimmed && hoveredObject !== "sessionkey"} theme={theme} />
        <SceneLabel text="SESSION KEY" position={[0, 1.25, 0]} active={hoveredObject === "sessionkey" || keyHighlighted} color="#f59e0b" />
      </group>

      {/* ── Client Hello / Server Hello packet ── */}
      <group ref={helloRef}>
        <HandshakePacket position={[0, 0, 0]} color={animPhase === 1 ? "#ff7a00" : "#3b82f6"} />
      </group>

      {/* ── Lights ── */}
      <hemisphereLight args={[palette.lighting.hemiSky, palette.lighting.hemiGround, isDimmed ? palette.lighting.ambient * 0.55 : palette.lighting.ambient]} />
      <pointLight position={[-5, 3, 4]} intensity={isDimmed ? 5 : 14} color={palette.lighting.pointA} />
      <pointLight position={[5, 4, 4]} intensity={isDimmed ? 4.2 : isEncrypted ? 16 : 11} color={isEncrypted ? "#60a5fa" : palette.lighting.pointB} />
      <ambientLight intensity={isDimmed ? palette.lighting.ambient * 0.5 : palette.lighting.ambient} />
      <directionalLight position={[5, 7, 6]} intensity={isDimmed ? 0.7 : theme === "dark" ? 1.2 : 1.1} color={palette.lighting.dir} />

      <OrbitControls ref={orbitRef} enablePan enableZoom enableRotate minDistance={7} maxDistance={18} minPolarAngle={Math.PI / 2.8} maxPolarAngle={Math.PI / 1.8} />
    </group>
  );
}

// ─────────────────────────────────────────────
// Exported Scene
// ─────────────────────────────────────────────

export function HttpsScene({
  isPlaying = true,
  autoRotate = false,
  resetSignal = 0,
  theme = "dark",
}: {
  isPlaying?: boolean;
  autoRotate?: boolean;
  resetSignal?: number;
  theme?: SceneTheme;
}) {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div className="w-full overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--panel-strong)] shadow-[0_20px_70px_rgba(15,23,42,0.18)]">
      <div className="h-[620px] w-full" style={{ backgroundColor: PALETTE[theme].background }}>
        <Canvas
          key={theme}
          gl={{ antialias: true, alpha: false }}
          camera={{ position: [0, 3.2, 20], fov: 34 }}
          onCreated={({ gl }) => gl.setClearColor(PALETTE[theme].background, 1)}
          style={{ backgroundColor: PALETTE[theme].background }}
        >
          <SceneContent
            isPlaying={isPlaying}
            autoRotate={autoRotate}
            theme={theme}
            resetSignal={resetSignal}
            onStepChange={setActiveStep}
          />
        </Canvas>
      </div>

      {/* Timeline strip */}
      <div className="border-t border-[var(--border)] bg-[var(--panel)] px-3 py-1.5">
        <div className="mb-1 flex items-center justify-between gap-3 text-[9px] uppercase tracking-[0.22em] text-[var(--text-soft)]">
          <span>TLS Timeline</span>
          <span className="text-[var(--text)]">{activeStep + 1} / {TIMELINE_STEPS.length}</span>
        </div>
        <div className="grid gap-1 grid-cols-5 xl:grid-cols-10">
          {TIMELINE_STEPS.map((step, i) => (
            <div
              key={step.label}
              className={`rounded-lg border px-1.5 py-1 text-[9.5px] transition ${
                i === activeStep
                  ? "border-[#3b82f6] bg-[rgba(59,130,246,0.12)] text-[#60a5fa] shadow-[0_4px_14px_rgba(59,130,246,0.14)]"
                  : "border-transparent bg-[var(--panel-soft)] text-[var(--text-soft)]"
              }`}
            >
              <p className="font-semibold leading-tight">{i + 1}. {step.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
