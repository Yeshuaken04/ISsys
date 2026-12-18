import type { Metadata } from "next";
import RegistrationForm from "@/components/public/RegistrationForm";
import { getOverview } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Employee Self-Registration" };

const DEMO_TOKENS = ["invite-demo-001", "invite-demo-002", "invite-demo-003", "invite-demo-004"];

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const overview = await getOverview();
  return (
    <RegistrationForm
      token={decodeURIComponent(token)}
      tokenRecognized={DEMO_TOKENS.includes(token)}
      zones={overview.zones.map((z) => ({ slug: z.slug, name: z.name }))}
      departments={["Lifeguard", "Front Desk", "Housekeeping", "Boatman", "Kitchen", "Waiter", "Maintenance", "Tour Guide"]}
    />
  );
}
