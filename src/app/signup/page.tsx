"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!json.ok) {
        setError(json.message ?? "Registration failed.");
        return;
      }
      router.push("/login?registered=1");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "h-12 w-full rounded-xl border border-white/12 bg-ocean-950/60 px-3.5 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60 placeholder:text-pearl-200/35";

  return (
    <main className="relative min-h-screen overflow-hidden bg-ocean-900">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage: "url(/images/coast-1.png)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,rgba(4,18,31,0.96)_0%,rgba(4,18,31,0.86)_45%,rgba(0,212,178,0.12)_100%)]"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-12 sm:px-8">
        <Link href="/login" className="mb-8 inline-flex items-center gap-2 text-[12.5px] font-semibold text-pearl-200/60 transition-colors hover:text-pearl-50">
          <ArrowRight className="size-3.5 rotate-180" aria-hidden />
          Back to sign in
        </Link>

        <div className="glass-deep rounded-4xl p-6 shadow-lift sm:p-8">
          <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-seafoam-200">
            <UserPlus className="size-3.5" aria-hidden />
            Create account
          </span>
          <h1 className="mt-4 font-display text-[24px] font-semibold tracking-tight text-pearl-50">
            Register for CREMS
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-pearl-200/60">
            Self-service accounts are created as <strong className="text-pearl-100">Resort Staff</strong>. Supervisors
            and admins are provisioned by the operations desk.
          </p>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-500/15 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-100">
              {error}
            </p>
          )}

          <form className="mt-6 flex flex-col gap-3.5" onSubmit={submit} noValidate>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
              className={field}
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work email"
              autoComplete="email"
              className={field}
            />
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min. 8 characters)"
              autoComplete="new-password"
              className={field}
            />
            <input
              required
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Confirm password"
              autoComplete="new-password"
              className={field}
            />
            <button
              type="submit"
              disabled={busy}
              className={cn(
                "mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-seafoam-400 text-[13.5px] font-bold text-ocean-950 transition hover:brightness-110 disabled:opacity-60",
              )}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              Create account
            </button>
          </form>

          <p className="mt-5 flex items-start gap-2 border-t border-white/10 pt-4 text-[11.5px] leading-5 text-pearl-200/50">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-300/80" aria-hidden />
            Accounts are for authorized resort personnel only. Credentials are hashed and sessions expire after 12
            hours.
          </p>
        </div>
      </div>
    </main>
  );
}
