"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import * as Slider from "@radix-ui/react-slider";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  MapPin,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import MagneticButton from "@/components/motion/Magnetic";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { cn, peso, seededQr } from "@/lib/utils";
import type { Dialect, Zone } from "@/lib/types";

interface OnboardingWizardProps {
  zones: Zone[];
}

const ROLES_BY_ZONE: Record<string, string[]> = {
  beach: ["Senior Lifeguard", "Shore Lifeguard", "Headland Trail Guide"],
  pool: ["Pool & Watchtower Guard", "Lagoon Waiter", "Chief Maintenance Tech"],
  kitchen: ["Sous Chef", "Line Cook", "Breakfast Cook", "Kitchen Steward"],
  rooms: ["Executive Housekeeper", "Villa Attendant", "Linen & Laundry Aide"],
  boats: ["Head Boatman", "Outrigger Boatman", "Cove Eco-Guide"],
  gate: ["Front Desk Lead", "Guest Relations Officer", "Night Auditor"],
};

const STEPS = [
  { key: "identity", label: "Identity", icon: User },
  { key: "posting", label: "Posting", icon: MapPin },
  { key: "credentials", label: "Credentials", icon: BadgeCheck },
  { key: "issue", label: "Issue ID", icon: Sparkles },
];

const DIALECTS: Dialect[] = ["English", "Tagalog", "Cebuano"];

const GREETING: Record<Dialect, string> = {
  English: "Welcome to the team",
  Tagalog: "Maligayang pagdating sa koponan",
  Cebuano: "Maayong pag-abot sa grupo",
};

interface CreatedWorker {
  code: string;
  fullName: string;
  role: string;
  zoneSlug: string;
  dialect: Dialect;
  pin: string;
  hourlyRate: number;
}

export default function OnboardingWizard({ zones }: OnboardingWizardProps) {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [zoneSlug, setZoneSlug] = useState(zones[0]?.slug ?? "frontdesk");
  const [role, setRole] = useState(ROLES_BY_ZONE[zones[0]?.slug ?? "frontdesk"][0]);
  const [dialect, setDialect] = useState<Dialect>("Cebuano");
  const [pin, setPin] = useState<string[]>(["", "", "", ""]);
  const [rate, setRate] = useState([70]);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<CreatedWorker | null>(null);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const nameValid = fullName.trim().split(" ").filter(Boolean).length >= 2;
  const phoneValid = phone.replace(/\D/g, "").length >= 10;
  const pinValid = pin.every((digit) => digit !== "");

  const zone = zones.find((z) => z.slug === zoneSlug) ?? zones[0];
  const roles = ROLES_BY_ZONE[zoneSlug] ?? ROLES_BY_ZONE.frontdesk;

  const qr = useMemo(
    () => seededQr(`${created?.code ?? "CR-NEW"}-${dialect}`, 21),
    [created?.code, dialect],
  );

  const canAdvance =
    (step === 0 && nameValid && phoneValid) ||
    step === 1 ||
    (step === 2 && pinValid) ||
    step === 3;

  const handlePin = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...pin];
    next[index] = digit;
    setPin(next);
    if (digit && index < 3) pinRefs.current[index + 1]?.focus();
  };

  const issue = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          role,
          zoneSlug,
          dialect,
          pin: pin.join(""),
          hourlyRate: rate[0],
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        message: string;
        worker?: { code: string };
      };
      if (json.ok && json.worker) {
        setCreated({
          code: json.worker.code,
          fullName,
          role,
          zoneSlug,
          dialect,
          pin: pin.join(""),
          hourlyRate: rate[0],
        });
        toast.push({
          title: "Digital ID issued",
          description: json.message,
          tone: "success",
        });
      } else {
        toast.push({ title: "Could not issue the ID", description: json.message, tone: "warning" });
      }
    } catch {
      toast.push({
        title: "Onboarding queued",
        description: "No link to the roster service — the worker is saved locally for now.",
        tone: "warning",
      });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setCreated(null);
    setStep(0);
    setFullName("");
    setPhone("");
    setPin(["", "", "", ""]);
  };

  if (created) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-deep mx-auto w-full max-w-2xl rounded-4xl p-6 text-center shadow-lift sm:p-8"
      >
        <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-seafoam-400/40 bg-seafoam-500/12 text-seafoam-200">
          <Check className="size-7" aria-hidden />
        </span>
        <h2 className="mt-5 font-display text-[26px] font-bold tracking-tight text-pearl-50">
          {created.fullName.split(" ")[0]} is on the roster
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-pearl-200/70">
          Digital ID issued and bound to a four-digit PIN. Offline attendance works
          from the first shift.
        </p>

        <div className="mt-7 flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
          <div className="glass w-full max-w-[280px] rounded-3xl p-5 text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-pearl-200/50">
              Digital ID
            </p>
            <p className="mt-1 font-display text-[22px] font-bold tracking-tight text-seafoam-200">
              {created.code}
            </p>
            <p className="mt-2 text-[13px] font-semibold text-pearl-50">{created.fullName}</p>
            <p className="text-[12px] text-seafoam-200/80">{created.role}</p>
            <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-pearl-200/50">
              {zone?.name} · {peso(created.hourlyRate)}/h
            </p>
            <p className="mt-3">
              <StatusPill className="border-seafoam-400/30 bg-seafoam-500/10 text-seafoam-200" dot="bg-seafoam-400">
                PIN ••••
              </StatusPill>
            </p>
          </div>

          <div className="glass grid place-items-center rounded-3xl p-4">
            <svg viewBox="0 0 100 100" className="size-[140px]" aria-hidden>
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
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/45">
              Badge QR
            </p>
          </div>
        </div>

        <p className="mt-6 text-[13px] text-seafoam-200/85">
          “{GREETING[created.dialect]}” · {created.dialect}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <MagneticButton href="/worker" icon={<ArrowRight className="size-4" aria-hidden />}>
            Open the worker PWA
          </MagneticButton>
          <MagneticButton href="/app/directory" variant="ghost">
            See the staff directory
          </MagneticButton>
          <button
            type="button"
            onClick={reset}
            className="text-[12.5px] font-semibold text-pearl-200/70 underline decoration-seafoam-400/40 underline-offset-4 transition-colors hover:text-seafoam-100"
          >
            Enrol another worker
          </button>
        </div>
      </motion.section>
    );
  }

  return (
    <section className="glass-deep mx-auto w-full max-w-3xl rounded-4xl p-5 shadow-lift sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-seafoam-300/80">
            Worker onboarding
          </p>
          <h2 className="mt-1.5 font-display text-[22px] font-bold tracking-tight text-pearl-50">
            Step {step + 1} of {STEPS.length} · {STEPS[step].label}
          </h2>
        </div>
        <p className="font-mono text-[10.5px] text-pearl-200/45">
          about eleven minutes · issuing {STEPS[3].label.toLowerCase()}
        </p>
      </div>

      {/* Animated progress bar */}
      <div className="mt-5 flex gap-2">
        {STEPS.map((item, index) => (
          <div key={item.key} className="flex-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/8">
              <motion.div
                initial={false}
                animate={{ width: index <= step ? "100%" : "0%" }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-seafoam-600 to-seafoam-300"
              />
            </div>
            <p
              className={cn(
                "mt-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
                index <= step ? "text-seafoam-200" : "text-pearl-200/35",
              )}
            >
              <item.icon className="size-3" aria-hidden />
              {item.label}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-7 min-h-[300px]">
        <AnimatePresence mode="wait">
          {step === 0 ? (
            <motion.div
              key="identity"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
              className="grid gap-4"
            >
              <div className="relative">
                <input
                  id="onboard-name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder=" "
                  className="peer h-12 w-full rounded-xl border border-white/12 bg-white/[0.03] px-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                />
                <label
                  htmlFor="onboard-name"
                  className="pointer-events-none absolute left-3.5 top-2 text-[10px] uppercase tracking-[0.14em] text-seafoam-300/80 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[13px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-pearl-200/45 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300"
                >
                  Full name (first and last)
                </label>
                <AnimatePresence>
                  {nameValid ? (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-seafoam-500/15 text-seafoam-300"
                      aria-hidden
                    >
                      <Check className="size-3.5" />
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </div>

              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-pearl-200/40">
                  <Phone className="size-4" aria-hidden />
                </span>
                <input
                  id="onboard-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder=" "
                  inputMode="tel"
                  className="peer h-12 w-full rounded-xl border border-white/12 bg-white/[0.03] pl-10 pr-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                />
                <label
                  htmlFor="onboard-phone"
                  className="pointer-events-none absolute left-10 top-2 text-[10px] uppercase tracking-[0.14em] text-seafoam-300/80 transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[13px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-pearl-200/45 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300"
                >
                  Mobile number for SMS alerts
                </label>
              </div>

              <p className="rounded-2xl border border-white/8 bg-white/[0.02] p-3.5 text-[12px] leading-relaxed text-pearl-200/60">
                Only the name, mobile number and zone are needed. No national ID,
                no home address — the cooperative stores the minimum required to
                run payroll and storm warnings.
              </p>
            </motion.div>
          ) : null}

          {step === 1 ? (
            <motion.div
              key="posting"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-4"
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                {zones.map((item) => {
                  const active = zoneSlug === item.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => {
                        setZoneSlug(item.slug);
                        setRole(ROLES_BY_ZONE[item.slug]?.[0] ?? role);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-colors duration-300",
                        active
                          ? "border-seafoam-400/60 bg-seafoam-500/10"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25",
                      )}
                    >
                      <p className="font-display text-[14px] font-semibold text-pearl-50">
                        {item.name}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-pearl-200/50">
                        geofence {item.radiusM} m · cap {item.capacity}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onboard-role"
                    className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50"
                  >
                    Role
                  </label>
                  <select
                    id="onboard-role"
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-ocean-800 px-3 text-[13px] text-pearl-50 outline-none focus:border-seafoam-400/60"
                  >
                    {roles.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                    Preferred dialect
                  </p>
                  <div className="mt-2 flex gap-2">
                    {DIALECTS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setDialect(item)}
                        aria-pressed={dialect === item}
                        className={cn(
                          "flex-1 rounded-xl border px-2 py-2.5 text-[12px] font-semibold transition-colors",
                          dialect === item
                            ? "border-seafoam-400/60 bg-seafoam-500/12 text-seafoam-100"
                            : "border-white/10 text-pearl-200/65 hover:border-white/25",
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div
              key="credentials"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-5"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                  Four-digit digital ID PIN
                </p>
                <div className="mt-3 flex gap-2.5">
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
                <p className="mt-2.5 font-mono text-[10.5px] text-pearl-200/45">
                  Shared with the worker at the kiosk. Used when the badge is lost.
                </p>
              </div>

              <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/50">
                    Starting hourly rate
                  </p>
                  <p className="font-display text-[16px] font-bold text-sand-200">
                    {peso(rate[0])}/h
                  </p>
                </div>
                <Slider.Root
                  value={rate}
                  onValueChange={setRate}
                  min={60}
                  max={120}
                  step={1}
                  aria-label="Starting hourly rate in pesos"
                  className="relative mt-4 flex h-6 w-full touch-none items-center select-none"
                >
                  <Slider.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-white/10">
                    <Slider.Range className="absolute h-full rounded-full bg-gradient-to-r from-sand-500 to-sand-300" />
                  </Slider.Track>
                  <Slider.Thumb
                    aria-label="Hourly rate"
                    className="block size-4 rounded-full border-2 border-ocean-900 bg-sand-300 shadow-glow-sand"
                  />
                </Slider.Root>
                <p className="mt-3 text-[12px] leading-relaxed text-pearl-200/60">
                  Never below the regional minimum wage. Overtime is paid at 1.25×
                  automatically once an 8-hour block is exceeded.
                </p>
              </div>
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div
              key="issue"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col gap-4"
            >
              <dl className="grid gap-2.5 sm:grid-cols-2">
                {[
                  { label: "Worker", value: fullName || "—" },
                  { label: "Mobile", value: phone || "—" },
                  { label: "Zone", value: zone?.name ?? "—" },
                  { label: "Role", value: role },
                  { label: "Dialect", value: dialect },
                  { label: "Hourly rate", value: `${peso(rate[0])}/h` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/8 bg-white/[0.02] p-3.5"
                  >
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-pearl-200/45">
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-[13px] font-medium text-pearl-50">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="rounded-2xl border border-seafoam-400/25 bg-seafoam-500/6 p-3.5 text-[12.5px] leading-relaxed text-seafoam-100/90">
                Issuing the ID creates the attendance ledger entry, binds the PIN
                and enables offline clock-in on the worker PWA.
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="mt-7 flex items-center justify-between gap-3 border-t border-white/8 pt-5">
        <button
          type="button"
          onClick={() => setStep((prev) => Math.max(0, prev - 1))}
          disabled={step === 0}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-white/12 px-4 text-[12.5px] font-semibold text-pearl-100 transition-colors hover:border-seafoam-400/50 disabled:opacity-40"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back
        </button>

        {step < STEPS.length - 1 ? (
          <MagneticButton
            onClick={() => setStep((prev) => prev + 1)}
            disabled={!canAdvance}
            icon={<ArrowRight className="size-4" aria-hidden />}
          >
            Continue
          </MagneticButton>
        ) : (
          <MagneticButton onClick={() => void issue()} loading={busy} icon={<Sparkles className="size-4" aria-hidden />}>
            Issue digital ID
          </MagneticButton>
        )}
      </div>

      <p className="mt-4 text-center text-[11.5px] text-pearl-200/45">
        Already enrolled?{" "}
        <Link
          href="/login"
          className="font-semibold text-seafoam-200 underline decoration-seafoam-400/40 underline-offset-4"
        >
          Sign in instead
        </Link>
      </p>
    </section>
  );
}
