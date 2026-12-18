import type { Metadata } from "next";
import Navbar from "@/components/landing/Navbar";
import { PricingAndFaqSection } from "@/components/landing/EditorialSections";
import CoastalFooter from "@/components/landing/CoastalFooter";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <main id="main" className="surface-sand min-h-screen">
      <Navbar />
      <div className="pt-16">
        <PricingAndFaqSection />
      </div>
      <CoastalFooter />
    </main>
  );
}
