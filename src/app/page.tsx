import Navbar from "@/components/landing/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import TheDiveSection from "@/components/landing/TheDiveSection";
import DayAtResortSection from "@/components/landing/DayAtResortSection";
import {
  FairnessPreviewSection,
  PricingAndFaqSection,
  VoicesAndPartnersSection,
} from "@/components/landing/EditorialSections";
import CoastalFooter from "@/components/landing/CoastalFooter";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const overview = await getOverview();

  return (
    <main id="main" className="relative surface-sand">
      <Navbar />
      <HeroSection stats={overview.stats} />
      <TheDiveSection />
      <DayAtResortSection />
      <FairnessPreviewSection overview={overview} />
      <VoicesAndPartnersSection />
      <PricingAndFaqSection />
      <CoastalFooter />
    </main>
  );
}
