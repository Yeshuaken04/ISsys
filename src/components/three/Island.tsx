"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const VILLAS: { pos: [number, number]; rotate: number; color: string }[] = [
  { pos: [1.55, -1.05], rotate: 0.45, color: "#C9AF82" },
  { pos: [1.9, -0.3], rotate: 0.25, color: "#7FC8B5" },
  { pos: [0.95, 0.45], rotate: -0.25, color: "#FF6B4A" },
  { pos: [-0.85, -1.45], rotate: -0.65, color: "#1F7A8C" },
];

/**
 * Low-poly AVEN Baybayin Cove island: crescent golden beach, emerald headland,
 * curved lagoon pool, tiled pavilions, and a coastal lighthouse/watchtower
 * with a softly rotating beacon.
 */
export default function Island({ detail = 1 }: { detail?: number }) {
  const beaconRef = useRef<THREE.Mesh>(null);
  const tideRingRef = useRef<THREE.Mesh>(null);

  const trees = useMemo(
    () => [
      { pos: [-1.4, 0.14, 0.5] as [number, number, number], s: 0.95 },
      { pos: [0.3, 0.24, -0.9] as [number, number, number], s: 1.1 },
      { pos: [1.2, 0.28, -1.6] as [number, number, number], s: 1.18 },
      { pos: [-0.4, 0.18, 1.4] as [number, number, number], s: 0.9 },
      { pos: [2.1, 0.2, 0.5] as [number, number, number], s: 1.05 },
      { pos: [-1.8, 0.14, -0.8] as [number, number, number], s: 0.92 },
    ],
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (beaconRef.current) {
      beaconRef.current.rotation.y = t * 0.9;
    }
    if (tideRingRef.current) {
      const pulse = 1 + Math.sin(t * 1.1) * 0.035;
      tideRingRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group>
      {/* Sun-bleached crescent sand shelf */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <cylinderGeometry args={[3.15, 3.5, 0.24, 11, 1]} />
        <meshStandardMaterial color="#EFE3CC" roughness={0.95} metalness={0.0} flatShading />
      </mesh>

      {/* The Tide Line — living waterline ring */}
      <mesh ref={tideRingRef} position={[0, -0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.18, 3.52, 64]} />
        <meshBasicMaterial color="#7FC8B5" transparent opacity={0.38} side={THREE.DoubleSide} />
      </mesh>

      {/* Lush emerald headland (right side matching AVEN aerial cove photo) */}
      <mesh position={[0.45, 0.16, -0.35]}>
        <cylinderGeometry args={[1.95, 2.55, 0.44, 9, 1]} />
        <meshStandardMaterial color="#1E3B2F" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[1.1, 0.34, -0.85]}>
        <cylinderGeometry args={[1.05, 1.45, 0.42, 8, 1]} />
        <meshStandardMaterial color="#275240" roughness={0.95} flatShading />
      </mesh>

      {/* Curved lagoon pool inset */}
      <mesh position={[-0.25, 0.08, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 18]} />
        <meshStandardMaterial color="#1F7A8C" roughness={0.25} metalness={0.18} />
      </mesh>

      {/* Coastal Lighthouse / Watchtower (Signature Moment #1) */}
      <group position={[-0.1, 0.2, 0.1]}>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.14, 0.24, 1.16, 8]} />
          <meshStandardMaterial color="#F8F5EE" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0, 0.96, 0]}>
          <cylinderGeometry args={[0.165, 0.17, 0.18, 8]} />
          <meshStandardMaterial color="#FF6B4A" roughness={0.65} flatShading />
        </mesh>
        <mesh ref={beaconRef} position={[0, 1.18, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.18, 8]} />
          <meshStandardMaterial
            color="#EFE3CC"
            emissive="#FF6B4A"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 1.38, 0]}>
          <coneGeometry args={[0.2, 0.22, 8]} />
          <meshStandardMaterial color="#0B2A3A" roughness={0.6} flatShading />
        </mesh>
      </group>

      {/* Low-poly coastal canopy clusters */}
      {trees.map((tree, i) => (
        <group key={i} position={tree.pos} scale={tree.s}>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.032, 0.052, 0.68, 6]} />
            <meshStandardMaterial color="#7E633A" roughness={0.92} flatShading />
          </mesh>
          <mesh position={[0, 0.72, 0]} scale={[1.22, 0.72, 1.22]}>
            <icosahedronGeometry args={[0.27, detail]} />
            <meshStandardMaterial color="#2A5E48" roughness={0.88} flatShading />
          </mesh>
        </group>
      ))}

      {/* Tiled-roof AVEN pavilions */}
      {VILLAS.map((villa, i) => (
        <group key={i} position={[villa.pos[0], 0.06, villa.pos[1]]} rotation={[0, villa.rotate, 0]}>
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.48, 0.3, 0.38]} />
            <meshStandardMaterial color="#F8F5EE" roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 0.39, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.44, 0.26, 4]} />
            <meshStandardMaterial color={villa.color} roughness={0.7} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}
