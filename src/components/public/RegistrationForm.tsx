"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BadgeCheck, ShieldCheck } from "lucide-react";
import type { Department } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  token: string;
  tokenRecognized: boolean;
  zones: { slug: string; name: string }[];
  departments: Department[];
}

const STEPS = ["Personal", "Role & Zone", "Details", "Privacy & Review"] as const;

const inputCls =
  "w-full rounded-[10px] border border-[var(--hairline-strong)] bg-[var(--foam)] px-4 py-3 text-[15px] text-[var(--fg)] outline-none transition-colors placeholder:text-[var(--fg-muted)]/70 focus:border-[#1F7A8C] focus:ring-2 focus:ring-[#1F7A8C]/25";
const labelCls = "mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]";

export default function RegistrationForm({ token, tokenRecognized, zones, departments }: Props) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    role: "",
    department: "Housekeeping" as Department,
    zoneSlug: zones[0]?.slug ?? "gate",
    barangay: "",
    emergencyContact: "",
    certifications: "",
    photoConsent: false,
    dataConsent: false,
    sensitiveConsent: false,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const stepValid = useMemo(() => {
    switch (step) {
      case 0:
        return form.fullName.trim().split(" ").filter(Boolean).length >= 2 && form.phone.trim().length >= 7;
      case 1:
        return form.role.trim().length >= 2 && form.zoneSlug.length > 0;
      case 2:
        return form.barangay.trim().length >= 3;
      default:
        return form.dataConsent === true;
    }
  }, [step, form]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          role: form.role,
          department: form.department,
          zoneSlug: form.zoneSlug,
          barangay: form.barangay,
          emergencyContact: form.emergencyContact,
          certifications: form.certifications.split(",").map((s) => s.trim()).filter(Boolean),
          photoConsent: form.photoConsent,
          dataConsent: form.dataConsent,
          sensitiveConsent: form.sensitiveConsent,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      if (!res.ok || !json.ok) throw new Error(json.message);
      setDone(json.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed — try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <main className="surface-sand flex min-h-screen items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-paper w-full max-w-md rounded-[16px] p-8 text-center"
        >
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#7FC8B5]/25 text-[#14473A]">
            <BadgeCheck className="size-7" strokeWidth={1.6} />
          </span>
          <h1 className="mt-4 font-display text-[24px] font-bold text-[var(--fg-heading)]">Naka-submit na!</h1>
          <p className="mt-2 text-[14px] text-[var(--fg-muted)]">{done}</p>
          <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
            Keep your invite link · People Ops reviews within 1–2 days
          </p>
          <Link href="/" className="mt-6 inline-block text-[13px] font-semibold text-[#1F7A8C] hover:underline">
            ← Back to IS SYSTEM
          </Link>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="surface-sand min-h-screen px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-xl">
        <Link href="/" className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--fg-muted)] hover:text-[#1F7A8C]">
          ← IS SYSTEM · AVEN Baybayin Cove
        </Link>

        <div className="surface-paper mt-4 rounded-[18px] p-6 sm:p-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1F7A8C]">
            Employee self-registration
          </p>
          <h1 className="mt-1 font-display text-[clamp(1.7rem,4vw,2.2rem)] font-bold leading-tight text-[var(--fg-heading)]">
            Sumali sa <span className="italic text-[#1F7A8C]">AVEN team</span>
          </h1>
          {!tokenRecognized ? (
            <p className="mt-2 rounded-[8px] border border-[#A98B5B]/45 bg-[#C9AF82]/20 px-3 py-2 text-[12px] text-[#5A4426] dark:text-[#EFE3CC]">
              Demo mode — this invite token isn&apos;t in the seeded set, but you can still preview the full flow.
            </p>
          ) : null}

          {/* Stepper */}
          <ol className="mt-6 flex items-center gap-1.5" aria-label="Registration steps">
            {STEPS.map((label, i) => (
              <li key={label} className="flex flex-1 items-center gap-1.5">
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full font-mono text-[10px] font-bold",
                    i < step
                      ? "bg-[#2A7A68] text-white"
                      : i === step
                        ? "bg-[#0B2A3A] text-[#F8F5EE]"
                        : "border border-[var(--hairline-strong)] text-[var(--fg-muted)]",
                  )}
                  aria-current={i === step ? "step" : undefined}
                >
                  {i + 1}
                </span>
                <span className={cn("hidden font-mono text-[9px] uppercase tracking-[0.12em] sm:block", i === step ? "text-[var(--fg-heading)]" : "text-[var(--fg-muted)]")}>
                  {label}
                </span>
                {i < STEPS.length - 1 ? <span className="h-px flex-1 bg-[var(--hairline)]" /> : null}
              </li>
            ))}
          </ol>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6"
            >
              {step === 0 ? (
                <div className="space-y-4">
                  <div>
                    <label className={labelCls} htmlFor="rn">Full name *</label>
                    <input id="rn" className={inputCls} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="e.g. Maria Santos" autoComplete="name" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelCls} htmlFor="rp">Mobile number *</label>
                      <input id="rp" className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+63 9XX XXX XXXX" inputMode="tel" autoComplete="tel" />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="re">Email (optional)</label>
                      <input id="re" className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.ph" inputMode="email" autoComplete="email" />
                    </div>
                  </div>
                </div>
              ) : step === 1 ? (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelCls} htmlFor="rr">Position *</label>
                      <input id="rr" className={inputCls} value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="e.g. Villa Attendant" />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="rd">Department</label>
                      <select id="rd" className={inputCls} value={form.department} onChange={(e) => set("department", e.target.value as Department)}>
                        {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="rz">Preferred work zone</label>
                    <select id="rz" className={inputCls} value={form.zoneSlug} onChange={(e) => set("zoneSlug", e.target.value)}>
                      {zones.map((z) => <option key={z.slug} value={z.slug}>{z.name}</option>)}
                    </select>
                  </div>
                </div>
              ) : step === 2 ? (
                <div className="space-y-4">
                  <div>
                    <label className={labelCls} htmlFor="rb">Barangay / Sitio *</label>
                    <input id="rb" className={inputCls} value={form.barangay} onChange={(e) => set("barangay", e.target.value)} placeholder="e.g. Brgy. Look" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="rc">Emergency contact</label>
                    <input id="rc" className={inputCls} value={form.emergencyContact} onChange={(e) => set("emergencyContact", e.target.value)} placeholder="Name + mobile number" />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="rt">Certifications (comma-separated)</label>
                    <input id="rt" className={inputCls} value={form.certifications} onChange={(e) => set("certifications", e.target.value)} placeholder="e.g. TESDA NC II, Red Cross First Aid" />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3.5">
                    <input type="checkbox" checked={form.dataConsent} onChange={(e) => set("dataConsent", e.target.checked)} className="mt-1 size-4 accent-[#1F7A8C]" />
                    <span className="text-[13px] text-[var(--fg)]">
                      <strong>I consent to the processing of my personal data</strong> for attendance, scheduling and payroll records under RA 10173. <span className="text-[#C73E20]">Required</span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3.5">
                    <input type="checkbox" checked={form.photoConsent} onChange={(e) => set("photoConsent", e.target.checked)} className="mt-1 size-4 accent-[#1F7A8C]" />
                    <span className="text-[13px] text-[var(--fg)]">
                      <strong>I consent to photo use</strong> for my digital ID badge and internal directory.
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-3.5">
                    <input type="checkbox" checked={form.sensitiveConsent} onChange={(e) => set("sensitiveConsent", e.target.checked)} className="mt-1 size-4 accent-[#1F7A8C]" />
                    <span className="text-[13px] text-[var(--fg)]">
                      <strong>Optional sensitive fields</strong> (SSS, PhilHealth, TIN, medical) — leave unchecked if you prefer not to share.
                    </span>
                  </label>

                  <div className="rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">Review</p>
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px]">
                      <dt className="text-[var(--fg-muted)]">Name</dt><dd className="maskable font-semibold text-[var(--fg-heading)]">{form.fullName || "—"}</dd>
                      <dt className="text-[var(--fg-muted)]">Position</dt><dd className="maskable font-semibold text-[var(--fg-heading)]">{form.role || "—"} · {form.department}</dd>
                      <dt className="text-[var(--fg-muted)]">Barangay</dt><dd className="maskable font-semibold text-[var(--fg-heading)]">{form.barangay || "—"}</dd>
                      <dt className="text-[var(--fg-muted)]">Consents</dt>
                      <dd className="col-span-1 font-mono text-[11px] text-[var(--fg)]">
                        data {form.dataConsent ? "✓" : "✗"} · photo {form.photoConsent ? "✓" : "✗"} · sensitive {form.sensitiveConsent ? "✓" : "✗"}
                      </dd>
                    </dl>
                  </div>

                  {error ? <p className="rounded-[8px] bg-[#FF6B4A]/12 px-3 py-2 text-[12.5px] font-semibold text-[#9E2E16] dark:text-[#FFC1B3]">{error}</p> : null}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex items-center justify-between border-t border-[var(--hairline)] pt-4">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-30"
            >
              <ArrowLeft className="size-4" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                disabled={!stepValid}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0B2A3A] px-5 py-2.5 text-[13.5px] font-bold text-[#F8F5EE] transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                Continue <ArrowRight className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submit()}
                disabled={!stepValid || busy}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#FF6B4A] px-5 py-2.5 text-[13.5px] font-bold text-[#0B2A3A] transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <ShieldCheck className="size-4" /> {busy ? "Submitting…" : "Submit application"}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
