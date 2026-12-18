"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, MapPin, Quote } from "lucide-react";
import { ScrollReveal, SplitReveal } from "@/components/motion/Reveal";
import { TESTIMONIALS } from "@/lib/seed-data";
import { avatarStyle, cn, initials } from "@/lib/utils";

const SPOTLIGHTS = [
  {
    code: "CR-1015",
    name: "Mylene Galendez",
    role: "Housekeeping Lead",
    zone: "housekeeping",
    zoneLabel: "Villa Hub",
    years: "5 yrs",
    image: "/images/worker-1.jpg",
    quote: "Weekends are rotated now. Nobody has to beg a lead for a rest day.",
  },
  {
    code: "CR-1002",
    name: "Jomar Tandog",
    role: "Guest Relations Officer",
    zone: "frontdesk",
    zoneLabel: "Arrival Pavilion",
    years: "2 yrs",
    image: "/images/worker-2.jpg",
    quote: "My badge opens my payslip. Every extra hour is there, with a timestamp.",
  },
  {
    code: "CR-1010",
    name: "Shiela Mae Orquia",
    role: "Breakfast Cook",
    zone: "kitchen",
    zoneLabel: "Tide & Table",
    years: "2 yrs",
    image: "/images/worker-3.jpg",
    quote: "The optimizer moved me off permanent 5 AM openers. I sleep again.",
  },
  {
    code: "CR-1005",
    name: "Nenita Bulahan",
    role: "Sous Chef",
    zone: "kitchen",
    zoneLabel: "Tide & Table",
    years: "5 yrs",
    image: "/images/worker-4.jpg",
    quote: "Overtime premium is calculated for us, not promised to us.",
  },
  {
    code: "CR-1011",
    name: "Rafael Dagohoy",
    role: "Senior Lifeguard",
    zone: "lifeguard",
    zoneLabel: "Coral Watch Tower",
    years: "4 yrs",
    image: "/images/worker-5.jpg",
    quote: "Storm surge messages arrive before the swell does. We close early.",
  },
] as const;

const FILTERS = [
  { key: "all", label: "All workers" },
  { key: "frontdesk", label: "Front desk" },
  { key: "kitchen", label: "Kitchen" },
  { key: "lifeguard", label: "Beach safety" },
  { key: "housekeeping", label: "Housekeeping" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export function WorkerGallery() {
  const [filter, setFilter] = useState<FilterKey>("all");
  const items =
    filter === "all"
      ? SPOTLIGHTS
      : SPOTLIGHTS.filter((s) => s.zone === filter);

  return (
    <section id="workers" className="relative mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-seafoam-300/80">
            Worker spotlight
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.04] tracking-[-0.03em] text-pearl-50">
            <SplitReveal as="span" text="The community behind the" mode="words" />{" "}
            <SplitReveal as="span" text="coastline." mode="words" delay={0.1} className="text-gradient" />
          </h2>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter workers by department"
        >
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "relative rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors duration-300",
                filter === f.key
                  ? "border-seafoam-400/60 text-ocean-950"
                  : "border-white/12 text-pearl-200/70 hover:border-white/30 hover:text-pearl-50",
              )}
            >
              {filter === f.key ? (
                <motion.span
                  layoutId="gallery-filter"
                  className="absolute inset-0 -z-10 rounded-full bg-seafoam-400"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                />
              ) : null}
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <motion.ul layout className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {items.map((item, index) => (
            <motion.li
              key={item.code}
              layout
              initial={{ opacity: 0, y: 26, clipPath: "inset(0 0 100% 0)" }}
              animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
              exit={{ opacity: 0, scale: 0.94, clipPath: "inset(0 0 100% 0)" }}
              transition={{
                duration: 0.62,
                delay: index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group relative overflow-hidden rounded-4xl border border-white/8 bg-ocean-800/60"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={item.image}
                  alt={`${item.name}, ${item.role} at Punta Serena Eco-Resort`}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-[1.2s] ease-coast group-hover:scale-[1.07]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ocean-950 via-ocean-950/25 to-transparent" />
                <div
                  className="pointer-events-none absolute inset-0 bg-seafoam-500/25 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{ clipPath: "inset(0 0 100% 0)", transition: "clip-path 620ms cubic-bezier(0.22,1,0.36,1), opacity 400ms" }}
                  aria-hidden
                />
                <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-ocean-950/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-seafoam-200 backdrop-blur">
                  {item.code}
                </span>
              </div>

              <div className="relative p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[17px] font-semibold tracking-tight text-pearl-50">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-seafoam-200/85">{item.role}</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[10px] text-pearl-200/60">
                    {item.years}
                  </span>
                </div>

                <p className="mt-3.5 flex items-start gap-2 text-[13px] leading-relaxed text-pearl-200/72">
                  <Quote className="mt-0.5 size-3.5 shrink-0 text-sand-300" aria-hidden />
                  {item.quote}
                </p>

                <p className="mt-4 flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-pearl-200/45">
                  <MapPin className="size-3" aria-hidden />
                  {item.zoneLabel}
                </p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </section>
  );
}

/** Draggable testimonial carousel with inertia and spring snapping. */
export function TestimonialCarousel() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [maxDrag, setMaxDrag] = useState(0);
  const x = useMotionValue(0);

  useEffect(() => {
    const calc = () => {
      const viewport = viewportRef.current?.offsetWidth ?? 0;
      const track = trackRef.current?.scrollWidth ?? 0;
      setMaxDrag(Math.max(0, track - viewport));
    };
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, []);

  useEffect(() => {
    if (x.get() < -maxDrag) {
      animate(x, -maxDrag, { type: "spring", stiffness: 240, damping: 30 });
    }
  }, [maxDrag, x]);

  const step = (direction: 1 | -1) => {
    const next = Math.min(0, Math.max(-maxDrag, x.get() - direction * 360));
    animate(x, next, { type: "spring", stiffness: 220, damping: 30, mass: 0.7 });
  };

  return (
    <section className="relative overflow-hidden border-y border-white/6 bg-ocean-950/50 py-24">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sand-300/85">
              Voices from the roster
            </p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,3.8vw,2.6rem)] font-bold leading-[1.06] tracking-[-0.03em] text-pearl-50">
              <SplitReveal as="span" text="Wage stability, in their own words." mode="words" />
            </h2>
            <p className="mt-3 text-[13.5px] text-pearl-200/60">
              Drag the cards — or use the arrows. Built as a real swipe surface on
              touch devices.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous testimonial"
              className="grid size-11 place-items-center rounded-full border border-white/12 text-pearl-100 transition-colors hover:border-seafoam-400/60 hover:text-seafoam-200"
            >
              <ArrowLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next testimonial"
              className="grid size-11 place-items-center rounded-full border border-white/12 text-pearl-100 transition-colors hover:border-seafoam-400/60 hover:text-seafoam-200"
            >
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <div ref={viewportRef} className="mt-10 overflow-hidden pl-5 sm:pl-8" data-cursor="drag">
        <motion.div
          ref={trackRef}
          drag="x"
          style={{ x }}
          dragConstraints={{ left: -maxDrag, right: 0 }}
          dragElastic={0.07}
          dragTransition={{ bounceStiffness: 260, bounceDamping: 30 }}
          whileTap={{ cursor: "grabbing" }}
          className="flex w-max cursor-grab gap-5 pr-8"
        >
          {TESTIMONIALS.map((t) => (
            <figure
              key={t.name}
              className="glass flex w-[min(84vw,420px)] shrink-0 select-none flex-col justify-between rounded-4xl p-6"
            >
              <Quote className="size-6 text-seafoam-400/60" aria-hidden />
              <blockquote className="mt-4 text-[14.5px] leading-relaxed text-pearl-100/88">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-white/8 pt-4">
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-full font-display text-[13px] font-bold"
                  style={avatarStyle(t.hue)}
                  aria-hidden
                >
                  {initials(t.name)}
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-pearl-50">
                    {t.name}
                  </span>
                  <span className="block text-[11.5px] text-pearl-200/55">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </motion.div>
      </div>

      <ScrollReveal className="mx-auto mt-8 w-full max-w-7xl px-5 sm:px-8" y={16}>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-pearl-200/40">
          Drag to explore · 5 of 24 worker testimonials
        </p>
      </ScrollReveal>
    </section>
  );
}

export default WorkerGallery;
