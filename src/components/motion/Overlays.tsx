"use client";

import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Accordion from "@radix-ui/react-accordion";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}

/** Spring-physics slide-over drawer (worker profiles, punch verification). */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "sm:max-w-[460px]",
}: DrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-0 z-[120] bg-ocean-950/70 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.aside
                initial={{ x: "104%" }}
                animate={{ x: 0 }}
                exit={{ x: "104%" }}
                transition={{ type: "spring", stiffness: 320, damping: 34, mass: 0.85 }}
                className={cn(
                  "surface-paper fixed inset-y-0 right-0 z-[130] flex w-full flex-col overflow-hidden border-l border-[var(--hairline-strong)] shadow-tide-lg",
                  width,
                )}
              >
                <header className="flex items-start justify-between gap-4 border-b border-[var(--hairline-strong)] px-5 py-4">
                  <div className="min-w-0">
                    <Dialog.Title className="font-display text-lg font-semibold tracking-tight text-[var(--fg-heading)]">
                      {title}
                    </Dialog.Title>
                    {subtitle ? (
                      <p className="mt-0.5 truncate text-[12.5px] text-[var(--fg-muted)]">
                        {subtitle}
                      </p>
                    ) : null}
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="rounded-full border border-[var(--hairline-strong)] p-2 text-[var(--fg-muted)] transition hover:border-[#0A5C8A] hover:text-[#0A5C8A]"
                      aria-label="Close panel"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </Dialog.Close>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
                {footer ? (
                  <footer className="border-t border-[var(--hairline-strong)] px-5 py-4">{footer}</footer>
                ) : null}
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

/** Centred spring modal (biometric / PIN verification, broadcast composer). */
export function SpringModal({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-0 z-[140] bg-ocean-950/75 backdrop-blur-md"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 22 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={{ type: "spring", stiffness: 380, damping: 30, mass: 0.8 }}
                className={cn(
                  "surface-paper fixed left-1/2 top-1/2 z-[150] w-[min(92vw,440px)] -translate-x-1/2 -translate-y-1/2 rounded-[10px] p-6 shadow-tide-lg",
                  className,
                )}
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="font-display text-lg font-semibold tracking-tight text-[var(--fg-heading)]">
                      {title}
                    </Dialog.Title>
                    {description ? (
                      <Dialog.Description className="mt-1 text-[13px] leading-relaxed text-[var(--fg-muted)]">
                        {description}
                      </Dialog.Description>
                    ) : null}
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className="rounded-full border border-[var(--hairline-strong)] p-2 text-[var(--fg-muted)] transition hover:border-[#0A5C8A] hover:text-[#0A5C8A]"
                      aria-label="Close dialog"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </Dialog.Close>
                </div>
                {children}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

interface AccordionItem {
  q: string;
  a: string;
}

/** Auto-height animated accordion for privacy / compliance FAQs. */
export function CoastalAccordion({
  items,
  defaultOpen = "item-0",
}: {
  items: readonly AccordionItem[];
  defaultOpen?: string;
}) {
  return (
    <Accordion.Root
      type="single"
      collapsible
      defaultValue={defaultOpen}
      className="flex flex-col gap-3"
    >
      {items.map((item, index) => (
        <Accordion.Item
          key={item.q}
          value={`item-${index}`}
          className="surface-paper overflow-hidden rounded-[8px] border-[var(--hairline-strong)] transition-colors data-[state=open]:border-[#0A5C8A]"
        >
          <Accordion.Header>
            <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-[15px] font-medium tracking-tight text-[var(--fg-heading)] transition-colors hover:text-[#0A5C8A]">
              <span>{item.q}</span>
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-[var(--hairline-strong)] text-[#0A5C8A] transition-transform duration-300 ease-coast group-data-[state=open]:rotate-180 group-data-[state=open]:border-[#0A5C8A]">
                <ChevronDown className="size-4" aria-hidden />
              </span>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="acc-content overflow-hidden">
            <p className="px-5 pb-5 text-[13.5px] leading-relaxed text-[var(--fg-muted)]">
              {item.a}
            </p>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

/** Small status pill used across dashboards. */
export function StatusPill({
  children,
  className,
  dot,
}: {
  children: ReactNode;
  className?: string;
  dot?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ",
        className,
      )}
    >
      {dot ? <span className={cn("size-1.5 rounded-full", dot)} aria-hidden /> : null}
      {children}
    </span>
  );
}
