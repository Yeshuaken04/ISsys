"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface CounterProps {
  to: number;
  from?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  start?: string;
  format?: boolean;
}

/** Scroll-triggered rolling counter (odometer-style number reveal). */
export default function Counter({
  to,
  from = 0,
  duration = 2.2,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
  start = "top 92%",
  format = true,
}: CounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const render = (value: number) => {
      const fixed = Number(value.toFixed(decimals));
      const text = format
        ? fixed.toLocaleString("en-PH", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : fixed.toFixed(decimals);
      el.textContent = `${prefix}${text}${suffix}`;
    };

    if (prefersReducedMotion()) {
      render(to);
      return;
    }

    const proxy = { value: from };
    render(from);

    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        value: to,
        duration,
        ease: "power2.out",
        onUpdate: () => render(proxy.value),
        scrollTrigger: { trigger: el, start, once: true },
      });
    }, el);

    return () => ctx.revert();
  }, [to, from, duration, decimals, prefix, suffix, start, format]);

  return (
    <span
      ref={ref}
      className={cn("tabular-nums", className)}
      aria-label={`${prefix}${to.toLocaleString("en-PH")}${suffix}`}
    >
      {prefix}
      {from}
      {suffix}
    </span>
  );
}
