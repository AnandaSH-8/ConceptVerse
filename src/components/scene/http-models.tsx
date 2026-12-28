import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import { MathUtils, type Group } from "three";

type Point = [number, number, number];

const navy = "#182b47";
const alloy = "#94b1d3";
const mint = "#40edbf";
const orange = "#ff962e";

export function Block({ at, size, color, radius = 0.04, lit = false }: {
  at: Point;
  size: Point;
  color: string;
  radius?: number;
  lit?: boolean;
}) {
  const material = lit
    ? <meshBasicMaterial color={color} />
    : <meshStandardMaterial color={color} metalness={0.18} roughness={0.44} />;

  if (!radius) {
    return <mesh position={at}><boxGeometry args={size} />{material}</mesh>;
  }
  return (
    <RoundedBox position={at} args={size} radius={radius} smoothness={2}>
      {material}
    </RoundedBox>
  );
}

function Light({ at, color, radius = 0.048 }: { at: Point; color: string; radius?: number }) {
  return (
    <mesh position={at}>
      <sphereGeometry args={[radius, 12, 8]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

export function Stand({ highlighted, dimmed, children }: {
  highlighted: boolean;
  dimmed: boolean;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const target = dimmed ? 0.92 : highlighted ? 1.04 : 1;
    group.current.scale.setScalar(MathUtils.damp(group.current.scale.x, target, 7, delta));
  });

  return (
    <group ref={group}>
      <mesh position={[0, -1.38, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.78, 1]}>
        <circleGeometry args={[1.86, 48]} />
        <meshBasicMaterial transparent opacity={0.16} color="#030918" />
      </mesh>
      <Block at={[0,-1.22,0]} size={[3.45,0.26,2.55]} radius={0.12} color="#355179" />
      <Block at={[0,-1.26,0]} size={[3.47,0.065,2.57]} color={highlighted ? orange : "#638ec8"} lit />
      {children}
    </group>
  );
}

export function Computer({ loaded, secure }: { loaded: boolean; secure: boolean }) {
  const accent = secure ? mint : orange;
  return (
    <group rotation={[0,0.22,0]}>
      <Block at={[0,-1,0]} size={[1.45,0.14,0.83]} color={alloy} />
      <Block at={[0,-0.68,-0.1]} size={[0.58,0.74,0.26]} color={alloy} />
      <Block at={[0,0.43,0]} size={[3.18,2.04,0.3]} radius={0.14} color={alloy} />
      <Block at={[0,0.47,0.12]} size={[3.11,1.88,0.13]} radius={0.06} color={navy} />
      <Block at={[0,0.47,0.19]} size={[2.92,1.67,0.015]} radius={0} color="#112543" lit />
      {/* Browser chrome and address field */}
      <Block at={[0,1.13,0.21]} size={[2.92,0.35,0.02]} radius={0} color="#415e86" lit />
      {[orange, "#ffd06b", mint].map((color,i) => (
        <Light key={color} at={[-1.28 + i * 0.16,1.13,0.24]} color={color} />
      ))}
      <Block at={[0.28,1.13,0.23]} size={[1.9,0.14,0.05]} color="#c4dcf6" lit />
      <Light at={[-0.55,1.13,0.27]} color={secure ? "#047a64" : "#476990"} />
      {loaded ? (
        <>
          <Block at={[-0.76,0.3,0.23]} size={[1.02,0.87,0.05]} color={accent} lit />
          {[1.32,1.07,1.21,0.78].map((width,i) => (
            <Block key={i} at={[width / 2 - 0.07,0.63 - i * 0.21,0.23]} size={[width,0.1,0.05]} color={i ? "#80a4cb" : "#e5f4ff"} lit />
          ))}
        </>
      ) : (
        <group position={[0,0.26,0.24]}>
          <mesh><torusGeometry args={[0.43,0.04,8,48]} /><meshBasicMaterial color={accent} /></mesh>
          <mesh scale={[0.48,1,1]}><torusGeometry args={[0.43,0.034,8,48]} /><meshBasicMaterial color={accent} /></mesh>
          <Block at={[0,0,0]} size={[0.86,0.06,0.04]} color={accent} lit />
        </group>
      )}
      <Block at={[0,-1,0.87]} size={[2.14,0.1,0.56]} color={alloy} />
      {[0,1,2].map(row => Array.from({length: 10}, (_, col) => (
        <Block key={col} at={[(col-4.5)*0.204,-0.936,0.71+row*0.16]} size={[0.17,0.035,0.115]} radius={0} color={navy} />
      )))}
    </group>
  );
}

export function ServerRack({ busy, accent = "#7ab8ff" }: { busy: boolean; accent?: string }) {
  return (
    <group rotation={[0,-0.31,0]}>
      {[0,1,2].map(i => (
        <group key={i} position={[0,-0.66+i*0.83,0]}>
          <Block at={[0,0,0]} size={[2.52,0.77,1.92]} radius={0.11} color={alloy} />
          <Block at={[0,0,0.95]} size={[2.35,0.6,0.11]} color={navy} />
          <Block at={[-0.75,0,1.01]} size={[0.54,0.34,0.035]} color="#3a5272" />
          <Block at={[-0.75,0,1.04]} size={[0.32,0.065,0.02]} color={busy ? orange : accent} lit />
          {Array.from({length: 6}, (_, j) => (
            <Block key={j} at={[-0.29+j*0.123,0,1.01]} size={[0.055,0.29,0.025]} radius={0} color="#6783a7" />
          ))}
          <Light at={[0.69,0,1.04]} color={busy ? orange : accent} radius={0.065} />
          <Light at={[0.93,0,1.04]} color={mint} radius={0.065} />
        </group>
      ))}
    </group>
  );
}

export function Envelope({ response, locked }: { response: boolean; locked: boolean }) {
  const color = response ? "#159e85" : "#ed7022";
  return (
    <group>
      <Block at={[0,0,0]} size={[1.36,0.92,0.35]} radius={0.11} color={color} />
      {[-1,1].map(side => (
        <group key={side} position={[0.3*side,0.19,0.18]} rotation={[0,0,side*0.55]}>
          <Block at={[0,0,0]} size={[0.76,0.065,0.035]} color="#fff7e8" lit />
        </group>
      ))}
      {locked && <group position={[0,-0.06,0.33]} scale={0.6}><Padlock /></group>}
    </group>
  );
}

export function Padlock() {
  return (
    <group>
      <mesh position={[0,0.24,0]}>
        <torusGeometry args={[0.33,0.095,12,32,Math.PI]} />
        <meshStandardMaterial color="#e6f4ff" metalness={0.25} />
      </mesh>
      <Block at={[0,-0.12,0]} size={[1,0.76,0.39]} radius={0.12} color="#ffc049" />
      <Light at={[0,-0.05,0.18]} color={navy} radius={0.11} />
      <Block at={[0,-0.18,0.2]} size={[0.1,0.22,0.03]} color={navy} lit />
    </group>
  );
}

export function Certificate({ verified }: { verified: boolean }) {
  return (
    <group>
      <Block at={[0,0,0]} size={[1.16,1.4,0.13]} color="#e6f4ff" />
      {[0.78,0.58,0.7].map((width,i) => (
        <Block key={i} at={[-0.39+width/2,0.43-i*0.19,0.08]} size={[width,0.07,0.03]} color={navy} />
      ))}
      <mesh position={[0.2,-0.31,0.12]} rotation={[Math.PI/2,0,0]}>
        <cylinderGeometry args={[0.26,0.26,0.1,32]} />
        <meshStandardMaterial color={verified ? "#0a986d" : orange} />
      </mesh>
      {verified && <group position={[0.2,-0.31,0.2]}>
        <group rotation={[0,0,-0.75]} position={[-0.09,-0.04,0]}><Block at={[0,0,0]} size={[0.17,0.05,0.03]} color="white" lit /></group>
        <group rotation={[0,0,0.88]} position={[0.055,0,0]}><Block at={[0,0,0]} size={[0.29,0.05,0.03]} color="white" lit /></group>
      </group>}
    </group>
  );
}

export function TrafficKey() {
  return (
    <group rotation={[0,0,0.68]}>
      <mesh position={[0.32,0,0]}>
        <torusGeometry args={[0.27,0.1,12,32]} />
        <meshStandardMaterial color="#ffbf38" />
      </mesh>
      <Block at={[-0.32,0,0]} size={[0.79,0.16,0.16]} color="#ffbf38" />
      <Block at={[-0.59,-0.13,0]} size={[0.16,0.33,0.16]} color="#ffbf38" />
    </group>
  );
}
