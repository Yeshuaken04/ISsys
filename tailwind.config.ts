import type { Config } from "tailwindcss";

/**
 * IS SYSTEM "Gatehouse" design system — cool slate surfaces, marine blue,
 * and barrier-arm yellow reserved for gate signals.
 */
const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx,mdx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // IS SYSTEM "Gatehouse" palette — legacy token names kept so every
        // workspace re-skins without per-file edits.
        "deep-tide": "#14212B",
        lagoon: "#0A5C8A",
        "reef-mint": "#7DC4E4",
        sand: {
          50: "#FAFBFC",
          100: "#FFFFFF",
          200: "#F3F5F7",
          300: "#D5DBE1",
          400: "#AEB8C2",
          500: "#7B8794",
          600: "#56616C",
          700: "#3E4A56",
        },
        foam: "#FFFFFF",
        coral: {
          100: "#FDF0CF",
          200: "#F8DC8A",
          300: "#F6CB55",
          400: "#F0B323",
          500: "#D49A0E",
          600: "#9A6700", // AA on white / paper
          700: "#7A5200",
        },
        kelp: "#183528",
        ink: "#101A22",
        signal: { allow: "#1E8E5A", deny: "#C8372D", hold: "#F0B323" },
        ocean: {
          50: "#EAF3F9",
          100: "#CFE3F0",
          200: "#A8C6DA",
          300: "#6FA6C8",
          400: "#1873A6",
          500: "#0A5C8A",
          600: "#084A70",
          700: "#1E3242",
          800: "#14212B",
          900: "#0E1820",
          950: "#091117",
        },
        seafoam: {
          50: "#EEF7FB",
          100: "#D9EEF7",
          200: "#B9DDF0",
          300: "#7DC4E4",
          400: "#4BAAD4",
          500: "#2B8FBC",
          600: "#1E8E5A",
          700: "#146B43",
          800: "#183528",
          900: "#10241B",
        },
        pearl: {
          50: "#FCFCFD",
          100: "#FFFFFF",
          200: "#F3F5F7",
          300: "#D9DEE3",
        },
      },
      fontFamily: {
        display: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sharp: "4px",
        editorial: "10px",
        "4xl": "1.75rem",
      },
      boxShadow: {
        tide: "0 1px 0 rgba(20, 33, 43, 0.05)",
        "tide-lg": "0 16px 40px -16px rgba(20, 33, 43, 0.32)",
        stamp: "0 1px 0 rgba(20, 33, 43, 0.08)",
        glass: "0 20px 50px -28px rgba(20, 33, 43, 0.45)",
        lift: "0 28px 56px -24px rgba(20, 33, 43, 0.42)",
      },
      transitionTimingFunction: {
        "tide-in": "cubic-bezier(0.32, 0.08, 0.24, 1)",
        "tide-out": "cubic-bezier(0.16, 1, 0.3, 1)",
        swell: "cubic-bezier(0.34, 1.45, 0.64, 1)",
        snap: "cubic-bezier(0.2, 0.9, 0.3, 1)",
        coast: "cubic-bezier(0.16, 1, 0.3, 1)",
        spring: "cubic-bezier(0.34, 1.45, 0.64, 1)",
      },
      transitionDuration: {
        120: "120ms",
        240: "240ms",
        480: "480ms",
        900: "900ms",
        1400: "1400ms",
      },
      animation: {
        marquee: "marquee 44s linear infinite",
        "marquee-fast": "marquee 24s linear infinite",
        shimmer: "shimmer 1.9s ease-in-out infinite",
        float: "float 7s ease-in-out infinite",
        wave: "wave 9s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2.6s ease-out infinite",
        "spin-slow": "spin 14s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
