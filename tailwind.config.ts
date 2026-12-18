import type { Config } from "tailwindcss";

/**
 * AVEN · CREMS "The Tide Line" Design System
 * Editorial, salt-weathered & sun-bleached coastal palette.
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
        "deep-tide": "#0B2A3A",
        lagoon: "#1F7A8C",
        "reef-mint": "#7FC8B5",
        sand: {
          50: "#FBF8F1",
          100: "#F8F5EE",
          200: "#EFE3CC",
          300: "#E2D0B0",
          400: "#C9AF82",
          500: "#A98B5B",
          600: "#7E633A",
          700: "#5A4426",
        },
        foam: "#F8F5EE",
        coral: {
          100: "#FFE3DC",
          200: "#FFC1B3",
          300: "#FF967D",
          400: "#FF6B4A",
          500: "#E04E2E",
          600: "#C73E20", // WCAG AA >= 4.5:1 on Sand (#EFE3CC) & Foam (#F8F5EE)
          700: "#9E2E16",
        },
        kelp: "#1E3B2F",
        ink: "#0A1A22",

        // Harmonious aliases for dark coastal surfaces & components
        ocean: {
          50: "#EAF3F6",
          100: "#CDE2EA",
          200: "#9BC4D3",
          300: "#63A1B8",
          400: "#2E8199",
          500: "#1F7A8C",
          600: "#165C6E",
          700: "#104254",
          800: "#0B2A3A",
          900: "#081E2B",
          950: "#05141D",
        },
        seafoam: {
          50: "#EDF9F5",
          100: "#D5F1E9",
          200: "#B2E2D5",
          300: "#7FC8B5",
          400: "#57B29B",
          500: "#3B9A83",
          600: "#2A7A68",
          700: "#1F5D50",
          800: "#1E3B2F",
          900: "#12261E",
        },
        pearl: {
          50: "#FCFBF7",
          100: "#F8F5EE",
          200: "#EFE3CC",
          300: "#DFCFAF",
        },
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "ui-serif", "serif"],
        sans: ["var(--font-instrument)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sharp: "2px",
        editorial: "14px",
        "4xl": "1.75rem",
      },
      boxShadow: {
        tide: "0 1px 0 rgba(11, 42, 58, 0.08), 0 14px 36px -18px rgba(11, 42, 58, 0.24)",
        "tide-lg": "0 2px 0 rgba(11, 42, 58, 0.08), 0 28px 64px -26px rgba(11, 42, 58, 0.34)",
        stamp: "2px 3px 0 rgba(11, 42, 58, 0.16)",
        glass: "0 20px 50px -28px rgba(11, 42, 58, 0.45)",
        lift: "0 28px 56px -24px rgba(11, 42, 58, 0.42)",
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
