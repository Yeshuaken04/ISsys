import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  // Keep the starter on the flat config export that actually runs under the pinned ESLint/Next toolchain.
  ...nextCoreWebVitals,
  {
    rules: {
      // React-compiler advisory rules: the codebase intentionally uses
      // imperative patterns that these rules flag as errors —
      //   * useFrame mutating uniforms/camera (idiomatic React Three Fiber)
      //   * setState-in-effect for localStorage theme/locale hydration
      //   * Date.now() inside event handlers / derived memo values
      // They are kept visible as warnings rather than errors.
      "react-hooks/immutability": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
