import Link from "next/link";
import { TideDivider } from "@/components/motion/TideLine";

export default function NotFound() {
  return (
    <main id="main" className="surface-sand grid min-h-screen place-items-center px-5 py-20">
      <div className="surface-paper w-full max-w-xl rounded-[10px] p-8 text-center">
        <p className="text-[12px] text-[#9A6700] font-medium">
          Error 404 · Lost at Sea
        </p>
        <svg viewBox="0 0 240 120" className="mx-auto my-5 w-[220px]" aria-hidden>
          <circle cx="120" cy="48" r="26" fill="#F3F5F7" stroke="#14212B" strokeWidth="1.5" />
          <path d="M120 26 L132 58 H108 Z" fill="#F0B323" />
          <rect x="112" y="58" width="16" height="10" fill="#14212B" />
          <path d="M22 86 C54 72 86 98 120 84 C154 70 186 96 218 82" fill="none" stroke="#0A5C8A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M36 100 C66 90 96 108 124 98 C152 88 182 106 208 96" fill="none" stroke="#7DC4E4" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <h1 className="font-display text-[32px] font-semibold text-[var(--fg-heading)]">
          This route drifted past the headland.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-[var(--fg-muted)]">
          We could not find that page in IS SYSTEM (CREMS). Sign in or open your operations dashboard.
        </p>
        <div className="my-6">
          <TideDivider stroke="#0A5C8A" opacity={0.35} />
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-11 items-center rounded-full bg-[#14212B] px-5 text-[13px] font-semibold text-[#FFFFFF]"
          >
            Sign In
          </Link>
          <Link
            href="/app/dashboard"
            className="inline-flex h-11 items-center rounded-[4px] border border-[var(--hairline-strong)] px-5 text-[13px] font-semibold text-[var(--fg-heading)]"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
