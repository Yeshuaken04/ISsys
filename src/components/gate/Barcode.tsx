"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

/** Real, scannable Code 128 barcode (same encoder as the capstone). */
export default function Barcode({
  value,
  height = 48,
  width = 1.6,
  showValue = true,
  fontSize = 12,
  className,
}: {
  value: string;
  height?: number;
  width?: number;
  showValue?: boolean;
  fontSize?: number;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        width,
        height,
        displayValue: showValue,
        font: "IBM Plex Mono, monospace",
        fontSize,
        margin: 6,
        background: "#ffffff",
        lineColor: "#14212B",
      });
    } catch {
      /* invalid characters — leave blank */
    }
  }, [value, height, width, showValue, fontSize]);
  return <svg ref={ref} className={className} role="img" aria-label={`Barcode ${value}`} />;
}
