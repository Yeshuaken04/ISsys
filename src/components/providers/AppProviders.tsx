"use client";

import type { ReactNode } from "react";
import { PreferencesProvider } from "@/lib/i18n";
import SmoothScroll from "@/components/motion/SmoothScroll";
import Cursor from "@/components/motion/Cursor";
import PageTransition from "@/components/motion/PageTransition";
import ToastProvider from "@/components/motion/Toast";
import { TideScrollProgress } from "@/components/motion/TideLine";

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <PreferencesProvider>
      <ToastProvider>
        <TideScrollProgress />
        <SmoothScroll />
        <PageTransition />
        <Cursor />
        {children}
      </ToastProvider>
    </PreferencesProvider>
  );
}
