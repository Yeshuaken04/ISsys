"use client";

import { useState } from "react";
import * as Switch from "@radix-ui/react-switch";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, Sparkles } from "lucide-react";
import Marquee from "@/components/motion/Marquee";
import MagneticButton from "@/components/motion/Magnetic";
import { CoastalAccordion } from "@/components/motion/Overlays";
import { ScrollReveal, SplitReveal } from "@/components/motion/Reveal";
import { FAQS, PARTNER_LOGOS, PRICING } from "@/lib/seed-data";
import { cn, peso } from "@/lib/utils";

export function LogoWall() {
  return (
    <section className="border-y border-white/6 bg-ocean-950/40 py-8">
      <p className="mb-5 text-center font-mono text-[10.5px] uppercase tracking-[0.2em] text-pearl-200/40">
        Trusted by certified eco-resorts and municipal tourism councils
      </p>
      <Marquee
        items={PARTNER_LOGOS.map((logo) => (
          <span
            key={logo}
            className="font-display text-[15px] font-semibold tracking-tight text-pearl-200/55 transition-colors duration-300 hover:text-seafoam-200"
          >
            {logo}
          </span>
        ))}
        speed="normal"
        separator={<span className="text-seafoam-400/40">/</span>}
        ariaLabel="Partner resorts and tourism councils"
      />
    </section>
  );
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);

  return (
    <section id="pricing" className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-seafoam-300/80">
          Cooperative billing
        </p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
          <SplitReveal as="span" text="Priced per worker, not per room." mode="words" />
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-pearl-200/70">
          Micro-resorts share one cooperative seat. One invoice covers every
          property in the cluster, with attendance, fairness and payroll exports
          included.
        </p>

        <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2">
          <span
            className={cn(
              "text-[13px] font-semibold transition-colors",
              !annual ? "text-pearl-50" : "text-pearl-200/50",
            )}
          >
            Monthly
          </span>
          <Switch.Root
            checked={annual}
            onCheckedChange={setAnnual}
            aria-label="Toggle annual cooperative billing"
            className="relative h-7 w-13 rounded-full border border-white/12 bg-ocean-950/70 transition-colors data-[state=checked]:border-seafoam-400/60 data-[state=checked]:bg-seafoam-500/25"
            style={{ width: 52 }}
          >
            <Switch.Thumb className="block size-5 translate-x-1 rounded-full bg-pearl-100 shadow-md transition-transform duration-300 ease-spring data-[state=checked]:translate-x-[26px] data-[state=checked]:bg-seafoam-300" />
          </Switch.Root>
          <span
            className={cn(
              "text-[13px] font-semibold transition-colors",
              annual ? "text-pearl-50" : "text-pearl-200/50",
            )}
          >
            Annual
            <span className="ml-1.5 rounded-full bg-seafoam-500/15 px-2 py-0.5 font-mono text-[10px] text-seafoam-200">
              2 months free
            </span>
          </span>
        </div>
      </div>

      <div className="mt-14 grid gap-5 lg:grid-cols-3">
        {PRICING.map((tier, index) => {
          const price = annual ? tier.annual : tier.monthly;
          const highlight = "highlight" in tier && tier.highlight;
          return (
            <ScrollReveal key={tier.key} delay={index * 0.07} y={40}>
              <div
                className={cn(
                  "glass relative flex h-full flex-col overflow-hidden rounded-4xl p-6 sm:p-7",
                  highlight && "border-seafoam-400/45 shadow-glow",
                )}
              >
                {highlight ? (
                  <span className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-seafoam-500/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-seafoam-200">
                    <Sparkles className="size-3" aria-hidden />
                    Most adopted
                  </span>
                ) : null}

                <h3 className="font-display text-[19px] font-semibold tracking-tight text-pearl-50">
                  {tier.name}
                </h3>
                <p className="mt-2 max-w-[28ch] text-[13px] leading-relaxed text-pearl-200/65">
                  {tier.blurb}
                </p>

                <div className="mt-6 flex items-end gap-1.5">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={`${tier.key}-${annual}`}
                      initial={{ y: 16, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -16, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="font-display text-[34px] font-bold leading-none tracking-tight text-pearl-50"
                    >
                      {peso(price)}
                    </motion.span>
                  </AnimatePresence>
                  <span className="pb-1 font-mono text-[11px] uppercase tracking-[0.1em] text-pearl-200/45">
                    /{annual ? "year" : "month"}
                  </span>
                </div>

                <ul className="mt-6 flex-1 space-y-2.5">
                  {tier.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-[13px] leading-relaxed text-pearl-200/78"
                    >
                      <Check
                        className={cn(
                          "mt-0.5 size-4 shrink-0",
                          highlight ? "text-seafoam-300" : "text-pearl-200/45",
                        )}
                        aria-hidden
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                <MagneticButton
                  href={highlight ? "/app/billing" : "/login"}
                  variant={highlight ? "primary" : "ghost"}
                  full
                  size="md"
                  className="mt-7"
                  icon={<ArrowUpRight className="size-4" aria-hidden />}
                >
                  {highlight ? "Start cluster billing" : "Enrol this property"}
                </MagneticButton>
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section id="faq" className="relative mx-auto w-full max-w-4xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-seafoam-300/80">
          Privacy, compliance, offline
        </p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
          <SplitReveal as="span" text="Questions the barangay asked us first." mode="words" />
        </h2>
      </div>
      <ScrollReveal className="mt-12" y={28}>
        <CoastalAccordion items={FAQS} />
      </ScrollReveal>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-28">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: "url(/images/coast-2.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,#04121f_10%,rgba(4,18,31,0.72)_50%,rgba(0,212,178,0.16)_100%)]" aria-hidden />

      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-[clamp(2.1rem,4.8vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.03em] text-pearl-50">
            <SplitReveal as="span" text="Put fairness on the" mode="words" />{" "}
            <SplitReveal as="span" text="roster." mode="chars" delay={0.12} className="text-gradient-sand" />
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-pearl-200/75">
            Open the live demo — real attendance rows, real geofence flags, a real
            fairness engine. Then swipe to clock in on the worker PWA the way your
            beachfront crew would.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <MagneticButton href="/app/admin" size="lg" icon={<ArrowUpRight className="size-4" aria-hidden />}>
              Enter the admin dashboard
            </MagneticButton>
            <MagneticButton href="/onboarding" variant="ghost" size="lg">
              Enrol a local worker
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}
