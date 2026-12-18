"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MarqueeProps {
  items: ReactNode[];
  speed?: "slow" | "normal" | "fast";
  reverse?: boolean;
  className?: string;
  itemClassName?: string;
  separator?: ReactNode;
  pauseOnHover?: boolean;
  ariaLabel?: string;
}

/** GPU-driven infinite ticker (alerts, partner logos, impact stats). */
export default function Marquee({
  items,
  speed = "normal",
  reverse = false,
  className,
  itemClassName,
  separator,
  pauseOnHover = true,
  ariaLabel,
}: MarqueeProps) {
  const animation =
    speed === "fast"
      ? "animate-marquee-fast"
      : speed === "slow"
        ? "animate-marquee [animation-duration:64s]"
        : "animate-marquee";

  const copy = (key: string) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={key === "b"}>
      {items.map((item, index) => (
        <span
          key={`${key}-${index}`}
          className={cn("flex shrink-0 items-center gap-3 px-5", itemClassName)}
        >
          {item}
          {separator ? (
            <span className="opacity-60" aria-hidden>
              {separator}
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={cn("mask-fade-x relative w-full overflow-hidden", className)}
      role="marquee"
      aria-label={ariaLabel}
    >
      <div
        className={cn(
          "flex w-max items-center will-change-transform",
          animation,
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "hover:[animation-play-state:paused]",
        )}
      >
        {copy("a")}
        {copy("b")}
      </div>
    </div>
  );
}
