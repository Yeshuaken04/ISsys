"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Building2, Check, ReceiptText, Users } from "lucide-react";
import { StatusPill } from "@/components/motion/Overlays";
import { useToast } from "@/components/motion/Toast";
import { useLiveOverview } from "@/lib/use-live";
import { PRICING } from "@/lib/seed-data";
import { cn, formatDate, peso } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

const PROPERTIES = [
  { name: "Punta Serena Eco-Resort", seats: 24, plan: "Cooperative Cluster", status: "Active" },
  { name: "Coral Bay Micro-Resort", seats: 11, plan: "Micro-Resort", status: "Active" },
  { name: "Isla Verde Beach Inn", seats: 8, plan: "Micro-Resort", status: "Active" },
  { name: "Bagacay Dive Lodge", seats: 6, plan: "Micro-Resort", status: "Trial" },
];

const INVOICES = [
  { id: "INV-2026-08", period: "August 2026", amount: 5900, status: "Paid", date: "2026-08-05" },
  { id: "INV-2026-07", period: "July 2026", amount: 5900, status: "Paid", date: "2026-07-05" },
  { id: "INV-2026-06", period: "June 2026", amount: 5900, status: "Paid", date: "2026-06-05" },
  { id: "INV-2026-09", period: "September 2026", amount: 5900, status: "Due", date: "2026-09-05" },
];

export default function BillingPanel({ initial }: { initial: OverviewPayload }) {
  const { data } = useLiveOverview(initial);
  const toast = useToast();
  const [planKey, setPlanKey] = useState<string>("cluster");
  const [annual, setAnnual] = useState(false);

  const activeWorkers = data.workers.filter((w) => w.status === "active").length;
  const totalSeats = PROPERTIES.reduce((acc, p) => acc + p.seats, 0);
  const plan = PRICING.find((p) => p.key === planKey) ?? PRICING[1];
  const recurring = annual ? plan.annual : plan.monthly;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#1F7A8C]">
          Cooperative billing
        </p>
        <h2 className="mt-1.5 font-display text-[clamp(1.6rem,3.2vw,2.1rem)] font-bold leading-tight tracking-[-0.03em] text-[var(--fg-heading)]">
          One invoice for the whole cluster
        </h2>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[var(--fg-muted)]">
          Fees scale with active workers, not with rooms. Every property in the
          cooperative shares the same attendance and payroll ledger.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Active workers", value: activeWorkers, icon: Users, note: "billed seats this cycle" },
          { label: "Cluster seats", value: totalSeats, icon: Building2, note: `${PROPERTIES.length} properties` },
          { label: "Recurring fee", value: peso(recurring), icon: ReceiptText, note: annual ? "billed yearly" : "billed monthly" },
          { label: "Next invoice", value: "5 Sep", icon: ReceiptText, note: "auto-charged to the cooperative" },
        ].map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.06 }}
            className="glass rounded-3xl p-5"
          >
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-pearl-200/45">
              <item.icon className="size-3.5 text-seafoam-300" aria-hidden />
              {item.label}
            </p>
            <p className="mt-2 font-display text-[24px] font-bold leading-none tracking-tight text-pearl-50">
              {item.value}
            </p>
            <p className="mt-2 text-[11.5px] text-pearl-200/55">{item.note}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <section className="glass rounded-4xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
              Properties in Cluster B
            </h3>
            <button
              type="button"
              onClick={() => setAnnual((v) => !v)}
              className="rounded-full border border-white/12 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-pearl-200/70 transition-colors hover:border-seafoam-400/50 hover:text-seafoam-100"
            >
              {annual ? "Yearly billing" : "Monthly billing"}
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <caption className="sr-only">Properties, seats and plan per cooperative branch</caption>
              <thead>
                <tr className="border-b border-white/8">
                  {["Property", "Seats", "Plan", "Status"].map((head) => (
                    <th
                      key={head}
                      scope="col"
                      className="pb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/45"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PROPERTIES.map((property) => (
                  <tr key={property.name} className="border-b border-white/5 last:border-b-0">
                    <td className="py-3 pr-3 text-[12.5px] font-medium text-pearl-50">
                      {property.name}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12px] text-pearl-200/75">
                      {property.seats}
                    </td>
                    <td className="py-3 pr-3 text-[12px] text-pearl-200/70">{property.plan}</td>
                    <td className="py-3">
                      <StatusPill
                        className={
                          property.status === "Active"
                            ? "border-seafoam-500/35 bg-seafoam-500/10 text-seafoam-200"
                            : "border-sand-400/35 bg-sand-400/10 text-sand-200"
                        }
                        dot={property.status === "Active" ? "bg-seafoam-400" : "bg-sand-400"}
                      >
                        {property.status}
                      </StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 border-t border-white/8 pt-4">
            <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-pearl-200/45">
              Invoice history
            </h4>
            <ul className="mt-3 space-y-2">
              {INVOICES.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5"
                >
                  <span>
                    <span className="block text-[12.5px] font-medium text-pearl-50">
                      {invoice.id} · {invoice.period}
                    </span>
                    <span className="block font-mono text-[10.5px] text-pearl-200/50">
                      due {formatDate(invoice.date)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[12.5px] font-semibold text-pearl-100">
                      {peso(invoice.amount)}
                    </span>
                    <StatusPill
                      className={
                        invoice.status === "Paid"
                          ? "border-seafoam-500/35 bg-seafoam-500/10 text-seafoam-200"
                          : "border-sand-400/35 bg-sand-400/10 text-sand-200"
                      }
                    >
                      {invoice.status}
                    </StatusPill>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="glass rounded-4xl p-5 sm:p-6">
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-pearl-50">
            Change cooperative plan
          </h3>
          <ul className="mt-4 space-y-3">
            {PRICING.map((tier) => {
              const active = planKey === tier.key;
              return (
                <li key={tier.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setPlanKey(tier.key);
                      toast.push({
                        title: `${tier.name} selected`,
                        description: `New recurring fee ${peso(
                          annual ? tier.annual : tier.monthly,
                        )} per ${annual ? "year" : "month"}. Effective next cycle.`,
                        tone: "info",
                      });
                    }}
                    aria-pressed={active}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors duration-300",
                      active
                        ? "border-seafoam-400/60 bg-seafoam-500/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/25",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                        active
                          ? "border-seafoam-300 bg-seafoam-400 text-ocean-950"
                          : "border-white/20 text-transparent",
                      )}
                      aria-hidden
                    >
                      <Check className="size-3" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-display text-[14px] font-semibold text-pearl-50">
                          {tier.name}
                        </span>
                        <span className="font-mono text-[12px] text-peer-200 text-pearl-100">
                          {peso(annual ? tier.annual : tier.monthly)}
                          <span className="ml-1 text-[10px] text-pearl-200/45">
                            /{annual ? "yr" : "mo"}
                          </span>
                        </span>
                      </span>
                      <span className="mt-1 block text-[12px] leading-relaxed text-pearl-200/60">
                        {tier.blurb}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="mt-5 rounded-2xl border border-white/8 bg-white/[0.02] p-3.5 text-[12px] leading-relaxed text-pearl-200/60">
            Cooperative clusters are invoiced to the barangay tourism council, which
            then allocates the cost across properties by active seats. Nothing is
            charged per room or per season.
          </p>
        </section>
      </div>
    </div>
  );
}
