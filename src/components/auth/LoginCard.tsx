"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  TriangleAlert,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import MagneticButton from "@/components/motion/Magnetic";
import { useToast } from "@/components/motion/Toast";

type SystemStatus = "checking" | "online" | "degraded" | "offline";

const FEATURES = [
  { icon: CalendarClock, label: "Schedules & attendance tracking" },
  { icon: Users, label: "Employee records & digital IDs" },
  { icon: Wallet, label: "Fair tips & workload ledger" },
  { icon: ShieldCheck, label: "Role-based staff access" },
];

/** Fine film grain so the glass reads as frosted, not flat. */
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const inputClass =
  "w-full rounded-2xl border border-white/15 bg-white/[0.06] py-3.5 pl-11 text-sm font-medium text-white placeholder:text-white/35 outline-none transition duration-200 hover:border-white/25 focus:border-seafoam-300/60 focus:bg-white/[0.10] focus:ring-4 focus:ring-seafoam-300/15";

export default function LoginCard() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [system, setSystem] = useState<SystemStatus>("checking");

  // Service status from the public health probe.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!cancelled) setSystem(res.ok && body?.ok ? "online" : "degraded");
      })
      .catch(() => {
        if (!cancelled) setSystem("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fail = (message: string) => {
    setError(message);
    toast.push({ title: "Sign-in failed", description: message, tone: "warning" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      fail("Please enter your email and password.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };

      if (!json.ok) {
        fail(
          /fetch|network/i.test(json.message ?? "")
            ? "Cannot reach the authentication server. Check your internet connection."
            : json.message ?? "Invalid email or password.",
        );
        return;
      }

      toast.push({ title: "Maligayang paging!", description: "Opening your workspace.", tone: "success" });
      router.push("/app/dashboard");
      router.refresh();
    } catch {
      fail("Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const trackCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") setCapsLock(e.getModifierState("CapsLock"));
  };

  const statusView = {
    checking: { dot: "bg-white/50", ping: false, text: "Checking system status…" },
    online: { dot: "bg-emerald-400", ping: true, text: "All systems operational" },
    degraded: { dot: "bg-amber-400", ping: false, text: "Service degraded — sign-in may fail" },
    offline: { dot: "bg-rose-400", ping: false, text: "You appear to be offline" },
  }[system];

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#05141D] text-white">
      {/* ---------- Backdrop ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#0F4C5C_0%,#0B2A3A_45%,#05141D_100%)]" />

        {/* Drifting light — gives the glass something to refract */}
        <motion.div
          className="absolute -left-40 -top-40 h-[40rem] w-[40rem] rounded-full bg-seafoam-500/40 blur-[130px]"
          animate={{ x: [0, 60, -30, 0], y: [0, 40, -20, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-48 right-[-8rem] h-[34rem] w-[34rem] rounded-full bg-amber-500/20 blur-[130px]"
          animate={{ x: [0, -50, 30, 0], y: [0, -40, 20, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        />
        <motion.div
          className="absolute right-[18%] top-[22%] h-[26rem] w-[26rem] rounded-full bg-coral-400/25 blur-[120px]"
          animate={{ x: [0, 40, -40, 0], y: [0, -30, 30, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut", delay: 6 }}
        />

        {/* Faint grid, fading out toward the edges */}
        <div
          className="absolute inset-0 opacity-[0.07] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        {/* Oversized logo watermark */}
        <img
          src="/images/aven-logo.jpg"
          alt=""
          className="absolute -left-24 bottom-[-6rem] hidden w-[34rem] opacity-[0.05] lg:block"
        />

        <div className="absolute inset-0 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: NOISE }} />
      </div>

      {/* ---------- Content ---------- */}
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        {/* Brand side (desktop) */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="hidden lg:block"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-1.5 shadow-lg shadow-black/30 backdrop-blur-xl">
              <img src="/images/aven-logo.jpg" alt="AVEN logo" className="h-full w-full rounded-xl object-cover" />
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight">AVEN · CREMS</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-seafoam-200/80">
                Coastal Resort Employee Management &amp; Monitoring
              </div>
            </div>
          </div>

          <h1 className="mt-12 text-5xl font-black leading-[1.05] tracking-tight">
            Fair schedules,
            <span className="block bg-gradient-to-r from-seafoam-200 via-pearl-100 to-amber-200 bg-clip-text text-transparent">
              every shift accounted for.
            </span>
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-white/65">
            Employee records, attendance, work assignments and performance —
            organized for coastal resort teams.
          </p>

          <ul className="mt-10 grid max-w-lg grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, label }, i) => (
              <motion.li
                key={label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5 text-[13px] font-medium text-white/85 backdrop-blur-md transition hover:border-white/20 hover:bg-white/[0.08]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-seafoam-300/25 to-ocean-500/25 ring-1 ring-inset ring-white/15">
                  <Icon className="h-4 w-4 text-seafoam-200" />
                </span>
                {label}
              </motion.li>
            ))}
          </ul>
        </motion.section>

        {/* Glass sign-in card */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[440px]"
        >
          <div className="relative">
            {/* Soft colored halo behind the glass */}
            <div
              aria-hidden
              className="absolute -inset-3 rounded-[36px] bg-gradient-to-br from-seafoam-300/25 via-ocean-500/20 to-coral-400/25 opacity-70 blur-2xl"
            />

            <motion.div
              animate={error ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className="relative overflow-hidden rounded-[30px] border border-white/15 bg-white/[0.07] p-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/5 backdrop-blur-2xl backdrop-saturate-150 sm:p-9"
            >
              {/* Light catching the top edge + inner sheen */}
              <div aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.09] via-transparent to-transparent" />

              <div className="relative">
                {/* Mobile brand */}
                <div className="mb-7 flex items-center gap-3 lg:hidden">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-1">
                    <img src="/images/aven-logo.jpg" alt="AVEN logo" className="h-full w-full rounded-xl object-cover" />
                  </div>
                  <div>
                    <div className="text-lg font-black leading-tight">AVEN · CREMS</div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-seafoam-200/80">
                      Employee Management System
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-seafoam-100/90">
                    <KeyRound className="h-3 w-3" />
                    Secure sign in
                  </span>
                  <span className="inline-flex items-center gap-2 text-[11px] font-medium text-white/55" aria-live="polite">
                    <span className="relative flex h-2 w-2">
                      {statusView.ping && (
                        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                      )}
                      <span className={`relative inline-flex h-2 w-2 rounded-full ${statusView.dot}`} />
                    </span>
                    <span className="hidden sm:inline">{statusView.text}</span>
                  </span>
                </div>

                <h2 className="mt-5 text-[28px] font-black leading-tight tracking-tight">Welcome back</h2>
                <p className="mt-1.5 text-sm text-white/55">Sign in with your authorized resort account.</p>

                {system !== "checking" && system !== "online" && (
                  <p className="mt-3 text-xs text-amber-200/80 sm:hidden">{statusView.text}</p>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-300/30 bg-rose-500/15 p-3.5 text-[13px] font-medium text-rose-100 backdrop-blur-md"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-white/70">
                      Work email
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        autoFocus
                        spellCheck={false}
                        autoCapitalize="none"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@resort.ph"
                        aria-invalid={Boolean(error)}
                        className={`${inputClass} pr-4`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-white/70">
                      Password
                    </label>
                    <div className="relative">
                      <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={trackCapsLock}
                        onKeyUp={trackCapsLock}
                        onBlur={() => setCapsLock(false)}
                        placeholder="••••••••••••"
                        aria-invalid={Boolean(error)}
                        className={`${inputClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-white/45 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seafoam-300/50"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {capsLock && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-200">
                        <TriangleAlert className="h-3.5 w-3.5" />
                        Caps Lock is on
                      </p>
                    )}
                  </div>

                  <MagneticButton
                    type="submit"
                    loading={busy}
                    icon={
                      busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      )
                    }
                    className="mt-2 w-full"
                  >
                    {busy ? "Signing in…" : "Sign in"}
                  </MagneticButton>
                </form>

                <div className="mt-7 flex items-start gap-2.5 border-t border-white/10 pt-5 text-xs leading-5 text-white/50">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300/80" />
                  <span>
                    For authorized resort personnel only.{" "}
                    <Link href="/signup" className="font-semibold text-seafoam-200 underline decoration-seafoam-400/40 underline-offset-4 hover:text-seafoam-100">
                      Create an account
                    </Link>{" "}
                    or contact the operations desk for access.
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          <p className="mt-6 text-center text-[11px] text-white/35" suppressHydrationWarning>
            © {new Date().getFullYear()} AVEN Baybayin Cove · CREMS — Coastal Resort Employee Management &amp;
            Monitoring System
          </p>
        </motion.section>
      </div>
    </main>
  );
}
