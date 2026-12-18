"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Radio, X } from "lucide-react";

export type ToastTone = "info" | "success" | "warning" | "critical";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
}

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

const ToastContext = createContext<{ push: (toast: ToastInput) => void }>({
  push: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

const TONE_STYLE: Record<ToastTone, string> = {
  info: "border-seafoam-500/40 text-[#0A5C8A]",
  success: "border-seafoam-400/50 text-[#0A5C8A]",
  warning: "border-sand-400/50 text-[var(--fg-muted)]",
  critical: "border-coral-400/60 text-[#7A5200]",
};

const TONE_ICON: Record<ToastTone, ReactNode> = {
  info: <Info className="size-4" aria-hidden />,
  success: <CheckCircle2 className="size-4" aria-hidden />,
  warning: <AlertTriangle className="size-4" aria-hidden />,
  critical: <Radio className="size-4" aria-hidden />,
};

const TONE_ACCENT: Record<ToastTone, string> = {
  info: "bg-seafoam-400",
  success: "bg-seafoam-400",
  warning: "bg-sand-400",
  critical: "bg-coral-400",
};

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    ({ title, description, tone = "info" }: ToastInput) => {
      const id = ++idRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => remove(id), 5200);
    },
    [remove],
  );

  const api = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-24 z-[150] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 26, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
              className="pointer-events-auto w-full"
            >
              <div
                className={`surface-paper relative flex items-start gap-3 overflow-hidden rounded-[8px] border px-4 py-3.5 shadow-tide-lg ${TONE_STYLE[toast.tone]}`}
              >
                <span
                  className={`absolute inset-y-0 left-0 w-[3px] ${TONE_ACCENT[toast.tone]}`}
                  aria-hidden
                />
                <span className="mt-0.5 shrink-0 opacity-90">
                  {TONE_ICON[toast.tone]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold tracking-tight text-[var(--fg-heading)]">
                    {toast.title}
                  </p>
                  {toast.description ? (
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--fg-muted)]">
                      {toast.description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(toast.id)}
                  className="shrink-0 rounded-full p-1 text-[var(--fg-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--fg-heading)]"
                  aria-label={`Dismiss ${toast.title}`}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
