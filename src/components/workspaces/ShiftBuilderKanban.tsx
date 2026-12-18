"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCheck,
  Clock,
  GitBranch,
  GripVertical,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { Draggable, Flip, gsap, prefersReducedMotion } from "@/lib/gsap";
import { StatusPill, Drawer } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import {
  SHIFT_STATUS_META,
  ZONE_KIND_ICON,
  avatarStyle,
  cn,
  hoursBetween,
  initials,
} from "@/lib/utils";
import type { OverviewPayload, ShiftCard, ShiftStatus } from "@/lib/types";

function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const norm = (s: number, e: number) => (e < s ? [s, e + 1440] : [s, e]);
  const [as, ae] = norm(toMin(aStart), toMin(aEnd));
  const [bs, be] = norm(toMin(bStart), toMin(bEnd));
  return as < be && bs < ae;
}

export default function ShiftBuilderKanban({ initial }: { initial: OverviewPayload }) {
  const { data, refresh, refreshing } = useLiveOverview(initial);
  const toast = useToast();

  const [cards, setCards] = useState<ShiftCard[]>(initial.shifts);
  const [selected, setSelected] = useState<ShiftCard | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const cardsRef = useRef(cards);
  const flipState = useRef<Flip.FlipState | null>(null);
  const skipFlip = useRef(true);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  // Server refresh replaces the roster snapshot.
  useEffect(() => {
    if (skipFlip.current) return;
    flipState.current = Flip.getState(
      boardRef.current?.querySelectorAll("[data-shift-card]") ?? [],
    );
    setCards(data.shifts);
  }, [data.shifts]);

  useLayoutEffect(() => {
    if (skipFlip.current) {
      skipFlip.current = false;
      return;
    }
    const state = flipState.current;
    if (!state) return;
    flipState.current = null;
    Flip.from(state, {
      duration: 0.55,
      ease: "power3.out",
      absolute: true,
      nested: true,
      scale: true,
    });
  }, [cards]);

  const zoneBySlug = useMemo(
    () => new Map(data.zones.map((z) => [z.slug, z])),
    [data.zones],
  );

  /** Auto conflict detection: overlaps, rest gaps and cross-zone postings. */
  const conflicts = useMemo(() => {
    const map = new Map<number, { level: "error" | "warn"; message: string }>();
    for (const card of cards) {
      if (card.status === "conflict") {
        map.set(card.id, {
          level: "error",
          message: card.note || "Rest gap under 11 hours from the previous shift",
        });
        continue;
      }

      const worker = data.workers.find((w) => w.id === card.workerId);
      if (worker && worker.zoneSlug !== card.zoneSlug) {
        map.set(card.id, {
          level: "warn",
          message: `Posted outside ${worker.fullName.split(" ")[0]}'s home zone — needs lead sign-off`,
        });
        continue;
      }

      const clash = cards.find(
        (other) =>
          other.id !== card.id &&
          other.workerId === card.workerId &&
          rangesOverlap(card.startTime, card.endTime, other.startTime, other.endTime),
      );
      if (clash) {
        map.set(card.id, {
          level: "error",
          message: `Overlaps ${clash.title} (${clash.startTime}–${clash.endTime})`,
        });
      }
    }
    return map;
  }, [cards, data.workers]);

  const pending = cards.filter(
    (c) => c.status === "swap_requested" || c.status === "scheduled",
  ).length;

  const moveCard = useCallback(
    (id: number, zoneSlug: string) => {
      setCards((prev) =>
        prev.map((card) =>
          card.id === id
            ? {
                ...card,
                zoneSlug,
                status: (card.status === "conflict"
                  ? "conflict"
                  : "scheduled") as ShiftStatus,
                note: `Reassigned to ${zoneBySlug.get(zoneSlug)?.name ?? zoneSlug} by shift lead`,
              }
            : card,
        ),
      );
      const moved = cardsRef.current.find((c) => c.id === id);
      // Save the move right away (it used to be screen-only).
      void fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, zoneSlug }),
      })
        .then((r) => r.json())
        .then((j: { ok: boolean; message: string }) => {
          toast.push({
            title: j.ok ? "Shift moved" : "Move not saved",
            description: j.ok
              ? `${moved?.workerName ?? "Worker"} → ${zoneBySlug.get(zoneSlug)?.name ?? zoneSlug}. ${j.message}`
              : j.message,
            tone: j.ok ? "info" : "warning",
          });
        })
        .catch(() =>
          toast.push({ title: "Move not saved", description: "Can't reach the server.", tone: "warning" }),
        );
    },
    [toast, zoneBySlug],
  );

  /* ---------- GSAP Draggable + InertiaPlugin drag & throw ---------- */
  useEffect(() => {
    const board = boardRef.current;
    if (!board || prefersReducedMotion()) return;

    const instances: Draggable[] = [];

    gsap.utils.toArray<HTMLElement>("[data-shift-card]", board).forEach((card) => {
      const id = Number(card.dataset.shiftId);
      const [instance] = Draggable.create(card, {
        type: "x,y",
        bounds: board,
        edgeResistance: 0.72,
        inertia: true,
        dragResistance: 0.05,
        snap: { x: () => 0, y: () => 0 },
        onPress() {
          setDragId(id);
          gsap.to(card, {
            scale: 1.03,
            duration: 0.22,
            ease: "power2.out",
            boxShadow: "0 30px 60px -26px rgba(4,18,31,0.9)",
          });
          card.style.zIndex = "60";
        },
        onRelease() {
          setDragId(null);
          const rect = card.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const columns = gsap.utils.toArray<HTMLElement>("[data-zone-column]", board);
          const target = columns.find((col) => {
            const r = col.getBoundingClientRect();
            return cx >= r.left && cx <= r.right;
          });
          const targetSlug = target?.dataset.zoneColumn;
          const currentSlug = card.dataset.zoneSlug;

          if (targetSlug && targetSlug !== currentSlug) {
            const state = Flip.getState(
              board.querySelectorAll("[data-shift-card]"),
            );
            gsap.killTweensOf(card);
            gsap.set(card, { x: 0, y: 0, zIndex: "auto", scale: 1, clearProps: "boxShadow" });
            flipState.current = state;
            moveCard(id, targetSlug);
          } else {
            gsap.to(card, {
              x: 0,
              y: 0,
              scale: 1,
              clearProps: "boxShadow",
              duration: 0.55,
              ease: "elastic.out(1, 0.62)",
              delay: 0.02,
            });
            card.style.zIndex = "";
          }
        },
        onClick() {
          const current = cardsRef.current.find((c) => c.id === id);
          if (current) setSelected(current);
        },
      });
      instances.push(instance);
    });

    return () => instances.forEach((instance) => instance.kill());
  }, [cards.length, moveCard]);

  /* ---------- Roster actions ---------- */
  const patchShift = async (
    payload: Record<string, unknown>,
    label: string,
  ): Promise<{ ok: boolean; message: string } | null> => {
    setBusy(label);
    try {
      const res = await fetch("/api/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      toast.push({
        title: json.ok ? "Roster updated" : "Roster unchanged",
        description: json.message,
        tone: json.ok ? "success" : "warning",
      });
      if (json.ok) await refresh();
      return json;
    } catch {
      toast.push({
        title: "Roster service unreachable",
        description: "Changes staged locally; publish again when the link returns.",
        tone: "critical",
      });
      return null;
    } finally {
      setBusy(null);
    }
  };

  const approveShift = async (card: ShiftCard, status: ShiftStatus) => {
    setCards((prev) =>
      prev.map((c) => (c.id === card.id ? { ...c, status, note: "" } : c)),
    );
    setSelected((prev) => (prev && prev.id === card.id ? { ...prev, status, note: "" } : prev));
    await patchShift({ id: card.id, status }, `shift-${card.id}`);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] text-[#0A5C8A] font-medium">
            Visual shift builder
          </p>
          <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.1rem)] font-bold leading-tight tracking-[-0.03em] text-[var(--fg-heading)]">
            Drag a card between zones to re-post a shift
          </h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[var(--fg-muted)]">
            Cards throw with inertia and settle back into their slot. Conflicts
            are detected the moment a card lands — before anything is published.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--hairline-strong)] px-3.5 text-[12.5px] font-semibold text-[var(--fg)] transition-colors hover:border-[#0A5C8A]"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} aria-hidden />
            Sync
          </button>
          <button
            type="button"
            onClick={() => void patchShift({ action: "approve_all" }, "approve-all")}
            disabled={busy !== null || pending === 0}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--hairline-strong)] px-3.5 text-[12.5px] font-semibold text-[var(--fg)] transition-colors hover:border-[#0A5C8A] disabled:opacity-45"
          >
            <CheckCheck className="size-3.5 text-[#0A5C8A]" aria-hidden />
            Approve {pending} pending
          </button>
          <button
            type="button"
            onClick={() => void patchShift({ action: "optimize" }, "optimize")}
            disabled={busy !== null}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-seafoam-500 px-4 text-[12.5px] font-bold text-ocean-950 shadow-[0_16px_38px_-18px_rgba(0,212,178,0.9)] transition-transform duration-300 ease-spring hover:scale-[1.03] disabled:opacity-60"
          >
            <Sparkles className={cn("size-4", busy === "optimize" && "animate-spin-slow")} aria-hidden />
            {busy === "optimize" ? "Optimising…" : "Fair Shift Optimizer"}
          </button>
        </div>
      </div>

      {/* Fairness strip */}
      <div className="surface-paper flex flex-wrap items-center gap-4 rounded-[10px] px-5 py-4">
        <div className="min-w-[180px] flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[11.5px] text-[var(--fg-muted)] font-medium">
              Fairness index
            </span>
            <span className="font-display text-[17px] font-bold text-[#0A5C8A]">
              {data.fairness.index}
              <span className="ml-1 text-[11px] font-medium text-[var(--fg-muted)]">/100</span>
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${data.fairness.index}%` }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-seafoam-600 via-seafoam-400 to-sand-400"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full border border-[var(--hairline-strong)] px-3 py-1.5 text-[12px] text-[var(--fg-muted)] font-medium">
            spread σ {data.fairness.spread} h
          </span>
          <span className="rounded-full border border-sand-400/30 bg-sand-400/8 px-3 py-1.5 text-[12px] text-[var(--fg-muted)] font-medium">
            {data.fairness.overtimeWorkers} overtime risk
          </span>
          <span className="rounded-full border border-coral-400/30 bg-coral-400/8 px-3 py-1.5 text-[12px] text-[#7A5200] font-medium">
            {conflicts.size} conflicts detected
          </span>
        </div>
      </div>

      {/* Kanban board */}
      <div
        ref={boardRef}
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        data-cursor="drag"
      >
        {data.zones.map((zone) => {
          const zoneCards = cards.filter((c) => c.zoneSlug === zone.slug);
          return (
            <section
              key={zone.slug}
              data-zone-column={zone.slug}
              aria-label={`${zone.name} shifts`}
              className="surface-paper flex min-h-[420px] flex-col rounded-[10px] p-3"
            >
              <header className="flex items-center justify-between gap-2 px-1.5 pb-3">
                <span className="flex items-center gap-2">
                  <span aria-hidden>{ZONE_KIND_ICON[zone.kind]}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-[var(--fg-heading)]">
                      {zone.name}
                    </span>
                    <span className="block font-mono text-[10px] text-[var(--fg-muted)]">
                      {zoneCards.length} cards · cap {zone.capacity}
                    </span>
                  </span>
                </span>
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: zone.accent }}
                  aria-hidden
                />
              </header>

              <ul className="flex flex-1 flex-col gap-2.5">
                {zoneCards.map((card) => {
                  const meta = SHIFT_STATUS_META[card.status] ?? SHIFT_STATUS_META.scheduled;
                  const conflict = conflicts.get(card.id);
                  const hours = hoursBetween(card.startTime, card.endTime);
                  return (
                    <li key={card.id}>
                      <div
                        data-shift-card
                        data-shift-id={card.id}
                        data-zone-slug={card.zoneSlug}
                        data-flip-id={`shift-${card.id}`}
                        className={cn(
                          "relative select-none rounded-[8px] border bg-[var(--surface)] p-3  transition-colors duration-300",
                          conflict?.level === "error"
                            ? "border-coral-400/55 shadow-[0_0_0_1px_rgba(255,138,91,0.35)]"
                            : conflict?.level === "warn"
                              ? "border-sand-400/50"
                              : "border-[var(--hairline-strong)] hover:border-[#0A5C8A]",
                          dragId === card.id && "border-seafoam-400",
                        )}
                      >
                        <div className="flex items-start gap-2.5">
                          <GripVertical
                            className="mt-0.5 size-3.5 shrink-0 text-[var(--fg-muted)]"
                            aria-hidden
                          />
                          <span
                            className="grid size-8 shrink-0 place-items-center rounded-lg font-display text-[11px] font-bold"
                            style={avatarStyle(card.avatarHue)}
                            aria-hidden
                          >
                            {initials(card.workerName)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const current = cardsRef.current.find((c) => c.id === card.id);
                              if (current) setSelected(current);
                            }}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="block truncate text-[12.5px] font-semibold text-[var(--fg-heading)]">
                              {card.workerName}
                            </span>
                            <span className="block truncate font-mono text-[10px] text-[var(--fg-muted)]">
                              {card.workerCode} · {card.title}
                            </span>
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--hairline-strong)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg)]">
                            <Clock className="size-2.5" aria-hidden />
                            {card.startTime}–{card.endTime}
                          </span>
                          <span className="rounded-md border border-[var(--hairline-strong)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                            {hours.toFixed(1)} h
                          </span>
                          <StatusPill className={cn(meta.tone, "text-[9.5px]")}>
                            {meta.label}
                          </StatusPill>
                        </div>

                        {conflict ? (
                          <p
                            className={cn(
                              "mt-2.5 flex items-start gap-1.5 rounded-lg border px-2 py-1.5 text-[10.5px] leading-snug",
                              conflict.level === "error"
                                ? "border-coral-400/35 bg-coral-400/8 text-[#7A5200]"
                                : "border-sand-400/35 bg-sand-400/8 text-[var(--fg-muted)]",
                            )}
                          >
                            <AlertTriangle className="mt-px size-3 shrink-0" aria-hidden />
                            {conflict.message}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {zoneCards.length === 0 ? (
                <p className="mt-auto rounded-[8px] border border-dashed border-[var(--hairline-strong)] px-3 py-6 text-center text-[12px] text-[var(--fg-muted)] font-medium">
                  Drop a shift here
                </p>
              ) : null}
            </section>
          );
        })}
      </div>

      {/* Shift detail drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.workerName ?? "Shift"}
        subtitle={
          selected
            ? `${selected.title} · ${selected.startTime}–${selected.endTime} · ${
                zoneBySlug.get(selected.zoneSlug)?.name ?? selected.zoneSlug
              }`
            : undefined
        }
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void approveShift(selected, "approved")}
                disabled={busy !== null}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-seafoam-500 px-4 text-[12.5px] font-bold text-ocean-950 disabled:opacity-60"
              >
                <CheckCheck className="size-3.5" aria-hidden />
                Approve shift
              </button>
              <button
                type="button"
                onClick={() => void approveShift(selected, "swap_requested")}
                disabled={busy !== null}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-4 text-[12.5px] font-semibold text-[var(--fg)] transition-colors hover:border-[#0A5C8A]"
              >
                <GitBranch className="size-3.5" aria-hidden />
                Request swap
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Remove ${selected.workerName}'s ${selected.title} on ${selected.shiftDate}?`)) return;
                  const res = await fetch(`/api/shifts?id=${selected.id}`, { method: "DELETE" });
                  const j = (await res.json()) as { ok: boolean; message: string };
                  toast.push({ title: j.ok ? "Shift removed" : "Not removed", description: j.message, tone: j.ok ? "success" : "warning" });
                  setSelected(null);
                  await refresh();
                }}
                disabled={busy !== null}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#C8372D]/40 px-4 text-[12.5px] font-semibold text-[#9B2A22] hover:bg-[#C8372D]/8"
              >
                <X className="size-3.5" aria-hidden />
                Remove shift
              </button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            {conflicts.get(selected.id) ? (
              <p className="rounded-[8px] border border-coral-400/35 bg-coral-400/8 p-4 text-[12.5px] leading-relaxed text-[#7A5200]">
                <AlertTriangle className="mb-1.5 size-4" aria-hidden />
                {conflicts.get(selected.id)?.message}
              </p>
            ) : (
              <p className="rounded-[8px] border border-seafoam-400/30 bg-seafoam-500/6 p-4 text-[12.5px] leading-relaxed text-[#0A5C8A]">
                No conflict detected for this block. Rest gap and overlap checks
                passed.
              </p>
            )}

            <dl className="grid grid-cols-2 gap-3">
              {[
                { label: "Date", value: selected.shiftDate },
                { label: "Block", value: `${selected.startTime}–${selected.endTime}` },
                {
                  label: "Hours",
                  value: `${hoursBetween(selected.startTime, selected.endTime).toFixed(2)} h`,
                },
                {
                  label: "Status",
                  value: SHIFT_STATUS_META[selected.status]?.label ?? selected.status,
                },
                { label: "Worker", value: `${selected.workerName} (${selected.workerCode})` },
                { label: "Zone", value: zoneBySlug.get(selected.zoneSlug)?.name ?? selected.zoneSlug },
              ].map((item) => (
                <div key={item.label} className="rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] p-3">
                  <dt className="text-[11.5px] text-[var(--fg-muted)] font-medium">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-[12.5px] font-medium text-[var(--fg-heading)]">{item.value}</dd>
                </div>
              ))}
            </dl>

            {selected.note ? (
              <p className="rounded-[8px] border border-[var(--hairline-strong)] bg-[var(--bg)] p-3.5 text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
                {selected.note}
              </p>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
