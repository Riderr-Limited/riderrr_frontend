import type { Metadata } from "next";
import { PortalProviders } from "@/components/portal/PortalProviders";

export const metadata: Metadata = {
  title: {
    default: "Riderr Developers",
    template: "%s · Riderr Developers",
  },
  description:
    "Add Riderr delivery to your online shop: get API keys, set up pickup locations and webhooks, and follow every delivery.",
  robots: { index: false, follow: false },
};

export default function DevelopersLayout({ children }: { children: React.ReactNode }) {
  return <PortalProviders>{children}</PortalProviders>;
}
