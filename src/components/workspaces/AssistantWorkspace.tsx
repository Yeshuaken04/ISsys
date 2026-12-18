"use client";

import { useState } from "react";
import { Bot, Send } from "lucide-react";
import { useLiveOverview } from "@/lib/use-live";
import { cn } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

interface ChatMessage {
  id: number;
  role: "assistant" | "user";
  text: string;
}

const CHIPS = [
  "Sino ang kulang sa tao this Saturday?",
  "Ipakita ang pinaka-late this month",
  "Paano ibalanse ang Hapunan Rush?",
  "Sinong lifeguard ang malapit mag-expire ang certificate?",
];

export default function AssistantWorkspace({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: "assistant",
      text: "Magandang araw! I am the IS SYSTEM Assistant. Ask me in English or Taglish about staffing gaps, late arrivals, expiring 201 certificates, or Fairness Rebalance swaps.",
    },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);

  const buildReply = (prompt: string): string => {
    const q = prompt.toLowerCase();
    if (q.includes("kulang") || q.includes("saturday") || q.includes("gap")) {
      const under = data.zones
        .filter((z) => z.onDuty / Math.max(1, z.capacity) < 0.75)
        .map((z) => `${z.name} (${z.onDuty}/${z.capacity} duty)`)
        .join(", ");
      return `Base sa live roster ng AVEN Baybayin Cove, ang mga zone na kailangan ng dagdag-tao ngayong Sabado: ${under || "lahat ng zone ay sapat na"}. Rekomendasyon: ipasok si Maribel Toribio (bagong hire mula Brgy. Look) at i-rotate ang Hapunan Rush block mula kay Ramil papunta kay Joselito (−3.2h OT, +6 pts fairness).`;
    }
    if (q.includes("late") || q.includes("absent") || q.includes("punctual")) {
      const lates = data.attendance
        .filter((a) => a.status === "late" || a.status === "absent")
        .slice(0, 4)
        .map((a) => `${a.workerName} (${a.status.toUpperCase()} · ${a.zoneName})`)
        .join("; ");
      return `Sa 10-minute grace rule, may ${data.stats.late} late at ${data.stats.absent} absent today (team punctuality: ${data.stats.punctualityRate}%). Pangunahing tala: ${lates || "Walang late ngayon!"}. Tandaan na mas mataas ang late rate kapag Lunes at umuulan sa Sitio Dalampasigan.`;
    }
    if (q.includes("balanse") || q.includes("hapunan") || q.includes("fair")) {
      const suggestion =
        data.fairness.suggestions[0]?.label ??
        "Move Sat Hapunan Rush from Ramil to Joselito: −3.2h, +6 pts fairness";
      return `Ang kasalukuyang Team Fairness Index ay ${data.fairness.index}/100 (spread σ ${data.fairness.spread}h). Konkretong hakbang: "${suggestion}". Pindutin lang ang One-Click Rebalance sa Dashboard — walang naiiwan.`;
    }
    if (q.includes("cert") || q.includes("expire") || q.includes("lifeguard")) {
      const expiring = data.workers
        .filter((w) => w.certExpiry <= "2026-09-30" && w.certifications.length > 0)
        .slice(0, 4)
        .map((w) => `${w.fullName} (${w.certifications[0]} · exp. ${w.certExpiry})`)
        .join("; ");
      return `Mga 201 certifications na kailangan i-renew sa susunod na quarter: ${expiring}. Naka-iskedyul na ang paid Red Cross refresher sa Brgy. Look Hall.`;
    }
    return `Naka-sync sa AVEN Baybayin Cove ledger: ${data.stats.onSite}/${data.stats.scheduled} crew on duty, ${data.stats.localHirePct}% mula sa Brgy. Look at Sitio Dalampasigan, Fairness Index ${data.fairness.index}/100. Subukan ang isa sa mga mungkahi sa ibaba para sa mas detalyadong ulat.`;
  };

  const ask = (text: string) => {
    const clean = text.trim();
    if (!clean || streaming) return;
    const reply = buildReply(clean);
    const userId = Date.now();
    const botId = userId + 1;
    setMessages((prev) => [
      ...prev,
      { id: userId, role: "user", text: clean },
      { id: botId, role: "assistant", text: "" },
    ]);
    setInput("");
    setStreaming(true);

    // Smooth word-by-word streaming
    const words = reply.split(" ");
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 2;
      const chunk = words.slice(0, idx).join(" ");
      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, text: chunk } : m)),
      );
      if (idx >= words.length) {
        window.clearInterval(timer);
        setStreaming(false);
      }
    }, 38);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Workforce Query Desk · EN / Taglish
        </p>
        <h2 className="mt-1 font-display text-[clamp(1.6rem,3vw,2.1rem)] font-semibold text-[var(--fg-heading)]">
          IS SYSTEM Assistant
        </h2>
      </div>

      <section className="surface-paper flex min-h-[540px] flex-col rounded-[14px] p-5">
        <div className="flex flex-wrap gap-2 border-b border-[var(--hairline)] pb-4">
          {CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => ask(chip)}
              disabled={streaming}
              className="rounded-full border border-[var(--hairline-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--fg)] transition-colors hover:border-[#FF6B4A] hover:text-[#C73E20] disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>

        <ul className="mt-4 flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
          {messages.map((m) => (
            <li
              key={m.id}
              className={cn(
                "max-w-[82%] rounded-[12px] border px-4 py-3 text-[13.5px] leading-relaxed",
                m.role === "user"
                  ? "self-end border-[#0B2A3A] bg-[#0B2A3A] text-[#F8F5EE]"
                  : "self-start border-[var(--hairline)] bg-[var(--bg)] text-[var(--fg)]",
              )}
            >
              {m.role === "assistant" ? (
                <p className="mb-1 flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#1F7A8C]">
                  <Bot className="size-3.5" /> IS SYSTEM Ledger
                </p>
              ) : null}
              <p>{m.text || "…"}</p>
            </li>
          ))}
        </ul>

        <form
          className="mt-4 flex gap-2 border-t border-[var(--hairline)] pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Magtanong tungkol sa shift, late, o fairness…"
            className="tide-input h-11 flex-1 text-[13.5px] text-[var(--fg)]"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0B2A3A] px-5 text-[12.5px] font-semibold text-[#F8F5EE] disabled:opacity-50"
          >
            <Send className="size-3.5" /> Ask
          </button>
        </form>
      </section>
    </div>
  );
}
