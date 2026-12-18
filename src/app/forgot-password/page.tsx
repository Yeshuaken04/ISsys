import Link from "next/link";
import { TideMark } from "@/components/motion/TideLine";

export default function ForgotPasswordPage() {
  return (
    <main id="main" className="surface-sand grid min-h-screen place-items-center px-5 py-16">
      <div className="surface-paper w-full max-w-md rounded-[14px] p-7">
        <TideMark color="#FF6B4A" />
        <h1 className="mt-4 font-display text-[26px] font-semibold text-[var(--fg-heading)]">
          Reset AVEN PIN or Password
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
          Workers who misplaced a 4-digit PIN can request an instant reset from Ate Liza at the Arrival Gate kiosk, or admins can email recovery instructions.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-11 items-center rounded-full bg-[#0B2A3A] px-5 text-[13px] font-semibold text-[#F8F5EE]"
          >
            Back to Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
