"use client";

import type { ReactNode } from "react";
import { PreferencesProvider } from "@/lib/i18n";
import ToastProvider from "@/components/motion/Toast";

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <PreferencesProvider>
      <ToastProvider>{children}</ToastProvider>
    </PreferencesProvider>
  );
}
