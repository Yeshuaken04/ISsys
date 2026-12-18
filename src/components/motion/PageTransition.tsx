"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { prefersReducedMotion } from "@/lib/gsap";

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Liquid displacement wipe. A full-screen quad runs a domain-warped fbm noise
 * band whose front travels across the viewport on every route change, mixing
 * deep ocean with seafoam and a sandy gold crest.
 */
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uProgress;
uniform float uTime;
uniform float uAspect;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 q = vec2(uv.x * uAspect, uv.y);
  float warp = fbm(q * 2.4 + vec2(uTime * 0.25, -uTime * 0.16));
  float dunes = fbm(q * 4.6 - warp * 1.4);
  float field = uv.x * 0.62 + dunes * 0.38;

  float front = uProgress * 1.85 - 0.22;
  float head = front;
  float tail = front - 0.42;

  float band = smoothstep(tail, tail + 0.16, field) * (1.0 - smoothstep(head - 0.06, head, field));
  float crest = smoothstep(head - 0.1, head - 0.02, field) * (1.0 - smoothstep(head - 0.02, head + 0.01, field));

  vec3 deep = vec3(0.043, 0.165, 0.227);     // --deep-tide #0B2A3A
  vec3 lagoon = vec3(0.122, 0.478, 0.549);   // --lagoon #1F7A8C
  vec3 sand = vec3(0.937, 0.890, 0.800);     // --sand #EFE3CC
  vec3 coral = vec3(1.0, 0.420, 0.290);      // --coral #FF6B4A
  float mixv = smoothstep(0.22, 0.95, dunes + uv.y * 0.35);
  vec3 col = mix(deep, lagoon, mixv * 0.82);
  col = mix(col, sand, crest * 0.75);
  col = mix(col, coral, smoothstep(0.82, 1.0, crest) * 0.45);

  float alpha = clamp(band * 0.96 + crest * 0.8, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;

/**
 * Global route-change wipe. Three.js is imported lazily so the shader never
 * ships in the critical path of the first paint.
 */
export default function PageTransition() {
  const pathname = usePathname();
  const first = useRef(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    render: () => void;
    uniforms: { uProgress: { value: number }; uTime: { value: number } };
    resize: () => void;
    ready: boolean;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (first.current) {
      first.current = false;
      return;
    }
    if (prefersReducedMotion()) return;

    let cancelled = false;

    const run = async () => {
      const THREE = await import("three");
      const { gsap } = await import("@/lib/gsap");
      if (cancelled) return;

      if (!stateRef.current) {
        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: false,
          powerPreference: "high-performance",
        });
        renderer.setClearAlpha(0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const uniforms = {
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uAspect: { value: 1 },
        };
        const material = new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: FRAG,
          uniforms,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
        scene.add(mesh);

        const resize = () => {
          const w = window.innerWidth;
          const h = window.innerHeight;
          renderer.setSize(w, h, false);
          uniforms.uAspect.value = w / Math.max(1, h);
        };
        resize();
        window.addEventListener("resize", resize);

        const render = () => {
          uniforms.uTime.value += 0.016;
          renderer.render(scene, camera);
        };

        stateRef.current = { render, uniforms, resize, ready: true };
      }

      const state = stateRef.current;
      if (!state) return;

      state.resize();
      canvas.style.opacity = "1";
      state.uniforms.uProgress.value = 0;

      const tl = gsap.timeline({
        onComplete: () => {
          canvas.style.opacity = "0";
        },
      });
      tl.to(state.uniforms.uProgress, {
        value: 1.35,
        duration: 1.05,
        ease: "power2.inOut",
        onUpdate: state.render,
      });
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[190] h-full w-full opacity-0 transition-opacity duration-150"
    />
  );
}
