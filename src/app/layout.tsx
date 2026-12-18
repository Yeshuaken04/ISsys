import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Fraunces, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import AppProviders from "@/components/providers/AppProviders";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "IS SYSTEM (CREMS) — Coastal Resort Employee Management & Monitoring",
    template: "%s · IS SYSTEM",
  },
  description:
    "Coastal Resort Employee Management and Monitoring System (CREMS) — fair shift scheduling, geofenced attendance, real-time workforce monitoring, and evidence-based staffing for coastal resort communities. Deployed at AVEN Baybayin Cove, Sitio Dalampasigan, Brgy. Look.",
  applicationName: "IS SYSTEM",
  openGraph: {
    title: "IS SYSTEM (CREMS) — Fair work along the tide line",
    description:
      "Employee scheduling, attendance, and workforce monitoring for coastal resorts — deployed at Baybayin Cove Resort and its barangay workforce.",
    type: "website",
    images: [{ url: "/images/aven-resort-aerial.png", width: 1200, height: 675 }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#EFE3CC",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fraunces.variable} ${instrument.variable} ${mono.variable} film-grain bg-[var(--bg)] text-[var(--fg)] antialiased`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[999] focus:rounded-[2px] focus:bg-[#0B2A3A] focus:px-5 focus:py-3 focus:font-mono focus:text-xs focus:uppercase focus:tracking-widest focus:text-[#F8F5EE]"
        >
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
