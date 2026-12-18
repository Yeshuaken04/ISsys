"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import Island from "./Island";
import { cn, ZONE_CODE } from "@/lib/utils";
import type { Zone } from "@/lib/types";

function useBuoyTexture(title: string, subtitle: string, accent: string) {
  const texture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 176;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(11, 42, 58, 0.94)";
    ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

    ctx.fillStyle = "#F8F5EE";
    ctx.font = "600 40px Georgia, serif";
    ctx.fillText(title, 28, 76, canvas.width - 56);
    ctx.fillStyle = "#EFE3CC";
    ctx.font = "500 30px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(subtitle.toUpperCase(), 28, 134, canvas.width - 56);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [title, subtitle, accent]);

  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

function ZoneBuoy({
  zone,
  selected,
  onSelect,
}: {
  zone: Zone;
  selected: boolean;
  onSelect: (slug: string) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const texture = useBuoyTexture(
    zone.name,
    `${zone.onDuty}/${zone.capacity} duty · ${zone.onBreak ?? 0} brk · ${zone.lateCount ?? 0} late`,
    zone.accent,
  );

  const geofence = Math.max(0.36, zone.radiusM / 340);
  const dots = Math.min(zone.onDuty, 10);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;
    const target = selected ? 1.18 : hovered ? 1.09 : 1;
    const k = Math.min(1, delta * 7);
    group.scale.x += (target - group.scale.x) * k;
    group.scale.y += (target - group.scale.y) * k;
    group.scale.z += (target - group.scale.z) * k;

    const buoy = group.children[2];
    if (buoy) {
      buoy.position.y = 0.68 + Math.sin(t * 1.6 + zone.id) * 0.06;
      buoy.rotation.z = Math.sin(t * 1.3 + zone.id) * 0.08;
    }
    if (ringRef.current) {
      const pulse = 1 + Math.sin(t * 1.9 + zone.id) * 0.14;
      ringRef.current.scale.setScalar(pulse);
    }
  });

  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
    const canvas = event.nativeEvent.target as HTMLElement | null;
    if (canvas?.dataset) canvas.dataset.cursor = "compass";
  };

  const handleOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(false);
    const canvas = event.nativeEvent.target as HTMLElement | null;
    if (canvas?.dataset) delete canvas.dataset.cursor;
  };

  return (
    <group ref={groupRef} position={[zone.posX, 0, zone.posZ]}>
      {/* Tide disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
        <circleGeometry args={[0.3, 36]} />
        <meshBasicMaterial
          color={zone.accent}
          transparent
          opacity={selected ? 0.45 : 0.2}
          depthWrite={false}
        />
      </mesh>

      {/* 150m Geofence ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[geofence - 0.014, geofence, 56]} />
        <meshBasicMaterial
          color={zone.accent}
          transparent
          opacity={selected ? 0.85 : 0.42}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Glowing coastal buoy */}
      <group position={[0, 0.68, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.025, 0.09, 0.44, 8]} />
          <meshStandardMaterial color="#F8F5EE" roughness={0.7} flatShading />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.095, 16, 16]} />
          <meshStandardMaterial
            color={zone.accent}
            emissive={zone.accent}
            emissiveIntensity={selected ? 2.1 : 1.15}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.56, 0]}>
          <ringGeometry args={[0.16, 0.2, 32]} />
          <meshBasicMaterial
            color={zone.accent}
            transparent
            opacity={0.35}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* On-duty staff dots orbiting buoy */}
      {Array.from({ length: dots }).map((_, i) => {
        const angle = (i / Math.max(1, dots)) * Math.PI * 2;
        const r = 0.17 + (i % 2) * 0.07;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * r, 0.13 + (i % 3) * 0.04, Math.sin(angle) * r]}
          >
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial
              color="#EFE3CC"
              emissive="#7FC8B5"
              emissiveIntensity={0.85}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {/* Label sprite */}
      {texture ? (
        <sprite position={[0, 1.32, 0]} scale={[1.15, 0.31, 1]}>
          <spriteMaterial map={texture} transparent depthWrite={false} />
        </sprite>
      ) : null}

      {/* Hit cylinder */}
      <mesh
        position={[0, 0.5, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(zone.slug);
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <cylinderGeometry args={[0.45, 0.45, 1.3, 14]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

interface ResortZone3DMapProps {
  zones: Zone[];
  selectedSlug: string;
  onSelectZone: (slug: string) => void;
  className?: string;
}

/**
 * Signature Moment #6: Interactive 3D AVEN Baybayin Cove Zone Map.
 * Staff appear as glowing buoys across all 6 resort zones (Beach, Pool,
 * Kitchen, Rooms, Boats, Gate).
 */
export default function ResortZone3DMap({
  zones,
  selectedSlug,
  onSelectZone,
  className,
}: ResortZone3DMapProps) {
  return (
    <div className={cn("relative overflow-hidden rounded-[14px] border border-[var(--hairline)]", className)}>
      <div
        className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(31,122,140,0.28),transparent_60%),linear-gradient(180deg,#0B2A3A_0%,#10394E_55%,#081E2B_100%)]"
        aria-hidden
      />
      <div className="absolute inset-0" data-cursor="compass">
        <Canvas
          dpr={[1, 1.65]}
          gl={{ antialias: true, alpha: true }}
          camera={{ position: [6.8, 5.4, 7.8], fov: 35, near: 0.1, far: 90 }}
        >
          <fog attach="fog" args={["#0B2A3A", 13, 32]} />
          <ambientLight intensity={0.65} color="#F8F5EE" />
          <hemisphereLight args={["#EFE3CC", "#0B2A3A", 0.85]} />
          <directionalLight position={[5, 8, 4]} intensity={1.6} color="#FFF3DC" />
          <pointLight position={[-3, 2, -2]} intensity={10} color="#7FC8B5" distance={14} />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
            <circleGeometry args={[16, 64]} />
            <meshStandardMaterial color="#092433" roughness={0.45} metalness={0.35} />
          </mesh>

          <Island />

          {zones.map((zone) => (
            <ZoneBuoy
              key={zone.slug}
              zone={zone}
              selected={zone.slug === selectedSlug}
              onSelect={onSelectZone}
            />
          ))}

          <OrbitControls
            makeDefault
            target={[0, 0.35, 0]}
            enablePan={false}
            enableZoom={false}
            autoRotate
            autoRotateSpeed={0.45}
            minPolarAngle={0.72}
            maxPolarAngle={1.16}
            rotateSpeed={0.55}
          />
        </Canvas>
      </div>

      {/* Keyboard-accessible zone buoy switcher */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4">
        <div className="pointer-events-auto rounded-[10px] border border-[#EFE3CC]/15 bg-[#0B2A3A]/92 p-2.5 text-[#F8F5EE] backdrop-blur-md">
          <p className="mb-2 px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EFE3CC]/65">
            AVEN · 6 Cove Zones — tap a buoy to inspect live crew
          </p>
          <div className="flex flex-wrap gap-1.5">
            {zones.map((zone) => {
              const active = zone.slug === selectedSlug;
              return (
                <button
                  key={zone.slug}
                  type="button"
                  onClick={() => onSelectZone(zone.slug)}
                  aria-pressed={active}
                  className={cn(
                    "flex items-center gap-2 rounded-[2px] border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors duration-240",
                    active
                      ? "border-[#FF6B4A] bg-[#FF6B4A] text-[#0B2A3A] font-semibold"
                      : "border-[#EFE3CC]/20 text-[#F8F5EE]/85 hover:border-[#7FC8B5]",
                  )}
                >
                  <span className="font-mono text-[10px] opacity-75">
                    {ZONE_CODE[zone.kind]}
                  </span>
                  <span className="hidden sm:inline">{zone.name}</span>
                  <span className="sm:hidden capitalize">{zone.kind}</span>
                  <span className="font-mono text-[10.5px] opacity-80">
                    {zone.onDuty}/{zone.capacity}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
