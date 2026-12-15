import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About · Riderr",
  description:
    "RIDERR is a Nigerian logistics technology platform for last-mile delivery, started in Kano. Our story, mission, team and what we're building next.",
  alternates: { canonical: "/about" },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
