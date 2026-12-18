"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface WaveCanvasProps {
  className?: string;
  layers?: number;
  amplitude?: number;
  speed?: number;
  height?: number;
}

/**
 * Interactive multi-layer wave canvas (footer + hero base). Pointer movement
 * shifts the swell horizontally; the animation pauses when off-screen.
 */
export default function WaveCanvas({
  className,
  layers = 3,
  amplitude = 20,
  speed = 1,
  height = 160,
}: WaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let raf = 0;
    let t = 0;
    let pointerShift = 0;
    let targetShift = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const palette = [
      ["rgba(0,212,178,0.30)", "rgba(0,212,178,0.02)"],
      ["rgba(0,212,178,0.18)", "rgba(10,37,64,0.05)"],
      ["rgba(232,193,114,0.22)", "rgba(232,193,114,0.02)"],
    ];

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      pointerShift += (targetShift - pointerShift) * 0.06;

      for (let l = 0; l < layers; l++) {
        const baseY = height * (0.42 + l * 0.16);
        const amp = amplitude * (1 - l * 0.18);
        const freq = 0.008 + l * 0.0034;
        const phase = t * (0.7 + l * 0.25) * speed + l * 1.7 + pointerShift * 0.01;

        const grad = ctx.createLinearGradient(0, baseY - amp, 0, height);
        const stops = palette[l % palette.length];
        grad.addColorStop(0, stops[0]);
        grad.addColorStop(1, stops[1]);

        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 6) {
          const y =
            baseY +
            Math.sin(x * freq + phase) * amp +
            Math.sin(x * freq * 2.3 - phase * 0.7) * (amp * 0.32);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        for (let x = 0; x <= width; x += 6) {
          const y =
            baseY +
            Math.sin(x * freq + phase) * amp +
            Math.sin(x * freq * 2.3 - phase * 0.7) * (amp * 0.32);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(255,255,255,0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    const loop = () => {
      if (!visible) {
        raf = requestAnimationFrame(loop);
        return;
      }
      t += reduce ? 0 : 0.016;
      draw();
      raf = requestAnimationFrame(loop);
    };

    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetShift = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 160;
    };

    resize();
    draw();
    raf = requestAnimationFrame(loop);

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 },
    );
    observer.observe(canvas);

    const onResize = () => {
      resize();
      draw();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [layers, amplitude, speed, height]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn("block w-full", className)}
      style={{ height }}
    />
  );
}
