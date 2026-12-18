"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, RefreshCw, Search } from "lucide-react";
import Marquee from "@/components/motion/Marquee";
import { TideDivider, TideMark } from "@/components/motion/TideLine";
import { FAQS, PARTNER_LOGOS, PRICING, TESTIMONIALS } from "@/lib/seed-data";
import { avatarStyle, cn, initials, peso } from "@/lib/utils";
import type { OverviewPayload } from "@/lib/types";

/**
 * Signature Moment #7 (Interactive Landing Preview) — FAIRNESS GAUGE
 * Shows tide-level workload gauges for Ramil, Joselito, Ate Liza & Kuya Jun,
 * with a one-click "Rebalance" animation moving Sat Hapunan Rush cleanly.
 */
export function FairnessPreviewSection({ overview }: { overview: OverviewPayload }) {
  const [rebalanced, setRebalanced] = useState(false);

  const staff = rebalanced
    ? [
        { name: "Ramil Pangilinan", role: "Sous Chef · Kusina", hours: 40.8, target: 40, score: 92, tag: "−3.2h OT relieved" },
        { name: "Joselito Dizon", role: "Line Cook · Sitio Lawis", hours: 40.2, target: 40, score: 95, tag: "+3.2h steady pay" },
        { name: "Ate Liza Mendoza", role: "Front Desk Lead · Brgy. Look", hours: 40.0, target: 40, score: 94, tag: "Balanced" },
        { name: "Kuya Jun Cabalza", role: "Senior Lifeguard · Beach", hours: 39.6, target: 40, score: 96, tag: "Balanced" },
      ]
    : [
        { name: "Ramil Pangilinan", role: "Sous Chef · Kusina", hours: 44.0, target: 40, score: 67, tag: "Overtime streak" },
        { name: "Joselito Dizon", role: "Line Cook · Sitio Lawis", hours: 37.0, target: 40, score: 76, tag: "Under-target" },
        { name: "Ate Liza Mendoza", role: "Front Desk Lead · Brgy. Look", hours: 40.0, target: 40, score: 89, tag: "Balanced" },
        { name: "Kuya Jun Cabalza", role: "Senior Lifeguard · Beach", hours: 39.6, target: 40, score: 93, tag: "Balanced" },
      ];

  const teamScore = rebalanced ? 94.3 : Math.min(88.3, overview.fairness.index || 84.7);

  return (
    <section id="fairness" className="mx-auto w-full max-w-[1380px] px-5 py-24 sm:px-8 sm:py-32">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
            (04) Workload Fairness Index
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.02] text-[var(--fg-heading)]">
            Replace <em className="italic font-normal">palakasan</em> with visible math.
          </h2>
          <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.68] text-[var(--fg)]">
            Every employee&apos;s tide gauge blends four real signals: hours vs. target
            (50%), weekend shifts (20%), holiday shifts (20%), and night shifts (10%).
            Before publishing Saturday&apos;s schedule, IS SYSTEM suggests concrete swaps so no
            single worker carries the cove alone.
          </p>

          <div className="surface-paper mt-7 rounded-[14px] p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                Suggested swap
              </span>
              <span className="tide-tag rotate-1 text-[#0B2A3A]">Walang naiiwan.</span>
            </div>
            <p className="mt-3 font-display text-[17px] font-medium text-[var(--fg-heading)]">
              &ldquo;Move Sat Hapunan Rush from Ramil to Joselito: −3.2h, +6 pts fairness.&rdquo;
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRebalanced((v) => !v)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#FF6B4A] px-5 text-[13px] font-bold text-[#0B2A3A] transition-transform duration-240 ease-swell hover:-translate-y-0.5"
              >
                <RefreshCw
                  className={cn("size-4 transition-transform duration-480", rebalanced && "rotate-180")}
                  strokeWidth={1.8}
                  aria-hidden
                />
                {rebalanced ? "Reset preview" : "Rebalance shifts"}
              </button>
              <Link
                href="/app/dashboard"
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#1F7A8C] underline underline-offset-4"
              >
                Open live Fairness Engine <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        {/* Right 7 columns: Tide-level workload gauges */}
        <div className="lg:col-span-7">
          <div className="surface-paper rounded-[14px] p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--fg-muted)]">
                  AVEN Baybayin Cove · Team Fairness Index
                </p>
                <motion.p
                  key={teamScore}
                  initial={{ y: 8, opacity: 0.4 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.24 }}
                  className="editorial-numeral mt-1 text-[52px] font-semibold text-[var(--fg-heading)]"
                >
                  {teamScore}
                  <span className="ml-1 text-[20px] font-normal text-[var(--fg-muted)]">
                    / 100
                  </span>
                </motion.p>
              </div>
              <span
                className={cn(
                  "rounded-[2px] border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]",
                  rebalanced
                    ? "border-[#2A7A68]/40 bg-[#7FC8B5]/25 text-[#14473A]"
                    : "border-[#C73E20]/40 bg-[#FF6B4A]/15 text-[#9E2E16]",
                )}
              >
                {rebalanced ? "● Balanced · +6 pts" : "▲ Rebalance Ready"}
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {staff.map((person) => {
                const fillPct = Math.min(100, (person.hours / 48) * 100);
                const over = person.hours > 41;
                return (
                  <motion.div
                    layout
                    key={person.name}
                    transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                    className="relative overflow-hidden rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)]/60 p-4"
                  >
                    {/* Animated tide water level behind card */}
                    <motion.div
                      animate={{ height: `${fillPct}%` }}
                      transition={{ duration: 0.48, ease: [0.34, 1.45, 0.64, 1] }}
                      className={cn(
                        "pointer-events-none absolute inset-x-0 bottom-0 opacity-20",
                        over ? "bg-[#FF6B4A]" : "bg-[#7FC8B5]",
                      )}
                      aria-hidden
                    />
                    <div className="relative">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-[16px] font-semibold text-[var(--fg-heading)]">
                            {person.name}
                          </p>
                          <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--fg-muted)]">
                            {person.role}
                          </p>
                        </div>
                        <span className="font-mono text-[13px] font-bold text-[var(--fg-heading)]">
                          {person.score}
                        </span>
                      </div>
                      <div className="mt-5 flex items-baseline justify-between font-mono text-[11px]">
                        <span className="text-[var(--fg)]">
                          <strong>{person.hours.toFixed(1)}h</strong> / {person.target}h wk
                        </span>
                        <span className={over ? "text-[#C73E20] font-semibold" : "text-[#1F7A8C]"}>
                          {person.tag}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Local worker voices + Partner Marquee (editorial asymmetric quotes). */
export function VoicesAndPartnersSection() {
  const [active, setActive] = useState(0);
  const current = TESTIMONIALS[active];

  return (
    <section className="border-y border-[var(--hairline)] bg-[var(--surface)] py-20 sm:py-28">
      <div className="mx-auto w-full max-w-[1380px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
              (05) Barangay Voices
            </p>
            <h2 className="mt-3 font-display text-[clamp(1.9rem,3.6vw,2.8rem)] font-semibold leading-[1.04] text-[var(--fg-heading)]">
              Hear it from the people who keep the cove alive.
            </h2>
            <div className="mt-6 flex flex-wrap gap-2">
              {TESTIMONIALS.map((t, i) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  className={cn(
                    "rounded-[2px] border px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors duration-120",
                    active === i
                      ? "border-[#0B2A3A] bg-[#0B2A3A] text-[#F8F5EE]"
                      : "border-[var(--hairline-strong)] text-[var(--fg-muted)] hover:border-[#1F7A8C]",
                  )}
                >
                  {t.name.split(" ").slice(0, 2).join(" ")}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.figure
                key={current.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-[14px] border border-[var(--hairline)] bg-[var(--bg)] p-6 sm:p-10"
              >
                <TideMark className="w-14" color="#1F7A8C" />
                <blockquote className="mt-5 font-display text-[clamp(1.25rem,2.4vw,1.85rem)] font-normal leading-[1.38] text-[var(--fg-heading)]">
                  &ldquo;{current.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-[var(--hairline)] pt-5">
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-[2px] font-display text-[14px] font-bold"
                    style={avatarStyle(current.hue)}
                    aria-hidden
                  >
                    {initials(current.name)}
                  </span>
                  <div>
                    <p className="font-display text-[15px] font-semibold text-[var(--fg-heading)]">
                      {current.name}
                    </p>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                      {current.role}
                    </p>
                  </div>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
        </div>

        {/* Partner marquee */}
        <div className="mt-16 border-t border-[var(--hairline)] pt-8">
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--fg-muted)]">
            Community &amp; Coastal Tourism Partners
          </p>
          <Marquee
            items={PARTNER_LOGOS.map((name) => (
              <span
                key={name}
                className="font-display text-[17px] font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg-heading)]"
              >
                {name}
              </span>
            ))}
            speed="normal"
            separator={<span className="text-[#FF6B4A]">·</span>}
            ariaLabel="Coastal community and tourism partners"
          />
        </div>
      </div>
    </section>
  );
}

/** Rolling-digit pricing preview + Searchable FAQ. */
export function PricingAndFaqSection() {
  const [annual, setAnnual] = useState(false);
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number>(0);

  const filteredFaqs = FAQS.filter(
    (f) =>
      !faqQuery.trim() ||
      f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(faqQuery.toLowerCase()),
  );

  return (
    <section className="mx-auto w-full max-w-[1380px] px-5 py-24 sm:px-8 sm:py-32">
      {/* Pricing header */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
            (06) Transparent Cooperative Plans
          </p>
          <h2 className="mt-2 font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.02] text-[var(--fg-heading)]">
            Built for Sitio inns and full cove resorts alike.
          </h2>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={cn(
              "rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors",
              !annual ? "bg-[#0B2A3A] text-[#F8F5EE]" : "text-[var(--fg-muted)]",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={cn(
              "rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors",
              annual ? "bg-[#0B2A3A] text-[#F8F5EE]" : "text-[var(--fg-muted)]",
            )}
          >
            Yearly · 2 mos free
          </button>
        </div>
      </div>

      {/* Asymmetric pricing layout (center featured raised) */}
      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {PRICING.map((tier, idx) => {
          const highlight = "highlight" in tier && tier.highlight;
          const amount = annual ? tier.annual : tier.monthly;
          return (
            <div
              key={tier.key}
              className={cn(
                "rounded-[14px] p-6 transition-transform duration-240 ease-tide-out hover:-translate-y-1 sm:p-7",
                highlight
                  ? "surface-tide lg:col-span-5 lg:-mt-4"
                  : idx === 0
                    ? "surface-paper lg:col-span-3"
                    : "surface-paper lg:col-span-4",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[22px] font-semibold">
                  {tier.name}
                </h3>
                {highlight ? (
                  <span className="rounded-[2px] bg-[#FF6B4A] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0B2A3A]">
                    AVEN Standard
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-[13.5px] opacity-80">{tier.blurb}</p>

              <div className="mt-6 flex items-baseline gap-1.5 border-y border-current/15 py-4">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={`${tier.key}-${annual}`}
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -12, opacity: 0 }}
                    transition={{ duration: 0.24 }}
                    className="editorial-numeral text-[40px] font-semibold"
                  >
                    {peso(amount)}
                  </motion.span>
                </AnimatePresence>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] opacity-65">
                  / {annual ? "year" : "month"}
                </span>
              </div>

              <ul className="mt-5 space-y-2.5">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-[13px]">
                    <Check
                      className={cn(
                        "mt-0.5 size-4 shrink-0",
                        highlight ? "text-[#7FC8B5]" : "text-[#1F7A8C]",
                      )}
                      strokeWidth={1.8}
                      aria-hidden
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={highlight ? "/app/billing" : "/onboarding"}
                className={cn(
                  "mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold transition-transform duration-240 ease-swell hover:scale-[1.02]",
                  highlight
                    ? "bg-[#FF6B4A] text-[#0B2A3A]"
                    : "bg-[#0B2A3A] text-[#F8F5EE]",
                )}
              >
                {highlight ? "Deploy Cove Resort" : "Start onboarding"}
                <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden />
              </Link>
            </div>
          );
        })}
      </div>

      <div className="my-20">
        <TideDivider drawOnScroll stroke="#1F7A8C" opacity={0.35} />
      </div>

      {/* Searchable FAQ */}
      <div id="faq" className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
            (07) Straight Answers
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.6rem)] font-semibold leading-[1.06] text-[var(--fg-heading)]">
            Questions asked at the Brgy. Look assembly.
          </h2>
          <div className="relative mt-6">
            <Search
              className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-[var(--fg-muted)]"
              strokeWidth={1.6}
              aria-hidden
            />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search attendance, fairness, offline…"
              aria-label="Search frequently asked questions"
              className="tide-input h-11 w-full pl-7 text-[13.5px] text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70"
            />
          </div>
        </div>

        <div className="space-y-3 lg:col-span-8">
          {filteredFaqs.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div
                key={item.q}
                className="surface-paper overflow-hidden rounded-[10px]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? -1 : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-[16.5px] font-semibold text-[var(--fg-heading)]"
                >
                  <span>{item.q}</span>
                  <span className="font-mono text-[18px] leading-none text-[#C73E20]">
                    {open ? "−" : "+"}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-[var(--hairline)] px-5 py-4 text-[14px] leading-[1.68] text-[var(--fg)]">
                        {item.a}
                      </p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
