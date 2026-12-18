"use client";

import { useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import * as Switch from "@radix-ui/react-switch";
import * as Slider from "@radix-ui/react-slider";
import { motion } from "framer-motion";
import {
  Bell,
  Download,
  Globe2,
  Lock,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import MagneticButton from "@/components/motion/Magnetic";
import { useToast } from "@/components/motion/Toast";
import { cn } from "@/lib/utils";
import type { Dialect } from "@/lib/types";

const TAB_LIST = [
  { key: "profile", label: "Profile", icon: User },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "locale", label: "Language", icon: Globe2 },
  { key: "privacy", label: "Privacy", icon: Lock },
];

const DIALECTS: { key: Dialect; greeting: string; note: string }[] = [
  {
    key: "English",
    greeting: "Good morning — your shift starts at 06:00.",
    note: "Default for audit exports and municipal reports.",
  },
  {
    key: "Tagalog",
    greeting: "Magandang umaga — ang shift mo ay nagsisimula ng 06:00.",
    note: "Used for payroll notices in Luzon clusters.",
  },
  {
    key: "Cebuano",
    greeting: "Maayong buntag — magsugod ang imong shift sa 06:00.",
    note: "Recommended for Visayas and Mindanao properties.",
  },
];

export default function SettingsPanel() {
  const toast = useToast();
  const [tab, setTab] = useState("profile");
  const [dialect, setDialect] = useState<Dialect>("Cebuano");
  const [retention, setRetention] = useState([90]);
  const [alerts, setAlerts] = useState({
    storm: true,
    swaps: true,
    tips: false,
    digest: true,
  });
  const [continuousTracking, setContinuousTracking] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Account &amp; settings
        </p>
        <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.1rem)] font-bold leading-tight tracking-[-0.03em] text-[var(--fg-heading)]">
          Preferences for this device and role
        </h2>
      </div>

      <Tabs.Root value={tab} onValueChange={setTab} className="glass rounded-4xl p-5 sm:p-6">
        <Tabs.List
          className="relative flex flex-wrap gap-1.5 border-b border-white/8 pb-3"
          aria-label="Settings sections"
        >
          {TAB_LIST.map((item) => (
            <Tabs.Trigger
              key={item.key}
              value={item.key}
              className={cn(
                "relative inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition-colors",
                tab === item.key ? "text-ocean-950" : "text-pearl-200/65 hover:text-pearl-50",
              )}
            >
              {tab === item.key ? (
                <motion.span
                  layoutId="settings-underline"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-full bg-seafoam-400"
                />
              ) : null}
              <item.icon className="size-3.5" aria-hidden />
              {item.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <div className="pt-6">
          {/* Profile */}
          <Tabs.Content value="profile" className="flex flex-col gap-4 outline-none">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { id: "settings-name", label: "Full name", value: "Liza Norman" },
                { id: "settings-role", label: "Role", value: "People Ops Lead" },
                { id: "settings-email", label: "Work email", value: "liza@punktaserena.ph" },
                { id: "settings-branch", label: "Branch", value: "Punta Serena Eco-Resort" },
              ].map((field) => (
                <div key={field.id} className="relative">
                  <input
                    id={field.id}
                    defaultValue={field.value}
                    placeholder=" "
                    className="peer h-12 w-full rounded-xl border border-white/12 bg-white/[0.03] px-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                  />
                  <label
                    htmlFor={field.id}
                    className="pointer-events-none absolute left-3.5 top-2 text-[10px] uppercase tracking-[0.14em] text-[#1F7A8C] transition-all duration-200 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-[13px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:text-pearl-200/45 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300"
                  >
                    {field.label}
                  </label>
                </div>
              ))}
            </div>
            <p className="rounded-2xl border border-white/8 bg-white/[0.02] p-3.5 text-[12.5px] leading-relaxed text-pearl-200/65">
              Profile changes are written to the audit trail with your worker code
              so that payroll disputes can be traced back to a person, not a
              shared login.
            </p>
          </Tabs.Content>

          {/* Notifications */}
          <Tabs.Content value="notifications" className="flex flex-col gap-3 outline-none">
            {(
              [
                { key: "storm" as const, label: "Storm-surge & tide alerts", note: "Critical broadcasts bypass quiet hours." },
                { key: "swaps" as const, label: "Shift-swap requests", note: "Ping when a worker asks to trade a block." },
                { key: "tips" as const, label: "Tip-sharing ledger updates", note: "Daily digest of the service-charge split." },
                { key: "digest" as const, label: "Overnight fairness digest", note: "Fairness index and overtime summary at 05:00." },
              ]
            ).map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3.5"
              >
                <div>
                  <p className="text-[13px] font-semibold text-pearl-50">{row.label}</p>
                  <p className="mt-0.5 text-[12px] text-pearl-200/60">{row.note}</p>
                </div>
                <Switch.Root
                  checked={alerts[row.key]}
                  onCheckedChange={(checked) =>
                    setAlerts((prev) => ({ ...prev, [row.key]: checked }))
                  }
                  aria-label={row.label}
                  className="relative h-7 w-[52px] shrink-0 rounded-full border border-white/12 bg-ocean-950/70 transition-colors data-[state=checked]:border-seafoam-400/60 data-[state=checked]:bg-seafoam-500/25"
                >
                  <Switch.Thumb className="block size-5 translate-x-1 rounded-full bg-pearl-100 shadow-md transition-transform duration-300 ease-spring data-[state=checked]:translate-x-[26px] data-[state=checked]:bg-seafoam-300" />
                </Switch.Root>
              </div>
            ))}
          </Tabs.Content>

          {/* Locale */}
          <Tabs.Content value="locale" className="flex flex-col gap-3 outline-none">
            <div className="grid gap-3 sm:grid-cols-3">
              {DIALECTS.map((item) => {
                const active = dialect === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setDialect(item.key)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-colors duration-300",
                      active
                        ? "border-seafoam-400/60 bg-seafoam-500/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25",
                    )}
                  >
                    <p className="font-display text-[14px] font-semibold text-pearl-50">
                      {item.key}
                    </p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-pearl-200/65">
                      {item.note}
                    </p>
                    {active ? (
                      <motion.p
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 rounded-xl border border-seafoam-400/25 bg-ocean-950/50 px-3 py-2 text-[12px] leading-relaxed text-seafoam-100"
                      >
                        “{item.greeting}”
                      </motion.p>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-pearl-200/40">
              Applies to worker notifications, payslip labels and PWA copy.
            </p>
          </Tabs.Content>

          {/* Privacy */}
          <Tabs.Content value="privacy" className="flex flex-col gap-4 outline-none">
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-[13px] font-semibold text-pearl-50">
                    <ShieldCheck className="size-4 text-seafoam-300" aria-hidden />
                    Location capture at punch only
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-pearl-200/60">
                    Continuous tracking is disabled by default and cannot be enabled
                    without a signed cooperative resolution.
                  </p>
                </div>
                <Switch.Root
                  checked={continuousTracking}
                  onCheckedChange={setContinuousTracking}
                  disabled
                  aria-label="Continuous location tracking (locked off)"
                  className="relative h-7 w-[52px] shrink-0 rounded-full border border-white/12 bg-ocean-950/70 opacity-50"
                >
                  <Switch.Thumb className="block size-5 translate-x-1 rounded-full bg-pearl-200/60" />
                </Switch.Root>
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] font-semibold text-pearl-50">
                  GPS evidence retention
                </p>
                <span className="font-mono text-[12px] text-seafoam-200">
                  {retention[0]} days
                </span>
              </div>
              <Slider.Root
                value={retention}
                onValueChange={setRetention}
                min={7}
                max={365}
                step={1}
                aria-label="GPS evidence retention in days"
                className="relative mt-4 flex h-6 w-full touch-none items-center select-none"
              >
                <Slider.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-white/10">
                  <Slider.Range className="absolute h-full rounded-full bg-gradient-to-r from-seafoam-600 to-seafoam-300" />
                </Slider.Track>
                <Slider.Thumb
                  aria-label="Retention days"
                  className="block size-4 rounded-full border-2 border-ocean-900 bg-seafoam-300 shadow-glow"
                />
              </Slider.Root>
              <p className="mt-3 text-[12px] leading-relaxed text-pearl-200/60">
                Coordinates are discarded after this window. Hours, method and zone
                stay on the ledger for the statutory seven years.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                toast.push({
                  title: "Data export queued",
                  description: "A CSV of attendance evidence will be emailed to your work address.",
                  tone: "info",
                })
              }
              className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full border border-white/12 px-4 text-[12.5px] font-semibold text-pearl-100 transition-colors hover:border-seafoam-400/50"
            >
              <Download className="size-4" aria-hidden />
              Export my attendance evidence
            </button>
          </Tabs.Content>
        </div>

        <div className="mt-6 flex justify-end border-t border-white/8 pt-5">
          <MagneticButton
            onClick={() =>
              toast.push({
                title: "Settings saved",
                description: `Dialect set to ${dialect}; GPS evidence kept for ${retention[0]} days.`,
                tone: "success",
              })
            }
            icon={<Save className="size-4" aria-hidden />}
          >
            Save preferences
          </MagneticButton>
        </div>
      </Tabs.Root>
    </div>
  );
}
