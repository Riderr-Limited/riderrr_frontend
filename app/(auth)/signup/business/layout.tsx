import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register your logistics company · Riderr",
  description: "Register your logistics company on Riderr to get delivery requests and manage your riders.",
  alternates: { canonical: "/signup/business" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
