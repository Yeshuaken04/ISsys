"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Loader2, LogIn, ShieldCheck } from "lucide-react";

type Health = "checking" | "ok" | "degraded";

export default function LoginCard({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [health, setHealth] = useState<Health>("checking");
  const pwRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; mode?: string }) => {
        if (!alive) return;
        setHealth(j.ok === false ? "degraded" : "ok");
      })
      .catch(() => alive && setHealth("degraded"));
    return () => {
      alive = false;
    };
  }, []);

  const fail = (msg: string) => {
    setError(msg);
    setShake((n) => n + 1);
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next }),
        credentials: "same-origin",
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        redirect?: string;
      };
      if (!res.ok || !json.ok) {
        fail(json.message ?? "Sign-in failed. Try again.");
        return;
      }
      // Full navigation so the new session cookie is sent with the very next
      // request (a client-side push could reuse a cached, signed-out tree).
      window.location.assign(json.redirect ?? "/app");
    } catch {
      fail("Can't reach the server. Check the connection and try again.");
    }
  };

  const healthLabel =
    health === "checking" ? "Checking system…" : health === "ok" ? "System online" : "Demo mode";
  const healthDot =
    health === "checking" ? "bg-[#C9AF82] animate-pulse" : health === "ok" ? "bg-[#4ADE80]" : "bg-[#F0B323]";

  return (
    <main id="main" className="relative min-h-screen overflow-hidden bg-[#0A1A26] text-white">
      {/* Animated ocean backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,#10374E_0%,#0A1A26_55%,#07131D_100%)]" />
        <div className="login-blob login-blob-a absolute -left-32 top-[-10%] size-[480px] rounded-full bg-[#1F7A8C]/25 blur-[110px]" />
        <div className="login-blob login-blob-b absolute -right-40 bottom-[-15%] size-[520px] rounded-full bg-[#C9AF82]/15 blur-[120px]" />
        <div className="login-blob login-blob-c absolute left-[30%] top-[55%] size-[380px] rounded-full bg-[#2A9D8F]/15 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_45%,transparent_40%,rgba(4,10,16,.55)_100%)]" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-5 sm:px-10">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#F0B323] text-[15px] font-black text-[#14212B] shadow-lg shadow-[#F0B323]/20">
              IS
            </span>
            <span className="leading-tight">
              <span className="block text-[16px] font-bold tracking-tight">AVEN CREMS</span>
              <span className="block text-[12px] text-[#8E9BA7]">Coastal Resort Employee Management</span>
            </span>
          </div>
          <span
            className={`hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[12.5px] font-medium backdrop-blur-md sm:flex ${
              health === "ok" ? "text-[#9BE3C0]" : health === "degraded" ? "text-[#F0B323]" : "text-[#8E9BA7]"
            }`}
          >
            <span className={`size-2 rounded-full ${healthDot}`} />
            {healthLabel}
          </span>
        </header>

        {/* Center card */}
        <div className="flex flex-1 items-center justify-center px-5 pb-16 pt-6">
          <div
            key={shake}
            className={`login-card w-full max-w-[420px] rounded-3xl border border-white/12 bg-white/[0.07] p-7 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:p-9 ${
              shake ? "login-shake" : ""
            }`}
          >
            <div className="mb-7">
              <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#7FC8B5]">
                Secure sign in
              </p>
              <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight">
                Welcome back to the cove
              </h1>
              <p className="mt-1.5 text-[14px] text-[#B8CED6]">
                Sign in with the work account your administrator created.
              </p>
            </div>

            <form onSubmit={submit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-[13px] font-semibold text-[#DCE7EE]">
                  Work email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="login-input h-12 w-full rounded-xl border border-white/12 bg-white/[0.06] px-4 text-[15px] text-white placeholder-[#6B7C89] outline-none transition focus:border-[#7FC8B5]/60 focus:bg-white/[0.09] focus:ring-2 focus:ring-[#7FC8B5]/20"
                  placeholder="name@avenresort.ph"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-[13px] font-semibold text-[#DCE7EE]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    ref={pwRef}
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) =>
                      setCaps(e.getModifierState?.("CapsLock") ?? false)
                    }
                    onBlur={() => setCaps(false)}
                    className="login-input h-12 w-full rounded-xl border border-white/12 bg-white/[0.06] px-4 pr-11 text-[15px] text-white outline-none transition focus:border-[#7FC8B5]/60 focus:bg-white/[0.09] focus:ring-2 focus:ring-[#7FC8B5]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-[#8E9BA7] transition hover:bg-white/10 hover:text-white"
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {caps ? (
                  <p className="mt-1.5 text-[12px] font-medium text-[#F0B323]">Caps Lock is on</p>
                ) : null}
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-[#FF6B4A]/30 bg-[#FF6B4A]/10 px-3.5 py-2.5 text-[13.5px] text-[#FFC1B3]"
                >
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={busy || !email || !password}
                className="login-btn group relative mt-1 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#F0B323] text-[15px] font-bold text-[#14212B] transition enabled:hover:bg-[#F6C445] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="login-btn-shine pointer-events-none absolute inset-0" aria-hidden />
                {busy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <LogIn className="size-4 transition-transform group-enabled:group-hover:translate-x-0.5" aria-hidden />
                )}
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>

            <div className="mt-6 flex items-center gap-3 text-[12.5px] text-[#8E9BA7]">
              <ShieldCheck className="size-4 shrink-0 text-[#7FC8B5]" aria-hidden />
              <p>
                Passwords are hashed and every sign-in is written to the audit log.{" "}
                <a href="/signup" className="font-semibold text-[#7FC8B5] underline-offset-2 hover:underline">
                  Create an account
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="px-6 pb-6 text-center text-[12px] text-[#5C6B78] sm:px-10">
          AVEN Baybayin Cove Resort · CREMS · Coastal Resort Employee Management &amp; Monitoring
        </footer>
      </div>
    </main>
  );
}
