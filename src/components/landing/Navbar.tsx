"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { usePreferences } from "@/lib/i18n";
import { TideMark } from "@/components/motion/TideLine";
import { cn } from "@/lib/utils";

const PUBLIC_LINKS = [
  { label: "Impact", href: "/about-impact" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

const WORKSPACE_LINKS = [
  { label: "Operations Dashboard", detail: "KPIs, 30-day trend & Fairness Rebalance", href: "/app/dashboard" },
  { label: "Attendance & Corrections", detail: "10-min grace, OT & approval ledger", href: "/app/attendance" },
  { label: "Live 3D Zone Map", detail: "6 glowing buoys across Baybayin Cove", href: "/app/monitoring" },
  { label: "Employee 201 Files", detail: "40 local workers · barangay & certs", href: "/app/employees" },
  { label: "Mobile Worker PWA (/m)", detail: "Slide-to-Clock-In with 150m geofence", href: "/m" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { locale, toggleLocale, theme, toggleTheme } = usePreferences();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-[100] transition-all duration-240 ease-tide-out",
        scrolled
          ? "border-b border-[var(--hairline)] bg-[var(--surface)]/95 py-2.5 shadow-tide backdrop-blur-md"
          : "bg-transparent py-4",
      )}
    >
      <nav
        className="mx-auto flex w-full max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8"
        aria-label="Primary navigation"
      >
        {/* AVEN Editorial Wordmark */}
        <Link href="/" className="group flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/aven-logo.jpg"
            alt="AVEN Baybayin Cove Resort logo"
            className="h-7 w-auto rounded-[3px] object-contain sm:h-8"
          />
          <span className="hidden font-display text-[22px] font-bold tracking-[-0.04em] text-[var(--fg-heading)] sm:inline">
            AVEN
          </span>
          <span className="hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--fg-muted)] sm:inline-flex">
            <span className="opacity-45">/</span>
            Baybayin Cove · IS SYSTEM
          </span>
        </Link>

        {/* Center editorial links + Features mega-menu */}
        <div className="hidden items-center gap-1 lg:flex">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="group inline-flex items-center gap-1.5 rounded-[2px] px-3 py-2 text-[13.5px] font-medium text-[var(--fg)] transition-colors duration-120 hover:text-[#C73E20]"
              >
                Workspaces
                <ChevronDown
                  className="size-3.5 transition-transform duration-240 group-data-[state=open]:rotate-180"
                  strokeWidth={1.6}
                  aria-hidden
                />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={10}
                className="surface-paper z-[120] w-[360px] rounded-[14px] p-2.5 shadow-tide-lg"
              >
                <div className="mb-1 flex items-center justify-between px-3 py-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                    AVEN Operations Suite
                  </span>
                  <TideMark className="w-10" />
                </div>
                {WORKSPACE_LINKS.map((item) => (
                  <DropdownMenu.Item key={item.href} asChild>
                    <Link
                      href={item.href}
                      className="block rounded-[8px] px-3 py-2.5 outline-none transition-colors duration-120 hover:bg-[#0B2A3A]/6 focus-visible:bg-[#0B2A3A]/6"
                    >
                      <span className="block font-display text-[14.5px] font-semibold text-[var(--fg-heading)]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[var(--fg-muted)]">
                        {item.detail}
                      </span>
                    </Link>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {PUBLIC_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-3 py-2 text-[13.5px] font-medium transition-colors duration-120",
                  active
                    ? "text-[#C73E20]"
                    : "text-[var(--fg)] hover:text-[#1F7A8C]",
                )}
              >
                {link.label}
                {active ? (
                  <TideMark className="absolute -bottom-0.5 left-1/2 w-8 -translate-x-1/2" />
                ) : null}
              </Link>
            );
          })}
        </div>

        {/* Right utilities: EN/FIL toggle, Sand/Deep-Tide theme toggle, CTAs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            className="hidden h-9 items-center rounded-[2px] border border-[var(--hairline-strong)] px-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--fg)] transition-colors duration-120 hover:border-[#1F7A8C] sm:inline-flex"
            aria-label="Switch language between English and Filipino"
          >
            {locale === "en" ? "EN / FIL" : "FIL / EN"}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="grid size-9 place-items-center rounded-[2px] border border-[var(--hairline-strong)] text-[var(--fg)] transition-colors duration-120 hover:border-[#1F7A8C]"
            aria-label={theme === "light" ? "Switch to Deep Tide dark mode" : "Switch to Sun-Bleached Sand light mode"}
          >
            {theme === "light" ? (
              <Moon className="size-4" strokeWidth={1.6} aria-hidden />
            ) : (
              <Sun className="size-4" strokeWidth={1.6} aria-hidden />
            )}
          </button>

          <Link
            href="/login"
            className="hidden px-3 py-2 text-[13px] font-semibold text-[var(--fg)] transition-colors hover:text-[#C73E20] md:inline-flex"
          >
            Sign in
          </Link>

          <Link
            href="/app/dashboard"
            className="hidden h-10 items-center rounded-full bg-[#0B2A3A] px-5 text-[12.5px] font-semibold text-[#F8F5EE] transition-transform duration-240 ease-swell hover:-translate-y-0.5 sm:inline-flex"
          >
            Open App
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-[2px] border border-[var(--hairline-strong)] text-[var(--fg)] lg:hidden"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X className="size-5" strokeWidth={1.6} /> : <Menu className="size-5" strokeWidth={1.6} />}
          </button>
        </div>
      </nav>

      {/* Full-screen editorial mobile overlay menu */}
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 top-[64px] bottom-0 z-[110] flex flex-col justify-between overflow-y-auto bg-[#0B2A3A] px-6 py-8 text-[#F8F5EE] lg:hidden"
          >
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7FC8B5]">
                AVEN · Baybayin Cove Resort
              </p>
              {[
                { label: "Home", href: "/" },
                ...PUBLIC_LINKS,
                { label: "Operations App", href: "/app/dashboard" },
                { label: "Mobile Clock-In (/m)", href: "/m" },
                { label: "Sign in", href: "/login" },
              ].map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.24 }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="block border-b border-[#EFE3CC]/12 py-3 font-display text-[26px] font-medium text-[#F8F5EE] transition-colors hover:text-[#FF6B4A]"
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </div>
            <div className="mt-8 flex items-center justify-between pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#EFE3CC]/70">
              <span>Sitio Dalampasigan, Brgy. Look</span>
              <button type="button" onClick={toggleLocale} className="underline">
                {locale === "en" ? "Taglish" : "English"}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
