"use client";

import { useState } from "react";
import Navbar from "@/components/landing/Navbar";
import CoastalFooter from "@/components/landing/CoastalFooter";
import { TideMark } from "@/components/motion/TideLine";
import { useToast } from "@/components/motion/Toast";
import { MapPin, Send } from "lucide-react";

export default function ContactPage() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [resort, setResort] = useState("");
  const [message, setMessage] = useState("");

  return (
    <main id="main" className="surface-sand min-h-screen">
      <Navbar />
      <section className="mx-auto grid max-w-[1380px] grid-cols-1 gap-12 px-5 pt-32 pb-24 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#1F7A8C]">
            (01) Contact AVEN
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.9rem)] font-semibold leading-[0.98] text-[var(--fg-heading)]">
            Visit us along <em className="italic font-normal text-[#1F7A8C]">Sitio Dalampasigan</em>.
          </h1>
          <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.68] text-[var(--fg)]">
            Running a coastal inn or barangay tourism cluster? Reach out to the AVEN · Baybayin Cove operations team for a live walkthrough.
          </p>
          <div className="surface-paper mt-8 rounded-[14px] p-5">
            <TideMark color="#FF6B4A" />
            <p className="mt-3 flex items-center gap-2 font-display text-[17px] font-semibold text-[var(--fg-heading)]">
              <MapPin className="size-4 text-[#C73E20]" strokeWidth={1.7} aria-hidden />
              AVEN · Baybayin Cove Resort
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--fg-muted)]">
              Sitio Dalampasigan, Brgy. Look · 13.8162° N, 120.6291° E
            </p>
            <p className="mt-3 text-[13.5px] text-[var(--fg)]">
              ops@aven-baybayincove.ph · +63 917 310 1000
            </p>
          </div>
        </div>

        <form
          className="surface-paper flex flex-col gap-5 rounded-[14px] p-6 sm:p-8 lg:col-span-7"
          onSubmit={(e) => {
            e.preventDefault();
            toast.push({
              title: "Salamat! Note received.",
              description: "Ate Liza and the AVEN Operations team will reply within one shift cycle.",
              tone: "success",
            });
            setName("");
            setResort("");
            setMessage("");
          }}
        >
          <div>
            <label htmlFor="c-name" className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
              Your name
            </label>
            <input
              id="c-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="tide-input mt-1 h-11 w-full text-[14px] text-[var(--fg)]"
              placeholder="e.g. Kapitan Mario Santos"
            />
          </div>
          <div>
            <label htmlFor="c-resort" className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
              Resort or Barangay Council
            </label>
            <input
              id="c-resort"
              required
              value={resort}
              onChange={(e) => setResort(e.target.value)}
              className="tide-input mt-1 h-11 w-full text-[14px] text-[var(--fg)]"
              placeholder="e.g. Brgy. Look Tourism Cooperative"
            />
          </div>
          <div>
            <label htmlFor="c-msg" className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)]">
              Message
            </label>
            <textarea
              id="c-msg"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="tide-input mt-1 w-full py-2 text-[14px] text-[var(--fg)]"
              placeholder="Tell us about your team size and current scheduling challenges…"
            />
          </div>
          <button
            type="submit"
            className="mt-2 inline-flex h-12 items-center justify-center gap-2 self-start rounded-full bg-[#0B2A3A] px-6 text-[13.5px] font-semibold text-[#F8F5EE] transition-transform duration-240 ease-swell hover:-translate-y-0.5"
          >
            <Send className="size-4" strokeWidth={1.7} aria-hidden />
            Send message
          </button>
        </form>
      </section>
      <CoastalFooter />
    </main>
  );
}
