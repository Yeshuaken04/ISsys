"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CreditCard,
  Fingerprint,
  Mail,
  QrCode,
  ShieldCheck,
  Waves,
} from "lucide-react";
import MagneticButton from "@/components/motion/Magnetic";
import WaveCanvas from "@/components/motion/WaveCanvas";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { cn, seededQr } from "@/lib/utils";

type RoleKey = "worker" | "supervisor" | "admin";
type MethodKey = "qr" | "pin" | "rfid" | "email";

const ROLES: {
  key: RoleKey;
  label: string;
  title: string;
  blurb: string;
  destination: string;
  accent: string;
}[] = [
  {
    key: "worker",
    label: "Worker",
    title: "AVEN Digital ID badge",
    blurb: "Slide-to-Clock-In with 150m cove geofence, offline first.",
    destination: "/m",
    accent: "#7FC8B5",
  },
  {
    key: "supervisor",
    label: "Supervisor",
    title: "Shift lead console",
    blurb: "Corrections, swap requests, and live zone buoy monitoring.",
    destination: "/app/supervisor",
    accent: "#EFE3CC",
  },
  {
    key: "admin",
    label: "Admin",
    title: "AVEN Operations Desk",
    blurb: "Fairness engine, 201 files, peak-season forecast & PDF reports.",
    destination: "/app/dashboard",
    accent: "#FF6B4A",
  },
];

const METHODS: { key: MethodKey; label: string; icon: typeof QrCode }[] = [
  { key: "qr", label: "QR badge", icon: QrCode },
  { key: "pin", label: "PIN", icon: Fingerprint },
  { key: "rfid", label: "RFID", icon: CreditCard },
  { key: "email", label: "Email", icon: Mail },
];

export default function LoginCard() {
  const router = useRouter();
  const toast = useToast();

  const [role, setRole] = useState<RoleKey>("worker");
  const [method, setMethod] = useState<MethodKey>("qr");
  const [pin, setPin] = useState<string[]>(["", "", "", ""]);
  const [email, setEmail] = useState("liza@aven-baybayincove.ph");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const activeRole = ROLES.find((r) => r.key === role) ?? ROLES[0];
  const qr = useMemo(() => seededQr(`CR-1001-${activeRole.key}`, 21), [activeRole.key]);

  /** Real session sign-in — sets the httpOnly cookie via /api/auth/login. */
  const signIn = async (mail: string, pass: string, label: string) => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: mail, password: pass }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string; user?: { name: string } };
      if (!json.ok) {
        toast.push({ title: "Sign-in failed", description: json.message ?? "Invalid credentials.", tone: "warning" });
        return;
      }
      toast.push({
        title: "Maligayang paging!",
        description: `${label} accepted · opening the ${activeRole.label.toLowerCase()} workspace.`,
        tone: "success",
      });
      router.push(activeRole.destination);
      router.refresh();
    } catch {
      toast.push({ title: "Sign-in failed", description: "Could not reach the auth service.", tone: "warning" });
    } finally {
      setLoading(false);
    }
  };

  /** Simulated badge methods map onto the demo staff accounts. */
  const submit = (label: string) => {
    if (activeRole.key === "worker") {
      toast.push({
        title: "Identity verified",
        description: `${label} accepted · opening the worker app.`,
        tone: "success",
      });
      window.setTimeout(() => router.push(activeRole.destination), 700);
      return;
    }
    const demo =
      activeRole.key === "admin"
        ? { email: "admin@is-system.demo", password: "admin123" }
        : { email: "supervisor@is-system.demo", password: "super123" };
    void signIn(demo.email, demo.password, label);
  };

  const handlePin = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...pin];
    next[index] = digit;
    setPin(next);
    if (digit && index < 3) pinRefs.current[index + 1]?.focus();
    if (next.every((d) => d !== "")) {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(22);
      submit("PIN 4-digit credential");
    }
  };

  return (
    <main id="main" className="relative min-h-screen overflow-hidden bg-ocean-900">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: "url(/images/coast-1.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,rgba(4,18,31,0.96)_0%,rgba(4,18,31,0.86)_45%,rgba(0,212,178,0.12)_100%)]" aria-hidden />

      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:min-h-screen lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-16">
        {/* Left: brand + flipping ID card */}
        <div className="flex flex-col gap-8">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2 text-[12.5px] font-semibold text-pearl-200/70 transition-colors hover:text-seafoam-200"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to the shoreline
          </Link>

          <div>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-seafoam-200">
              <Waves className="size-3.5" aria-hidden />
              IS SYSTEM access
            </span>
            <h1 className="mt-5 font-display text-[clamp(2.1rem,4.8vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-pearl-50">
              One cooperative,
              <br />
              <span className="text-gradient">three doorways.</span>
            </h1>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-pearl-200/72">
              Workers sign in with a badge, a PIN or a tap. Leads and People Ops
              use email. Every session is written to the audit trail with the
              device that opened it.
            </p>
          </div>

          {/* Flipping digital ID card */}
          <div className="perspective-1200">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRole.key}
                initial={{ rotateY: 82, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: -82, opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="glass preserve-3d relative overflow-hidden rounded-4xl p-5 shadow-lift"
              >
                <div
                  className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full blur-3xl"
                  style={{ background: `${activeRole.accent}26` }}
                  aria-hidden
                />
                <div className="relative flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-pearl-200/50">
                      {activeRole.title}
                    </p>
                    <p className="mt-1.5 font-display text-[19px] font-bold tracking-tight text-pearl-50">
                      {activeRole.label} access
                    </p>
                    <p className="mt-1 max-w-[24ch] text-[12.5px] leading-relaxed text-pearl-200/65">
                      {activeRole.blurb}
                    </p>
                  </div>
                  <svg viewBox="0 0 100 100" className="size-[86px] shrink-0" aria-hidden>
                    {qr.map((row, y) =>
                      row.map((on, x) =>
                        on ? (
                          <rect
                            key={`${x}-${y}`}
                            x={x * 4.6 + 2}
                            y={y * 4.6 + 2}
                            width="4.6"
                            height="4.6"
                            fill={activeRole.accent}
                            opacity={0.85}
                          />
                        ) : null,
                      ),
                    )}
                  </svg>
                </div>

                <div className="relative mt-5 flex items-center justify-between gap-3 border-t border-white/8 pt-4">
                  <StatusPill
                    className="border-seafoam-400/30 bg-seafoam-500/10 text-seafoam-200"
                    dot="bg-seafoam-400"
                  >
                    <BadgeCheck className="mr-1 size-3" aria-hidden />
                    Biometric-ready
                  </StatusPill>
                  <span className="font-mono text-[10.5px] text-pearl-200/55">
                    AVEN · Baybayin Cove · Brgy. Look
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="pointer-events-none -mb-6 hidden lg:block">
            <WaveCanvas height={90} layers={2} amplitude={12} />
          </div>
        </div>

        {/* Right: auth panel */}
        <section className="glass-deep rounded-4xl p-5 shadow-lift sm:p-7">
          <h2 className="font-display text-[18px] font-semibold tracking-tight text-pearl-50">
            Sign in
          </h2>

          <div className="mt-4 flex gap-1.5 rounded-2xl border border-white/10 p-1.5">
            {ROLES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setRole(item.key)}
                aria-pressed={role === item.key}
                className={cn(
                  "relative flex-1 rounded-xl px-2 py-2.5 text-[12.5px] font-semibold transition-colors",
                  role === item.key ? "text-ocean-950" : "text-pearl-200/65 hover:text-pearl-50",
                )}
              >
                {role === item.key ? (
                  <motion.span
                    layoutId="login-role"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-seafoam-400"
                  />
                ) : null}
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {METHODS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setMethod(item.key)}
                aria-pressed={method === item.key}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[12px] font-semibold transition-colors",
                  method === item.key
                    ? "border-seafoam-400/60 bg-seafoam-500/12 text-seafoam-100"
                    : "border-white/10 text-pearl-200/60 hover:border-white/25 hover:text-pearl-50",
                )}
              >
                <item.icon className="size-3.5" aria-hidden />
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-6 min-h-[208px]">
            <AnimatePresence mode="wait">
              {method === "qr" ? (
                <motion.div
                  key="qr"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="flex flex-col items-center gap-4"
                >
                  <div className="relative grid size-[168px] place-items-center overflow-hidden rounded-3xl border border-white/12 bg-ocean-950/70">
                    <svg viewBox="0 0 100 100" className="size-[132px]" aria-hidden>
                      {qr.map((row, y) =>
                        row.map((on, x) =>
                          on ? (
                            <rect
                              key={`${x}-${y}`}
                              x={x * 4.6 + 2}
                              y={y * 4.6 + 2}
                              width="4.6"
                              height="4.6"
                              fill="#8FF3DE"
                              opacity={0.9}
                            />
                          ) : null,
                        ),
                      )}
                    </svg>
                    <motion.span
                      className="pointer-events-none absolute inset-x-0 h-14 bg-gradient-to-b from-seafoam-400/45 to-transparent"
                      initial={{ top: "-20%" }}
                      animate={{ top: ["-20%", "100%"] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
                      aria-hidden
                    />
                  </div>
                  <MagneticButton
                    onClick={() => submit("QR badge scan")}
                    loading={loading}
                    icon={<QrCode className="size-4" aria-hidden />}
                    className="w-full"
                  >
                    Simulate badge scan
                  </MagneticButton>
                </motion.div>
              ) : null}

              {method === "pin" ? (
                <motion.div
                  key="pin"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="flex flex-col gap-4"
                >
                  <p className="text-[12.5px] leading-relaxed text-pearl-200/65">
                    Enter your four-digit digital ID PIN. The field advances by
                    itself, exactly like the kiosk keypad at the arrival pavilion.
                  </p>
                  <div className="flex gap-2.5">
                    {pin.map((digit, index) => (
                      <input
                        key={index}
                        ref={(node) => {
                          pinRefs.current[index] = node;
                        }}
                        value={digit}
                        onChange={(event) => handlePin(index, event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Backspace" && !digit && index > 0) {
                            pinRefs.current[index - 1]?.focus();
                          }
                        }}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        aria-label={`PIN digit ${index + 1}`}
                        className={cn(
                          "h-14 w-full rounded-2xl border bg-ocean-950/60 text-center font-display text-[20px] font-bold text-pearl-50 outline-none transition-all duration-300",
                          digit
                            ? "scale-[1.03] border-seafoam-400/70 bg-seafoam-500/10"
                            : "border-white/12 focus:border-seafoam-400/60",
                        )}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[10.5px] text-pearl-200/45">
                      Demo PIN 1042
                    </p>
                    <MagneticButton
                      onClick={() => submit("PIN credential")}
                      loading={loading}
                      size="sm"
                      variant="ghost"
                      icon={<ArrowRight className="size-3.5" aria-hidden />}
                    >
                      Continue
                    </MagneticButton>
                  </div>
                </motion.div>
              ) : null}

              {method === "rfid" ? (
                <motion.div
                  key="rfid"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="flex flex-col items-center gap-4 py-2"
                >
                  <div className="relative grid size-32 place-items-center">
                    {[0, 1, 2].map((ring) => (
                      <span
                        key={ring}
                        className="absolute inset-0 rounded-full border border-seafoam-400/40"
                        style={{
                          animation: `pulse-ring 2.6s ease-out ${ring * 0.8}s infinite`,
                        }}
                        aria-hidden
                      />
                    ))}
                    <span className="grid size-16 place-items-center rounded-3xl border border-seafoam-400/40 bg-seafoam-500/10 text-seafoam-200">
                      <CreditCard className="size-7" aria-hidden />
                    </span>
                  </div>
                  <p className="text-center text-[12.5px] leading-relaxed text-pearl-200/65">
                    Hold the RFID badge against the kiosk reader. The reader bridge
                    is simulated in this demo.
                  </p>
                  <MagneticButton
                    onClick={() => submit("RFID tap simulation")}
                    loading={loading}
                    icon={<ShieldCheck className="size-4" aria-hidden />}
                    className="w-full"
                  >
                    Simulate badge tap
                  </MagneticButton>
                </motion.div>
              ) : null}

              {method === "email" ? (
                <motion.form
                  key="email"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="flex flex-col gap-3.5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void signIn(email, password, "Email and password");
                  }}
                >
                  <div className="relative">
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder=" "
                      autoComplete="email"
                      className="peer h-12 w-full rounded-xl border border-white/12 bg-ocean-950/60 px-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                    />
                    <label
                      htmlFor="login-email"
                      className="pointer-events-none absolute left-3.5 top-2 text-[10px] uppercase tracking-[0.14em] text-seafoam-300/80 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[13px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-pearl-200/45 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300"
                    >
                      Work email
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder=" "
                      autoComplete="current-password"
                      className="peer h-12 w-full rounded-xl border border-white/12 bg-ocean-950/60 px-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                    />
                    <label
                      htmlFor="login-password"
                      className="pointer-events-none absolute left-3.5 top-2 text-[10px] uppercase tracking-[0.14em] text-seafoam-300/80 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[13px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-pearl-200/45 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300"
                    >
                      Password
                    </label>
                  </div>
                  <MagneticButton
                    type="submit"
                    loading={loading}
                    icon={<ArrowRight className="size-4" aria-hidden />}
                    className="w-full"
                  >
                    Sign in as {activeRole.label}
                  </MagneticButton>
                </motion.form>
              ) : null}
            </AnimatePresence>
          </div>

          <p className="mt-4 rounded-xl border border-white/10 bg-ocean-950/50 px-3.5 py-2.5 font-mono text-[10.5px] leading-relaxed text-pearl-200/60">
            Demo accounts — admin@is-system.demo / admin123 ·
            supervisor@is-system.demo / super123 · peopleops@is-system.demo / ops123
          </p>

          <p className="mt-6 border-t border-white/8 pt-4 text-[12px] leading-relaxed text-pearl-200/55">
            New community hire?{" "}
            <Link
              href="/onboarding"
              className="font-semibold text-seafoam-200 underline decoration-seafoam-400/40 underline-offset-4"
            >
              Enrol and issue a digital ID
            </Link>{" "}
            in about eleven minutes.
          </p>
        </section>
      </div>
    </main>
  );
}
