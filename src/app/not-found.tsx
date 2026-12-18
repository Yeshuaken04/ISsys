import Link from "next/link";
import { TideDivider } from "@/components/motion/TideLine";

export default function NotFound() {
  return (
    <main id="main" className="surface-sand grid min-h-screen place-items-center px-5 py-20">
      <div className="surface-paper w-full max-w-xl rounded-[14px] p-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C73E20]">
          Error 404 · Lost at Sea
        </p>
        <svg viewBox="0 0 240 120" className="mx-auto my-5 w-[220px]" aria-hidden>
          <circle cx="120" cy="48" r="26" fill="#EFE3CC" stroke="#0B2A3A" strokeWidth="1.5" />
          <path d="M120 26 L132 58 H108 Z" fill="#FF6B4A" />
          <rect x="112" y="58" width="16" height="10" fill="#0B2A3A" />
          <path d="M22 86 C54 72 86 98 120 84 C154 70 186 96 218 82" fill="none" stroke="#1F7A8C" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M36 100 C66 90 96 108 124 98 C152 88 182 106 208 96" fill="none" stroke="#7FC8B5" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <h1 className="font-display text-[32px] font-semibold text-[var(--fg-heading)]">
          This route drifted past the headland.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-[var(--fg-muted)]">
          We could not find that page inside AVEN · Baybayin Cove Resort. Head back to the cove shoreline or open your operations dashboard.
        </p>
        <div className="my-6">
          <TideDivider stroke="#1F7A8C" opacity={0.35} />
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-full bg-[#0B2A3A] px-5 text-[13px] font-semibold text-[#F8F5EE]"
          >
            Return to Shoreline
          </Link>
          <Link
            href="/app/dashboard"
            className="inline-flex h-11 items-center rounded-[2px] border border-[var(--hairline-strong)] px-5 text-[13px] font-semibold text-[var(--fg-heading)]"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
