"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Mail, ShieldCheck, Waves } from "lucide-react";
import MagneticButton from "@/components/motion/Magnetic";
import WaveCanvas from "@/components/motion/WaveCanvas";
import { useToast } from "@/components/motion/Toast";

export default function LoginCard() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      toast.push({ title: "Missing fields", description: "Enter your email and password.", tone: "warning" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!json.ok) {
        toast.push({ title: "Sign-in failed", description: json.message ?? "Invalid credentials.", tone: "warning" });
        return;
      }
      toast.push({ title: "Maligayang paging!", description: "Opening your workspace.", tone: "success" });
      router.push("/app/dashboard");
      router.refresh();
    } catch {
      toast.push({ title: "Sign-in failed", description: "Could not reach the auth service.", tone: "warning" });
    } finally {
      setLoading(false);
    }
  };

  const field =
    "peer h-12 w-full rounded-xl border border-white/12 bg-ocean-950/60 px-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60 placeholder:text-pearl-200/35";
  const label =
    "pointer-events-none absolute left-3.5 top-2 text-[10px] uppercase tracking-[0.14em] text-seafoam-300/80 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[13px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-pearl-200/45 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300";

  return (
    <main id="main" className="relative min-h-screen overflow-hidden bg-ocean-900">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: "url(/images/coast-1.png)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,rgba(4,18,31,0.96)_0%,rgba(4,18,31,0.86)_45%,rgba(0,212,178,0.12)_100%)]" aria-hidden />

      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:min-h-screen lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-16">
        {/* Left: brand */}
        <div className="flex flex-col gap-8">
          <div>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-seafoam-200">
              <Waves className="size-3.5" aria-hidden />
              IS SYSTEM · CREMS access
            </span>
            <h1 className="mt-5 font-display text-[clamp(2.1rem,4.8vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-pearl-50">
              Coastal Resort Employee
              <br />
              <span className="text-gradient">Management &amp; Monitoring.</span>
            </h1>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-pearl-200/72">
              Sign in with your authorized resort account to manage schedules,
              attendance, assignments, and staff records.
            </p>
          </div>

          <div className="glass rounded-4xl p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl border border-seafoam-400/30 bg-seafoam-500/10 text-seafoam-200">
                <ShieldCheck className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-display text-[15px] font-semibold text-pearl-50">Authorized personnel only</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-pearl-200/60">
                  Accounts are provisioned by the resort operations desk. Sessions
                  are secured with httpOnly cookies and expire after 12 hours.
                </p>
              </div>
            </div>
          </div>

          <div className="pointer-events-none -mb-6 hidden lg:block">
            <WaveCanvas height={90} layers={2} amplitude={12} />
          </div>
        </div>

        {/* Right: sign-in card */}
        <section className="glass-deep rounded-4xl p-5 shadow-lift sm:p-7">
          <h2 className="font-display text-[18px] font-semibold tracking-tight text-pearl-50">
            Sign in
          </h2>
          <p className="mt-1 text-[12.5px] text-pearl-200/55">
            Use the email and password issued by your administrator.
          </p>

          <form className="mt-6 flex flex-col gap-3.5" onSubmit={signIn} noValidate>
            <div className="relative">
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=" "
                autoComplete="email"
                autoFocus
                className={field}
              />
              <label htmlFor="login-email" className={label}>
                Work email
              </label>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder=" "
                autoComplete="current-password"
                className={field}
              />
              <label htmlFor="login-password" className={label}>
                Password
              </label>
            </div>
            <MagneticButton
              type="submit"
              loading={loading}
              icon={loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
              className="mt-1 w-full"
            >
              {loading ? "Signing in…" : "Sign in"}
            </MagneticButton>
          </form>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11.5px] text-pearl-200/45">
            <Mail className="size-3.5" aria-hidden />
            Problems signing in? Contact the operations desk.
          </p>

          <p className="mt-4 border-t border-white/8 pt-4 text-[12px] leading-relaxed text-pearl-200/55">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-seafoam-200 underline decoration-seafoam-400/40 underline-offset-4"
            >
              Register here
            </Link>
            . New community hire?{" "}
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
