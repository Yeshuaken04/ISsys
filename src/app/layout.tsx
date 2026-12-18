import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/public-sans/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import AppProviders from "@/components/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "IS SYSTEM — Resort staff gate pass & workforce console",
    template: "%s · IS SYSTEM",
  },
  description:
    "IS SYSTEM runs the staff gate, vehicle passes, attendance and shift scheduling for AVEN Baybayin Cove Resort, Sitio Dalampasigan, Brgy. Look.",
  applicationName: "IS SYSTEM",
  openGraph: {
    title: "IS SYSTEM — Resort staff gate pass & workforce console",
    description:
      "Gate access, vehicle passes, attendance and fair shift scheduling for coastal resort staff.",
    type: "website",
    images: [{ url: "/images/aven-resort-aerial.png", width: 1200, height: 675 }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#F3F5F7",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-[var(--bg)] text-[var(--fg)] antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[999] focus:rounded-md focus:bg-[#14212B] focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
