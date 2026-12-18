"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import Island from "./Island";
import { ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

const WATER_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Custom GLSL water shader tuned to the AVEN "Tide Line" palette:
 * Deep Tide (#0B2A3A), Lagoon (#1F7A8C), Reef Mint (#7FC8B5), and Warm Sand foam,
 * with concentric cursor-reactive ripples across the surface.
 */
const WATER_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uDeep;
uniform vec3 uLagoon;
uniform vec3 uReef;
uniform vec3 uSand;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float caustic(vec2 p, float t) {
  float v = 0.0;
  float amp = 0.56;
  for (int i = 0; i < 3; i++) {
    p = p * 1.58 + vec2(sin(p.y * 1.25 + t * 0.65), cos(p.x * 1.65 - t * 0.5));
    v += abs(sin(p.x * 1.1 + p.y * 1.3 + t * 0.45)) * amp;
    amp *= 0.54;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 mouseUv = uMouse * 0.5 + 0.5;
  float d = distance(uv, mouseUv);
  float ripple = sin(d * 48.0 - uTime * 3.8) * exp(-d * 6.5) * 0.16;

  vec2 p = (uv + vec2(ripple * 0.35, -ripple * 0.25)) * 8.5;
  float t = uTime * 0.20;
  float c = caustic(p, t);
  float f = noise(p * 2.2 + vec2(t * 0.32, -t * 0.24));
  float depthMix = smoothstep(0.18, 0.92, c * 0.52 + f * 0.48 + ripple);

  vec3 col = mix(uDeep, uLagoon, depthMix);
  col = mix(col, uReef, pow(c, 3.2) * 0.42);
  col = mix(col, uSand, smoothstep(0.02, 0.14, abs(ripple)) * 0.34);

  float edge = smoothstep(0.0, 0.18, 0.5 - abs(uv.x - 0.5));
  gl_FragColor = vec4(col, 0.95 * (0.72 + 0.28 * edge));
}
`;

function WaterPlane({
  pointer,
}: {
  pointer: React.RefObject<{ x: number; y: number }>;
}) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uDeep: { value: new THREE.Color("#0B2A3A") },
      uLagoon: { value: new THREE.Color("#1F7A8C") },
      uReef: { value: new THREE.Color("#7FC8B5") },
      uSand: { value: new THREE.Color("#EFE3CC") },
    }),
    [],
  );

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    const p = pointer.current;
    if (p) {
      uniforms.uMouse.value.x += (p.x - uniforms.uMouse.value.x) * 0.08;
      uniforms.uMouse.value.y += (p.y - uniforms.uMouse.value.y) * 0.08;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]}>
      <planeGeometry args={[58, 58, 1, 1]} />
      <shaderMaterial
        vertexShader={WATER_VERT}
        fragmentShader={WATER_FRAG}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}

/** Warm sand-mote & coastal spray particles reacting subtly to the pointer. */
function CoastalMotes({
  pointer,
}: {
  pointer: React.RefObject<{ x: number; y: number }>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const positions = useMemo(() => {
    const count = 680;
    const arr = new Float32Array(count * 3);
    let seed = 44219;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      const radius = 1.8 + rnd() * 9.0;
      const angle = rnd() * Math.PI * 2;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = 0.1 + rnd() * 3.2;
      arr[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    group.rotation.y += delta * 0.018;
    const p = pointer.current;
    const tx = p ? p.y * 0.14 : 0;
    const tz = p ? -p.x * 0.14 : 0;
    group.rotation.x += (tx - group.rotation.x) * 0.04;
    group.rotation.z += (tz - group.rotation.z) * 0.04;
    group.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.09;
  });

  return (
    <group ref={groupRef}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.04}
          sizeAttenuation
          color="#EFE3CC"
          transparent
          opacity={0.65}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

/** Scroll-driven camera rig for the hero island + cove vista. */
function CameraRig({
  pointer,
}: {
  pointer: React.RefObject<{ x: number; y: number }>;
}) {
  const { camera } = useThree();
  const progress = useRef(0);

  useEffect(() => {
    const trigger = document.querySelector("[data-hero-scene]");
    if (!trigger) return;
    const st = ScrollTrigger.create({
      trigger,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => {
        progress.current = self.progress;
      },
    });
    return () => st.kill();
  }, []);

  useFrame((_, delta) => {
    const p = progress.current;
    const ease = p * p * (3 - 2 * p);
    const px = pointer.current?.x ?? 0;
    const py = pointer.current?.y ?? 0;
    const reduce = prefersReducedMotion();

    const targetX = THREE.MathUtils.lerp(1.4, 2.3, ease) + px * (reduce ? 0 : 0.42);
    const targetY = THREE.MathUtils.lerp(4.4, 1.5, ease) + py * (reduce ? 0 : 0.24);
    const targetZ = THREE.MathUtils.lerp(7.6, 3.6, ease);

    const k = Math.min(1, delta * 3.0);
    camera.position.x += (targetX - camera.position.x) * k;
    camera.position.y += (targetY - camera.position.y) * k;
    camera.position.z += (targetZ - camera.position.z) * k;
    camera.lookAt(0, THREE.MathUtils.lerp(0.35, 0.72, ease), 0);
  });

  return null;
}

export default function CoastalScene({ className }: { className?: string }) {
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointer.current = {
        x: (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1,
        y: -((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1),
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.65]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [1.4, 4.4, 7.6], fov: 40, near: 0.1, far: 120 }}
        style={{ pointerEvents: "none" }}
      >
        <fog attach="fog" args={["#0B2A3A", 10, 32]} />
        <ambientLight intensity={0.65} color="#F8F5EE" />
        <hemisphereLight args={["#EFE3CC", "#0B2A3A", 0.9]} />
        <directionalLight position={[6, 9, 5]} intensity={1.65} color="#FFF3DC" />
        <pointLight position={[-3.5, 2.5, -2.5]} intensity={12} color="#7FC8B5" distance={15} />
        <pointLight position={[3.2, 1.9, 2.8]} intensity={8} color="#FF6B4A" distance={12} />

        <Island />
        <WaterPlane pointer={pointer} />
        <CoastalMotes pointer={pointer} />
        <CameraRig pointer={pointer} />
      </Canvas>
    </div>
  );
}
