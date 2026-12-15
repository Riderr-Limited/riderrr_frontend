import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset your password · Riderr",
  description: "Reset the password for your Riderr account.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
