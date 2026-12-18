"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type CursorMode = "default" | "pointer" | "compass" | "drag";

/**
 * Magnetic coastal cursor. Idle: a soft seafoam ring. Over the 3D resort map
 * (`data-cursor="compass"`) it morphs into a rotating compass; over draggable
 * surfaces (`data-cursor="drag"`) it becomes a grab handle.
 */
export default function Cursor() {
  const pathname = usePathname();
  const enabled = pathname === "/" || pathname.startsWith("/login");
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<CursorMode>("default");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: pos.x, y: pos.y };
    let raf = 0;

    const onMove = (event: PointerEvent) => {
      pos.x = event.clientX;
      pos.y = event.clientY;
      setVisible(true);
      const target = event.target as HTMLElement | null;
      const holder = target?.closest?.("[data-cursor]") as HTMLElement | null;
      const next = (holder?.dataset.cursor as CursorMode | undefined) ?? "default";
      const interactive = target?.closest?.(
        "a, button, [role='button'], input, textarea, select, [data-magnetic]",
      );
      setMode(next !== "default" ? next : interactive ? "pointer" : "default");
    };

    const onLeave = () => setVisible(false);

    const tick = () => {
      ring.x += (pos.x - ring.x) * 0.16;
      ring.y += (pos.y - ring.y) * 0.16;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x - 22}px, ${
          ring.y - 22
        }px, 0)`;
      }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pos.x - 3}px, ${
          pos.y - 3
        }px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const size =
    mode === "compass" ? 64 : mode === "drag" ? 52 : mode === "pointer" ? 44 : 34;

  return (
    <>
      <style>{`[data-cursor="compass"],[data-cursor="drag"]{cursor:none}`}</style>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[200] hidden lg:block"
        style={{ opacity: visible ? 1 : 0, transition: "opacity 220ms ease" }}
      >
        <div
          ref={ringRef}
          className="absolute left-0 top-0 will-change-transform"
          style={{ width: 44, height: 44 }}
        >
          <div
            className="flex size-full items-center justify-center rounded-full border transition-all duration-300 ease-coast"
            style={{
              width: size,
              height: size,
              marginLeft: (44 - size) / 2,
              marginTop: (44 - size) / 2,
              borderColor:
                mode === "default"
                  ? "rgba(0,212,178,0.45)"
                  : mode === "compass"
                    ? "rgba(232,193,114,0.85)"
                    : "rgba(0,212,178,0.85)",
              background:
                mode === "default"
                  ? "transparent"
                  : mode === "compass"
                    ? "rgba(232,193,114,0.12)"
                    : "rgba(0,212,178,0.14)",
              transform: `rotate(${mode === "compass" ? 45 : 0}deg)`,
              boxShadow:
                mode === "default" ? "none" : "0 0 26px -6px rgba(0,212,178,0.78)",
            }}
          >
            {mode === "compass" ? (
              <svg viewBox="0 0 24 24" className="size-5 text-sand-300">
                <path
                  d="M12 2 L15 12 L12 22 L9 12 Z"
                  fill="currentColor"
                  opacity="0.9"
                />
              </svg>
            ) : mode === "drag" ? (
              <svg viewBox="0 0 24 24" className="size-4 text-seafoam-200">
                <path
                  d="M8 6h2v12H8zM14 6h2v12h-2z"
                  fill="currentColor"
                  opacity="0.9"
                />
              </svg>
            ) : null}
          </div>
        </div>
        <div
          ref={dotRef}
          className="absolute left-0 top-0 size-[6px] rounded-full bg-seafoam-300 will-change-transform"
        />
      </div>
    </>
  );
}
