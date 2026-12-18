"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  GitBranch,
  Info,
  Radio,
  Send,
  Waves,
  X,
} from "lucide-react";
import MagneticButton from "@/components/motion/Magnetic";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import { cn, relativeTime } from "@/lib/utils";
import type { Broadcast, OverviewPayload, Severity } from "@/lib/types";

const SEVERITY_META: Record<Severity, { label: string; tone: string; icon: typeof Info }> = {
  info: {
    label: "Info",
    tone: "border-seafoam-400/30 bg-seafoam-500/[0.07] text-seafoam-100",
    icon: Info,
  },
  warning: {
    label: "Warning",
    tone: "border-sand-400/35 bg-sand-400/[0.08] text-sand-100",
    icon: AlertTriangle,
  },
  critical: {
    label: "Critical",
    tone: "border-coral-400/40 bg-coral-400/[0.1] text-coral-100",
    icon: Radio,
  },
};

const MESSAGES = [
  {
    id: 1,
    from: "Liza Norman · People Ops",
    body: "Rafael's tower closes at 16:00 for the surge advisory. Please approve the patrol reassignment.",
    mine: false,
  },
  {
    id: 2,
    from: "You",
    body: "Approved. Two lifeguards move to beach patrol, one stays on the boardwalk line.",
    mine: true,
  },
  {
    id: 3,
    from: "Mylene Galendez · Housekeeping Lead",
    body: "Turndown team finished at 21:40 — that puts two attendants past the 8-hour mark. Flagged for overtime.",
    mine: false,
  },
];

export default function BroadcastInbox({ initial }: { initial: OverviewPayload }) {
  const { data, refresh } = useLiveOverview(initial);
  const toast = useToast();

  const [severity, setSeverity] = useState<Severity>("warning");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [zoneSlug, setZoneSlug] = useState<string>("all");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState(MESSAGES);
  const [draft, setDraft] = useState("");

  const swaps = useMemo(
    () => data.shifts.filter((s) => s.status === "swap_requested"),
    [data.shifts],
  );

  const sorted = useMemo(
    () =>
      [...data.broadcasts].sort((a, b) => {
        const weight = { critical: 0, warning: 1, info: 2 } as const;
        const diff = weight[a.severity] - weight[b.severity];
        if (diff !== 0) return diff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }),
    [data.broadcasts],
  );

  const send = async () => {
    if (title.trim().length < 4 || body.trim().length < 8) {
      toast.push({
        title: "Broadcast incomplete",
        description: "Add a clear title and a message of at least 8 characters.",
        tone: "warning",
      });
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          body,
          severity,
          zoneSlug: zoneSlug === "all" ? null : zoneSlug,
        }),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Broadcast dispatched" : "Broadcast rejected",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) {
        setTitle("");
        setBody("");
        await refresh();
      }
    } catch {
      toast.push({
        title: "Broadcast service offline",
        description: "The alert will be retried when the uplink returns.",
        tone: "critical",
      });
    } finally {
      setSending(false);
    }
  };

  const resolveSwap = async (id: number, status: "approved" | "scheduled") => {
    try {
      await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      toast.push({
        title: status === "approved" ? "Swap approved" : "Swap declined",
        description: `Request #${id} updated and the workers notified.`,
        tone: status === "approved" ? "success" : "info",
      });
      await refresh();
    } catch {
      toast.push({ title: "Could not reach the roster service", tone: "critical" });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Urgent broadcast &amp; inbox
        </p>
        <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.1rem)] font-bold leading-tight tracking-[-0.03em] text-[var(--fg-heading)]">
          Storm-tide alerts, swaps and lead messaging
        </h2>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-6">
          {/* Composer */}
          <section className="glass rounded-4xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
                Compose broadcast
              </h3>
              <Waves className="size-4 text-seafoam-300" aria-hidden />
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(["info", "warning", "critical"] as Severity[]).map((level) => {
                const meta = SEVERITY_META[level];
                const active = severity === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSeverity(level)}
                    aria-pressed={active}
                    className={cn(
                      "relative inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition-colors",
                      active ? meta.tone : "border-white/10 text-pearl-200/60 hover:border-white/25",
                    )}
                  >
                    <meta.icon className="size-3.5" aria-hidden />
                    {meta.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col gap-3.5">
              <div className="relative">
                <input
                  id="broadcast-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder=" "
                  className="peer h-12 w-full rounded-xl border border-white/12 bg-white/[0.03] px-3.5 pt-4 text-[13px] text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                />
                <label
                  htmlFor="broadcast-title"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-pearl-200/45 transition-all duration-200 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.14em]"
                >
                  Broadcast title
                </label>
              </div>

              <div className="relative">
                <textarea
                  id="broadcast-body"
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder=" "
                  rows={4}
                  className="peer w-full resize-none rounded-xl border border-white/12 bg-white/[0.03] px-3.5 pb-3 pt-6 text-[13px] leading-relaxed text-pearl-50 outline-none transition-colors focus:border-seafoam-400/60"
                />
                <label
                  htmlFor="broadcast-body"
                  className="pointer-events-none absolute left-3.5 top-4 text-[13px] text-pearl-200/45 transition-all duration-200 peer-focus:top-2 peer-focus:text-[10px] peer-focus:uppercase peer-focus:tracking-[0.14em] peer-focus:text-seafoam-300 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.14em]"
                >
                  Message for on-shift devices
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor="broadcast-zone"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/45"
                >
                  Target zone
                </label>
                <select
                  id="broadcast-zone"
                  value={zoneSlug}
                  onChange={(event) => setZoneSlug(event.target.value)}
                  className="h-10 rounded-xl border border-white/12 bg-ocean-800 px-3 text-[12.5px] text-pearl-50 outline-none focus:border-seafoam-400/60"
                >
                  <option value="all">Whole property</option>
                  {data.zones.map((zone) => (
                    <option key={zone.slug} value={zone.slug}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                <MagneticButton
                  onClick={() => void send()}
                  loading={sending}
                  size="md"
                  variant={severity === "critical" ? "sand" : "primary"}
                  icon={<Send className="size-3.5" aria-hidden />}
                  className="ml-auto"
                >
                  Dispatch alert
                </MagneticButton>
              </div>
            </div>
          </section>

          {/* Swap requests */}
          <section className="glass rounded-4xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
                Shift-swap requests
              </h3>
              <StatusPill className="border-sand-400/35 bg-sand-400/10 text-sand-200" dot="bg-sand-400">
                {swaps.length} waiting
              </StatusPill>
            </div>

            {swaps.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-pearl-200/35">
                No swap requests in the queue
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                <AnimatePresence initial={false}>
                  {swaps.map((swap) => (
                    <motion.li
                      key={swap.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 22 }}
                      transition={{ type: "spring", stiffness: 340, damping: 30 }}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-3"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-sand-400/25 bg-sand-400/10 text-sand-200">
                        <GitBranch className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-pearl-50">
                          {swap.workerName} · {swap.title}
                        </span>
                        <span className="block font-mono text-[10.5px] text-pearl-200/50">
                          {swap.startTime}–{swap.endTime} · {swap.shiftDate}
                        </span>
                      </span>
                      <span className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void resolveSwap(swap.id, "approved")}
                          className="grid size-9 place-items-center rounded-xl border border-seafoam-400/35 bg-seafoam-500/10 text-seafoam-200 transition-colors hover:bg-seafoam-500/20"
                          aria-label={`Approve swap for ${swap.workerName}`}
                        >
                          <Check className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => void resolveSwap(swap.id, "scheduled")}
                          className="grid size-9 place-items-center rounded-xl border border-white/12 text-pearl-200/60 transition-colors hover:border-coral-400/50 hover:text-coral-200"
                          aria-label={`Decline swap for ${swap.workerName}`}
                        >
                          <X className="size-4" aria-hidden />
                        </button>
                      </span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6">
          {/* Broadcast feed */}
          <section className="glass rounded-4xl p-5 sm:p-6">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
              Alert feed
            </h3>
            <ul className="mt-4 space-y-2.5">
              <AnimatePresence initial={false}>
                {sorted.map((broadcast: Broadcast) => {
                  const meta = SEVERITY_META[broadcast.severity];
                  return (
                    <motion.li
                      key={broadcast.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4 }}
                      className={cn("rounded-2xl border p-3.5", meta.tone)}
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 shrink-0">
                          <meta.icon className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold leading-snug">
                            {broadcast.title}
                          </p>
                          <p className="mt-1 text-[12px] leading-relaxed opacity-80">
                            {broadcast.body}
                          </p>
                          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] opacity-60">
                            {broadcast.author} · {relativeTime(broadcast.createdAt)}
                            {broadcast.zoneSlug
                              ? ` · ${data.zones.find((z) => z.slug === broadcast.zoneSlug)?.name ?? broadcast.zoneSlug}`
                              : " · whole property"}
                          </p>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </section>

          {/* Direct messaging */}
          <section className="glass flex flex-col rounded-4xl p-5 sm:p-6">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
              Supervisor direct line
            </h3>
            <ul className="mt-4 flex max-h-[240px] flex-col gap-2.5 overflow-y-auto pr-1">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.li
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className={cn(
                      "max-w-[85%] rounded-2xl border px-3.5 py-2.5",
                      message.mine
                        ? "self-end border-seafoam-400/30 bg-seafoam-500/12"
                        : "self-start border-white/10 bg-white/[0.03]",
                    )}
                  >
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-pearl-200/45">
                      {message.from}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-pearl-100">
                      {message.body}
                    </p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <form
              className="mt-4 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const text = draft.trim();
                if (!text) return;
                setMessages((prev) => [
                  ...prev,
                  { id: prev.length + 1, from: "You", body: text, mine: true },
                ]);
                setDraft("");
              }}
            >
              <label htmlFor="direct-message" className="sr-only">
                Message the duty supervisor
              </label>
              <input
                id="direct-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Message the duty supervisor…"
                className="h-11 flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 text-[13px] text-pearl-50 outline-none transition-colors placeholder:text-pearl-200/35 focus:border-seafoam-400/60"
              />
              <button
                type="submit"
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-seafoam-500 text-ocean-950 transition-transform duration-300 ease-spring hover:scale-105"
                aria-label="Send message"
              >
                <Send className="size-4" aria-hidden />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
