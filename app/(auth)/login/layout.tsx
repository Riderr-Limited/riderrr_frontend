import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log in · Riderr",
  description: "Log in to Riderr as a customer, rider, logistics company or developer.",
  alternates: { canonical: "/login" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
