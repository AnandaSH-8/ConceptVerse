import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import type { NetworkStep } from "@/data/network-steps";
import { Block, Envelope } from "./http-models";

const orange = "#ef7724";
const blue = "#3088e8";
const green = "#189d81";

function Packet({ step, second, returning }: {
  step: NetworkStep;
  second: boolean;
  returning: boolean;
}) {
  const { model, motion } = step;
  if (model === "envelope") return <Envelope response={returning} locked={false} />;

  const color = returning ? green : orange;
  if (model === "control") {
    return (
      <group>
        <Block at={[0, 0, 0]} size={[1.24, 0.85, 0.34]} radius={0.12} color={color} />
        <group rotation={[0, 0, returning ? Math.PI : 0]}>
          <Block at={[-0.04, 0, 0.18]} size={[0.75, 0.09, 0.04]} color="white" lit />
          {[-1, 1].map(side => (
            <group key={side} position={[0.22, side * 0.12, 0.18]} rotation={[0, 0, -side * 0.76]}>
              <Block at={[0, 0, 0]} size={[0.39, 0.09, 0.04]} color="white" lit />
            </group>
          ))}
        </group>
      </group>
    );
  }

  const datagram = model === "datagram";
  const update = second || motion === "keep" ? 2 : 1;
  const dots = datagram && motion !== "drop" ? update : 3;
  const fill = datagram ? (update === 2 ? blue : orange) : blue;
  return (
    <group>
      <Block at={[0, 0, 0]} size={[1.28, 0.8, 0.44]} radius={0.14} color={model === "chat" ? color : fill} />
      {model === "chat" && (
        <group position={[returning ? 0.36 : -0.36, -0.32, 0]} rotation={[0, 0, Math.PI / 4]}>
          <Block at={[0, 0, 0]} size={[0.38, 0.38, 0.24]} color={color} />
        </group>
      )}
      {Array.from({ length: dots }, (_, i) => (
        <mesh key={i} position={[(i - (dots - 1) / 2) * 0.32, 0, 0.22]}>
          <sphereGeometry args={[0.095, 16, 12]} />
          <meshBasicMaterial color="white" />
        </mesh>
      ))}
    </group>
  );
}

function Flight({ step, elapsed, second = false }: {
  step: NetworkStep;
  elapsed: RefObject<number>;
  second?: boolean;
}) {
  const packet = useRef<Group>(null);
  const loss = useRef<Group>(null);
  const { motion } = step;
  const returning = motion === "return" || (motion === "close" && !second);
  const direction = returning ? -1 : 1;

  useFrame(() => {
    if (!packet.current) return;
    const time = elapsed.current;
    const group = packet.current;
    let start = 0.3;
    let end = 4.7;
    let height = 0.42;
    let arc = 0.42;
    if (motion === "pair") {
      start = second ? 1.95 : 0.2;
      end = second ? 4.95 : 3.2;
    } else if (motion === "overtake") {
      start = second ? 1.05 : 0.2;
      end = second ? 3.3 : 4.85;
      height = second ? 0.08 : 1.08;
      arc = 0.08;
    } else if (motion === "close") {
      start = second ? 2.8 : 0.25;
      end = second ? 5 : 2.45;
    }

    const progress = MathUtils.smoothstep(time, start, end);
    let x = direction * MathUtils.lerp(-1.96, 1.96, progress);
    if (motion === "prepare") x = -1.96;
    if (motion === "keep") x = 1.96;
    if (motion === "drop") x = Math.min(x, 0);
    group.position.set(x, height + arc * Math.sin(progress * Math.PI), 0);
    const scaleIn = second ? MathUtils.smoothstep(time, start - 0.28, start) : 1;
    let scaleOut = 1;
    if (!second && (motion === "pair" || motion === "close")) {
      scaleOut = 1 - MathUtils.smoothstep(time, end, end + 0.32);
    }
    if (motion === "drop" && loss.current) {
      scaleOut = 1 - MathUtils.smoothstep(time, 2.5, 2.85);
      loss.current.scale.setScalar(1 - scaleOut);
    }
    group.scale.setScalar(scaleIn * scaleOut);
    group.visible = scaleIn * scaleOut > 0.01;
  });

  return (
    <>
      <group ref={packet}>
        <Packet step={step} second={second} returning={returning} />
      </group>
      {motion === "drop" && (
        <group ref={loss} position={[0, 0.84, 0]} scale={0}>
          {[-1, 1].map(side => (
            <group key={side} rotation={[0, 0, side * Math.PI / 4]}>
              <Block at={[0, 0, 0]} size={[1.28, 0.21, 0.22]} color="#f34c54" lit />
            </group>
          ))}
        </group>
      )}
    </>
  );
}

export function NetworkMessage({ step, elapsed }: {
  step: NetworkStep;
  elapsed: RefObject<number>;
}) {
  const twoPackets = ["pair", "overtake", "close"].includes(step.motion);
  return (
    <>
      <Flight step={step} elapsed={elapsed} />
      {twoPackets && <Flight step={step} elapsed={elapsed} second />}
    </>
  );
}
