"use client";

import Link from "next/link";
import { ArrowUp, CloudSun, Droplets, MapPin } from "lucide-react";
import { TideDivider } from "@/components/motion/TideLine";
import { scrollToSection } from "@/components/motion/SmoothScroll";

const COLUMNS = [
  {
    title: "Operations",
    links: [
      { label: "Dashboard & Fairness", href: "/app/dashboard" },
      { label: "Attendance & Corrections", href: "/app/attendance" },
      { label: "Weekly Schedule", href: "/app/schedule" },
      { label: "Zone Assignments", href: "/app/assignments" },
      { label: "Live 3D Monitoring", href: "/app/monitoring" },
    ],
  },
  {
    title: "People & Growth",
    links: [
      { label: "Employee 201 Files", href: "/app/employees" },
      { label: "Performance Reviews", href: "/app/performance" },
      { label: "Workforce Planning", href: "/app/planning" },
      { label: "Recruitment Pipeline", href: "/app/recruitment" },
      { label: "CSV & PDF Reports", href: "/app/reports" },
    ],
  },
  {
    title: "Team Tools",
    links: [
      { label: "Mobile Clock-In (/m)", href: "/m" },
      { label: "Self-Service Portal", href: "/app/portal" },
      { label: "Announcements & Chat", href: "/app/inbox" },
      { label: "IS SYSTEM Assistant", href: "/app/assistant" },
      { label: "Billing & Invoices", href: "/app/billing" },
    ],
  },
  {
    title: "AVEN Public",
    links: [
      { label: "Community Impact", href: "/about-impact" },
      { label: "Pricing Plans", href: "/pricing" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact Brgy. Look", href: "/contact" },
      { label: "Sign in / Onboard", href: "/login" },
    ],
  },
];

export default function CoastalFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0B2A3A] text-[#F8F5EE]">
      {/* Hand-drawn wave SVG top edge */}
      <svg
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="block h-[54px] w-full text-[var(--bg)]"
        aria-hidden
      >
        <path
          d="M0,0 L1440,0 L1440,34 C1260,64 1080,12 880,40 C680,68 480,18 280,46 C140,62 60,36 0,44 Z"
          fill="currentColor"
        />
      </svg>

      <div className="mx-auto w-full max-w-[1380px] px-5 pt-14 pb-10 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#7FC8B5]">
              AVEN · Baybayin Cove Resort
            </p>
            <p className="mt-3 max-w-[36ch] text-[14px] leading-[1.68] text-[#EFE3CC]/80">
              Coastal Resort Employee Management &amp; Monitoring System built for
              fair shifts, steady livelihoods, and thriving barangay tourism along{" "}
              <strong>Sitio Dalampasigan, Brgy. Look</strong>.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-[10px] border border-[#EFE3CC]/14 bg-[#081E2B]/70 p-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#7FC8B5]">
                  <MapPin className="size-3" strokeWidth={1.7} aria-hidden /> Cove Weather
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold">
                  <CloudSun className="size-4 text-[#EFE3CC]" strokeWidth={1.6} aria-hidden />
                  29.4°C · Light swell
                </p>
              </div>
              <div className="rounded-[10px] border border-[#EFE3CC]/14 bg-[#081E2B]/70 p-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#7FC8B5]">
                  <Droplets className="size-3" strokeWidth={1.7} aria-hidden /> Next High Tide
                </p>
                <p className="mt-1.5 text-[13px] font-semibold">
                  18:45 · 1.85 m
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#7FC8B5]">
                  {col.title}
                </p>
                <ul className="mt-3.5 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-[13.5px] text-[#EFE3CC]/78 transition-colors duration-120 hover:text-[#FF6B4A]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14">
          <TideDivider stroke="#7FC8B5" opacity={0.3} />
        </div>

        {/* Giant Editorial Wordmark Reveal + Back-to-top */}
        <div className="mt-6 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-display text-[clamp(3.2rem,11vw,8.4rem)] font-bold leading-[0.82] tracking-[-0.05em] text-[#EFE3CC]/90 select-none">
              AVEN<span className="text-[#FF6B4A]">.</span>
            </p>
            <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#EFE3CC]/55">
              © {new Date().getFullYear()} AVEN Coastal Hospitality · Sitio Dalampasigan, Brgy. Look · Walang naiiwan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => scrollToSection("#hero", 0)}
            className="inline-flex items-center gap-2 rounded-full border border-[#EFE3CC]/25 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#EFE3CC] transition-colors duration-120 hover:border-[#FF6B4A] hover:text-[#FF6B4A]"
          >
            Back to top
            <ArrowUp className="size-3.5" strokeWidth={1.8} aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
}
