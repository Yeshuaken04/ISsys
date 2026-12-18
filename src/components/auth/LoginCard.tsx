"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";

const DEMO_ACCOUNTS = [
  { role: "Administrator", email: "admin@is-system.demo", password: "admin123" },
  { role: "Supervisor", email: "supervisor@is-system.demo", password: "super123" },
  { role: "Gate guard", email: "guard@is-system.demo", password: "guard123" },
];

export default function LoginCard({ next }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { mode?: string }) => {
        if (alive) setDemoMode(j.mode === "demo");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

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
        setError(json.message ?? "Sign-in failed. Try again.");
        setBusy(false);
        return;
      }
      // Full navigation so the new session cookie is sent with the very next
      // request (a client-side push could reuse a cached, signed-out tree).
      window.location.assign(json.redirect ?? "/app");
    } catch {
      setError("Can't reach the server. Check the connection and try again.");
      setBusy(false);
    }
  };

  return (
    <main id="main" className="grid min-h-screen bg-[var(--bg)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Gatehouse panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#14212B] p-12 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-md bg-[#F0B323] text-[15px] font-black text-[#14212B]">
              IS
            </span>
            <span className="leading-tight">
              <span className="block text-[17px] font-bold">IS SYSTEM</span>
              <span className="block text-[13px] text-[#8E9BA7]">AVEN Baybayin Cove Resort</span>
            </span>
          </div>
        </div>

        <div className="max-w-md">
          <h1 className="text-[40px] font-bold leading-[1.08] tracking-[-0.02em]">
            Every shift starts at the gate.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-[#C5CED6]">
            Staff badges and vehicle plates are checked at the barrier, and each entry and exit
            counts toward attendance. Schedules, assignments and evaluations are managed here too.
          </p>
        </div>

        {/* Barrier arm */}
        <svg viewBox="0 0 480 120" className="w-full max-w-lg" aria-hidden>
          <rect x="18" y="44" width="34" height="76" rx="4" fill="#1E3242" />
          <circle cx="35" cy="58" r="7" fill="#1E8E5A" />
          <defs>
            <pattern id="arm" width="36" height="16" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)">
              <rect width="18" height="16" fill="#F0B323" />
              <rect x="18" width="18" height="16" fill="#14212B" />
            </pattern>
          </defs>
          <rect x="46" y="50" width="420" height="16" rx="3" fill="url(#arm)" stroke="#F0B323" strokeWidth="1.5" />
          <line x1="0" y1="119" x2="480" y2="119" stroke="#1E3242" strokeWidth="2" />
        </svg>
      </section>

      {/* Sign-in form */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-9 place-items-center rounded-md bg-[#F0B323] text-[14px] font-black text-[#14212B]">IS</span>
            <span className="text-[17px] font-bold text-[var(--fg-heading)]">IS SYSTEM</span>
          </div>

          <h2 className="text-[26px] font-bold text-[var(--fg-heading)]">Sign in</h2>
          <p className="mt-1.5 text-[14.5px] text-[var(--fg-muted)]">
            Use the account an administrator created for you.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--fg-heading)]">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field h-11"
                placeholder="name@resort.ph"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--fg-heading)]">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <p role="alert" className="rounded-md border border-[#C8372D]/30 bg-[#C8372D]/8 px-3 py-2.5 text-[13.5px] text-[#9B2A22]">
                {error}
              </p>
            ) : null}

            <button type="submit" disabled={busy || !email || !password} className="btn btn-primary h-11 w-full text-[15px]">
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogIn className="size-4" aria-hidden />}
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-[13px] text-[var(--fg-muted)]">
            No account yet? Ask an administrator to create one for you in User accounts.
          </p>

          {demoMode ? (
            <div className="mt-8 rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] p-4">
              <p className="text-[13px] font-semibold text-[var(--fg-heading)]">Demo accounts</p>
              <p className="mt-0.5 text-[12.5px] text-[var(--fg-muted)]">
                Shown because no database is connected. Click one to fill the form.
              </p>
              <ul className="mt-3 divide-y divide-[var(--hairline)]">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.email}>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(a.email);
                        setPassword(a.password);
                        setError(null);
                      }}
                      className="flex w-full items-center justify-between gap-3 py-2 text-left text-[13px] hover:text-[#0A5C8A]"
                    >
                      <span className="font-semibold">{a.role}</span>
                      <span className="truncate font-mono text-[12px] text-[var(--fg-muted)]">{a.email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
