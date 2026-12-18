import type { ThreeElements } from "@react-three/fiber";

/**
 * React Three Fiber v9 ships JSX types through `ThreeElements`; this ambient
 * declaration makes the three.js intrinsic elements (`<mesh>`, `<group>`, …)
 * available in every file, including ones that never import R3F directly.
 */
declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements extends ThreeElements {}
  }
}

export {};
